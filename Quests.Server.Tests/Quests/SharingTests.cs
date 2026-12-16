using Microsoft.EntityFrameworkCore;
using Quests.Server.Data.Entities;
using Quests.Server.Helpers.Exceptions;
using Quests.Server.Logic.Quests;
using Quests.Server.Tests.Support;

namespace Quests.Server.Tests.Quests;

public sealed class SharingTests
{
    /// <summary>Jess makes a quest; returns its id and share code.</summary>
    private static async Task<(Guid Id, string Code)> MakeQuestAsync(TestWorld world, IReadOnlyList<Guid>? invitees = null)
    {
        await using var db = world.NewContext();
        var quest = await world.Quests(db).CreateAsync(TestWorld.AQuest() with { InviteeIds = invitees }, TestWorld.Ct);
        return (quest.Id, quest.ShareCode!);
    }

    private static async Task JoinAsync(TestWorld world, string code)
    {
        await using var db = world.NewContext();
        await world.Invites(db).JoinAsync(code, TestWorld.Ct);
    }

    [Fact]
    public async Task Anyone_with_the_link_sees_what_the_quest_is_and_from_whom()
    {
        var world = new TestWorld();
        await world.SignInAsync("Jess");
        var (_, code) = await MakeQuestAsync(world);
        world.CurrentUser.UserId = null;

        await using var db = world.NewContext();
        var preview = await world.Invites(db).PreviewAsync(code, TestWorld.Ct);
        Assert.Equal("Bring her flowers", preview.Title);
        Assert.Equal("Jess", preview.Maker.Name);
        Assert.Equal(50, preview.Points);

        await Assert.ThrowsAsync<EntityNotFoundException>(() => world.Invites(db).PreviewAsync("nothing-here", TestWorld.Ct));
    }

    [Fact]
    public async Task Joining_by_the_link_shows_the_quest_and_joins_its_crew()
    {
        var world = new TestWorld();
        var jess = await world.SignInAsync("Jess");
        var (questId, code) = await MakeQuestAsync(world);

        var sam = await world.SignInAsync("Sam");
        await JoinAsync(world, code);
        await JoinAsync(world, code); // a second tap on the link changes nothing

        await using (var db = world.NewContext())
        {
            var quest = Assert.Single(await world.Quests(db).ListAsync(TestWorld.Ct));
            Assert.Equal(questId, quest.Id);
            Assert.False(quest.IsMine);
            Assert.Null(quest.ShareCode); // only the maker decides who else gets the link
            var crew = Assert.Single(await world.Crew(db).ListAsync(TestWorld.Ct));
            Assert.Equal(quest.CrewId, crew.Id);
            Assert.Equal("Jess's crew", crew.Name);
            Assert.Equal(["Jess", "Sam"], crew.Members.Select(m => m.Name).Order());
        }

        world.CurrentUser.UserId = jess.Id;
        await using var check = world.NewContext();
        var mine = Assert.Single(await world.Quests(check).ListAsync(TestWorld.Ct));
        Assert.Equal(sam.Id, Assert.Single(mine.Invitees).Id);
        Assert.Equal(2, Assert.Single(await world.Crew(check).ListAsync(TestWorld.Ct)).Members.Count);
        Assert.Equal(1, await check.QuestInvitees.CountAsync(TestWorld.Ct));
    }

    [Fact]
    public async Task The_maker_opening_their_own_link_stays_the_maker()
    {
        var world = new TestWorld();
        await world.SignInAsync("Jess");
        var (_, code) = await MakeQuestAsync(world);

        await JoinAsync(world, code);

        await using var check = world.NewContext();
        Assert.Empty(await check.QuestInvitees.ToListAsync(TestWorld.Ct));
        Assert.Single(await check.CrewMemberships.ToListAsync(TestWorld.Ct));
    }

    [Fact]
    public async Task The_maker_picks_who_sees_a_new_quest_from_the_crew()
    {
        var world = new TestWorld();
        var jess = await world.SignInAsync("Jess");
        var (_, code) = await MakeQuestAsync(world);
        var sam = await world.SignInAsync("Sam");
        await JoinAsync(world, code);
        var stranger = await world.SignInAsync("Stranger");

        world.CurrentUser.UserId = jess.Id;
        await using (var db = world.NewContext())
            await Assert.ThrowsAsync<RuleException>(() => world.Quests(db).CreateAsync(TestWorld.AQuest() with { InviteeIds = [stranger.Id] }, TestWorld.Ct));

        await MakeQuestAsync(world, [sam.Id]);

        world.CurrentUser.UserId = sam.Id;
        await using var check = world.NewContext();
        Assert.Equal(2, (await world.Quests(check).ListAsync(TestWorld.Ct)).Count);
    }

    [Fact]
    public async Task Changing_a_quest_keeps_who_sees_it_unless_the_maker_changes_that()
    {
        var world = new TestWorld();
        var jess = await world.SignInAsync("Jess");
        var (questId, code) = await MakeQuestAsync(world);
        var sam = await world.SignInAsync("Sam");
        await JoinAsync(world, code);

        world.CurrentUser.UserId = jess.Id;
        await using (var db = world.NewContext())
        {
            var kept = await world.Quests(db).UpdateAsync(questId, TestWorld.AQuest("Bring her tulips"), TestWorld.Ct);
            Assert.Equal(sam.Id, Assert.Single(kept.Invitees).Id);
        }

        await using (var db = world.NewContext())
        {
            var removed = await world.Quests(db).UpdateAsync(questId, TestWorld.AQuest() with { InviteeIds = [] }, TestWorld.Ct);
            Assert.Empty(removed.Invitees);
        }

        world.CurrentUser.UserId = sam.Id;
        await using var check = world.NewContext();
        Assert.Empty(await world.Quests(check).ListAsync(TestWorld.Ct));
        Assert.Equal(2, Assert.Single(await world.Crew(check).ListAsync(TestWorld.Ct)).Members.Count); // still in one crew
    }

    [Fact]
    public async Task Leaving_a_crew_takes_ones_quests_and_invitations_there_along()
    {
        var world = new TestWorld();
        var jess = await world.SignInAsync("Jess");
        var (_, code) = await MakeQuestAsync(world);
        var sam = await world.SignInAsync("Sam");
        await JoinAsync(world, code);
        await using (var db = world.NewContext())
            await world.Quests(db).CreateAsync(TestWorld.AQuest("For Jess") with { InviteeIds = [jess.Id] }, TestWorld.Ct);

        Guid crewId;
        await using (var db = world.NewContext())
        {
            crewId = Assert.Single(await world.Crew(db).ListAsync(TestWorld.Ct)).Id;
            await world.Crew(db).RemoveMemberAsync(crewId, sam.Id, TestWorld.Ct);
        }

        await using var check = world.NewContext();
        Assert.Empty(await world.Crew(check).ListAsync(TestWorld.Ct));
        Assert.Empty(await world.Quests(check).ListAsync(TestWorld.Ct));
        Assert.Empty(await check.QuestInvitees.ToListAsync(TestWorld.Ct));
        Assert.Equal(jess.Id, (await check.Quests.SingleAsync(TestWorld.Ct)).MakerId); // Jess's own quest stays
    }

    [Fact]
    public async Task A_crew_has_room_for_a_group_of_friends_not_a_crowd()
    {
        var world = new TestWorld();
        var jess = await world.SignInAsync("Jess");
        var (_, code) = await MakeQuestAsync(world);
        await using (var seed = world.NewContext())
        {
            var crewId = (await seed.Quests.SingleAsync(TestWorld.Ct)).CrewId;
            for (var i = 1; i < CrewRules.MaxMembers; i++)
            {
                var friend = new User($"Friend {i}", Models.Enums.AvatarColour.Blue, Models.Enums.Language.En);
                seed.Users.Add(friend);
                seed.CrewMemberships.Add(new CrewMembership(crewId, friend.Id));
            }
            await seed.SaveChangesAsync(TestWorld.Ct);
        }

        await world.SignInAsync("One too many");
        await using var db = world.NewContext();
        await Assert.ThrowsAsync<RuleException>(() => world.Invites(db).JoinAsync(code, TestWorld.Ct));
    }
}
