using Microsoft.EntityFrameworkCore;
using Quests.Server.Data.Entities;
using Quests.Server.Helpers.Exceptions;
using Quests.Server.Logic.Quests;
using Quests.Server.Models.Requests;
using Quests.Server.Models.Results;
using Quests.Server.Tests.Support;

namespace Quests.Server.Tests.Quests;

public sealed class CrewTests
{
    private static async Task<CrewResult> NewCrewAsync(TestWorld world, string name)
    {
        await using var db = world.NewContext();
        return await world.Crew(db).CreateAsync(new CrewRequest(name), TestWorld.Ct);
    }

    private static async Task JoinCrewAsync(TestWorld world, User who, string code)
    {
        world.CurrentUser.UserId = who.Id;
        await using var db = world.NewContext();
        await world.Crew(db).JoinAsync(code, TestWorld.Ct);
    }

    private static async Task<QuestResult> MakeQuestAsync(TestWorld world, QuestRequest request)
    {
        await using var db = world.NewContext();
        return await world.Quests(db).CreateAsync(request, TestWorld.Ct);
    }

    private static async Task<List<QuestResult>> QuestsOfAsync(TestWorld world, User who)
    {
        world.CurrentUser.UserId = who.Id;
        await using var db = world.NewContext();
        return await world.Quests(db).ListAsync(TestWorld.Ct);
    }

    [Fact]
    public async Task Whoever_makes_a_crew_is_its_captain()
    {
        var world = new TestWorld();
        var jess = await world.SignInAsync("Jess");

        var crew = await NewCrewAsync(world, "  The   Family ");

        Assert.Equal("The Family", crew.Name);
        Assert.True(crew.IsCaptain);
        var member = Assert.Single(crew.Members);
        Assert.Equal((jess.Id, 0, true), (member.Id, member.Points, member.IsCaptain));
        Assert.Equal(ShareCodes.Length, crew.JoinCode.Length);
    }

    [Fact]
    public async Task The_crew_link_shows_the_crew_and_joining_shows_its_quests_for_everyone()
    {
        var world = new TestWorld();
        var jess = await world.SignInAsync("Jess");
        var crew = await NewCrewAsync(world, "Family");
        var forAll = await MakeQuestAsync(world, TestWorld.AQuest("For all") with { CrewId = crew.Id, ForWholeCrew = true });
        await MakeQuestAsync(world, TestWorld.AQuest("Only Jess") with { CrewId = crew.Id });

        world.CurrentUser.UserId = null;
        await using (var db = world.NewContext())
        {
            var preview = await world.Crew(db).PreviewAsync(crew.JoinCode, TestWorld.Ct);
            Assert.Equal(("Family", "Jess", 1), (preview.Name, preview.Captain.Name, preview.MemberCount));
            await Assert.ThrowsAsync<EntityNotFoundException>(() => world.Crew(db).PreviewAsync("nothing-here", TestWorld.Ct));
        }

        var sam = await world.SignInAsync("Sam");
        await JoinCrewAsync(world, sam, crew.JoinCode);
        await JoinCrewAsync(world, sam, crew.JoinCode); // a second tap changes nothing

        var seen = Assert.Single(await QuestsOfAsync(world, sam));
        Assert.Equal(forAll.Id, seen.Id);
        Assert.True(seen.ForWholeCrew);
        await using var check = world.NewContext();
        Assert.Equal(2, await check.CrewMemberships.CountAsync(TestWorld.Ct));
    }

    [Fact]
    public async Task Each_crew_sees_only_its_own_quests_and_people()
    {
        var world = new TestWorld();
        var jess = await world.SignInAsync("Jess");
        var family = await NewCrewAsync(world, "Family");
        var work = await NewCrewAsync(world, "Work");
        var sam = await world.SignInAsync("Sam");
        await JoinCrewAsync(world, sam, family.JoinCode);
        var alex = await world.SignInAsync("Alex");
        await JoinCrewAsync(world, alex, work.JoinCode);

        world.CurrentUser.UserId = jess.Id;
        await MakeQuestAsync(world, TestWorld.AQuest("Family dinner") with { CrewId = family.Id, ForWholeCrew = true });
        await MakeQuestAsync(world, TestWorld.AQuest("Coffee for Alex") with { CrewId = work.Id, InviteeIds = [alex.Id] });
        await Assert.ThrowsAsync<RuleException>(() =>
            MakeQuestAsync(world, TestWorld.AQuest() with { CrewId = family.Id, InviteeIds = [alex.Id] }));

        Assert.Equal("Family dinner", Assert.Single(await QuestsOfAsync(world, sam)).Title);
        Assert.Equal("Coffee for Alex", Assert.Single(await QuestsOfAsync(world, alex)).Title);

        // Alex is not in Family, so it answers as missing.
        world.CurrentUser.UserId = alex.Id;
        await Assert.ThrowsAsync<EntityNotFoundException>(() => MakeQuestAsync(world, TestWorld.AQuest() with { CrewId = family.Id }));
    }

    [Fact]
    public async Task A_quest_without_a_crew_goes_to_the_makers_own_one()
    {
        var world = new TestWorld();
        var jess = await world.SignInAsync("Jess");

        var first = await MakeQuestAsync(world, TestWorld.AQuest());
        var second = await MakeQuestAsync(world, TestWorld.AQuest());

        Assert.Equal(first.CrewId, second.CrewId);
        await using var check = world.NewContext();
        var crew = await check.Crews.SingleAsync(TestWorld.Ct);
        Assert.Equal(("Jess's crew", jess.Id), (crew.Name, crew.CaptainId));
    }

    [Fact]
    public async Task Turning_a_quest_to_the_whole_crew_drops_its_invitations_and_mails_the_rest()
    {
        var world = new TestWorld();
        var jess = await world.SignInAsync("Jess");
        var crew = await NewCrewAsync(world, "Family");
        var sam = await world.SignInAsync("Sam");
        await JoinCrewAsync(world, sam, crew.JoinCode);
        var alex = await world.SignInAsync("Alex");
        await JoinCrewAsync(world, alex, crew.JoinCode);
        await using (var db = world.NewContext())
        {
            foreach (var user in await db.Users.ToListAsync(TestWorld.Ct)) user.SetEmail($"{user.Name.ToLowerInvariant()}@example.com");
            await db.SaveChangesAsync(TestWorld.Ct);
        }

        world.CurrentUser.UserId = jess.Id;
        var quest = await MakeQuestAsync(world, TestWorld.AQuest() with { CrewId = crew.Id, InviteeIds = [sam.Id] });
        Assert.Equal("sam@example.com", Assert.Single(world.Mail.Pending()).To);

        await using (var db = world.NewContext())
        {
            var changed = await world.Quests(db).UpdateAsync(quest.Id, TestWorld.AQuest() with { ForWholeCrew = true }, TestWorld.Ct);
            Assert.True(changed.ForWholeCrew);
            Assert.Empty(changed.Invitees);
        }

        Assert.Equal("alex@example.com", Assert.Single(world.Mail.Pending()).To);
        Assert.Single(await QuestsOfAsync(world, sam));
        Assert.Single(await QuestsOfAsync(world, alex));
    }

    [Fact]
    public async Task Only_the_captain_renames_and_takes_others_out_but_anyone_leaves()
    {
        var world = new TestWorld();
        var jess = await world.SignInAsync("Jess");
        var crew = await NewCrewAsync(world, "Family");
        var sam = await world.SignInAsync("Sam");
        await JoinCrewAsync(world, sam, crew.JoinCode);
        var alex = await world.SignInAsync("Alex");
        await JoinCrewAsync(world, alex, crew.JoinCode);
        var stranger = await world.SignInAsync("Stranger");

        await using (var db = world.NewContext())
            await Assert.ThrowsAsync<EntityNotFoundException>(() => world.Crew(db).RenameAsync(crew.Id, new CrewRequest("Mine"), TestWorld.Ct));

        world.CurrentUser.UserId = sam.Id;
        await using (var db = world.NewContext())
        {
            await Assert.ThrowsAsync<ForbiddenException>(() => world.Crew(db).RenameAsync(crew.Id, new CrewRequest("Sam's"), TestWorld.Ct));
            await Assert.ThrowsAsync<ForbiddenException>(() => world.Crew(db).RemoveMemberAsync(crew.Id, alex.Id, TestWorld.Ct));
            await world.Crew(db).RemoveMemberAsync(crew.Id, sam.Id, TestWorld.Ct);
        }

        world.CurrentUser.UserId = jess.Id;
        await using (var db = world.NewContext())
        {
            Assert.Equal("The Family", (await world.Crew(db).RenameAsync(crew.Id, new CrewRequest("The Family"), TestWorld.Ct)).Name);
            await world.Crew(db).RemoveMemberAsync(crew.Id, alex.Id, TestWorld.Ct);
        }

        await using var check = world.NewContext();
        Assert.Equal(jess.Id, (await check.CrewMemberships.SingleAsync(TestWorld.Ct)).UserId);
        _ = stranger;
    }

    [Fact]
    public async Task Someone_the_captain_took_out_cannot_come_back_through_the_crews_links()
    {
        var world = new TestWorld();
        var jess = await world.SignInAsync("Jess");
        var crew = await NewCrewAsync(world, "Family");
        var sam = await world.SignInAsync("Sam");
        await JoinCrewAsync(world, sam, crew.JoinCode);
        world.CurrentUser.UserId = jess.Id;
        var forAll = await MakeQuestAsync(world, TestWorld.AQuest("For all") with { CrewId = crew.Id, ForWholeCrew = true });
        var forSam = await MakeQuestAsync(world, TestWorld.AQuest("For Sam") with { CrewId = crew.Id, InviteeIds = [sam.Id] });
        var poster = await MakeQuestAsync(world, TestWorld.AQuest("Poster") with { CrewId = crew.Id, IsPublic = true });
        await using (var db = world.NewContext()) await world.Crew(db).RemoveMemberAsync(crew.Id, sam.Id, TestWorld.Ct);

        // Every link of the crew answers as if it no longer works.
        world.CurrentUser.UserId = sam.Id;
        await using (var db = world.NewContext())
        {
            await Assert.ThrowsAsync<EntityNotFoundException>(() => world.Crew(db).JoinAsync(crew.JoinCode, TestWorld.Ct));
            foreach (var code in new[] { forAll.ShareCode!, forSam.ShareCode!, poster.ShareCode! })
                await Assert.ThrowsAsync<EntityNotFoundException>(() => world.Invites(db).JoinAsync(code, TestWorld.Ct));
        }
        Assert.Empty(await QuestsOfAsync(world, sam));
        await using (var db = world.NewContext())
        {
            Assert.Empty(await world.Crew(db).ListAsync(TestWorld.Ct));
            Assert.False(await db.QuestInvitees.AnyAsync(i => i.UserId == sam.Id, TestWorld.Ct));
        }

        // The same links keep working for everyone else.
        var alex = await world.SignInAsync("Alex");
        await JoinCrewAsync(world, alex, crew.JoinCode);
        Assert.Contains(await QuestsOfAsync(world, alex), q => q.Id == forAll.Id);
    }

    [Fact]
    public async Task Someone_who_left_on_their_own_can_come_back()
    {
        var world = new TestWorld();
        await world.SignInAsync("Jess");
        var crew = await NewCrewAsync(world, "Family");
        var sam = await world.SignInAsync("Sam");
        await JoinCrewAsync(world, sam, crew.JoinCode);
        await using (var db = world.NewContext()) await world.Crew(db).RemoveMemberAsync(crew.Id, sam.Id, TestWorld.Ct);

        await JoinCrewAsync(world, sam, crew.JoinCode);

        await using var check = world.NewContext();
        Assert.True(await check.CrewMemberships.AnyAsync(m => m.CrewId == crew.Id && m.UserId == sam.Id, TestWorld.Ct));
    }

    [Fact]
    public async Task Who_was_taken_out_goes_with_their_account_or_with_the_crew()
    {
        var world = new TestWorld();
        var jess = await world.SignInAsync("Jess");
        var family = await NewCrewAsync(world, "Family");
        var work = await NewCrewAsync(world, "Work");
        var sam = await world.SignInAsync("Sam");
        await JoinCrewAsync(world, sam, family.JoinCode);
        var alex = await world.SignInAsync("Alex");
        await JoinCrewAsync(world, alex, work.JoinCode);
        world.CurrentUser.UserId = jess.Id;
        await using (var db = world.NewContext())
        {
            await world.Crew(db).RemoveMemberAsync(family.Id, sam.Id, TestWorld.Ct);
            await world.Crew(db).RemoveMemberAsync(work.Id, alex.Id, TestWorld.Ct);
        }
        await using (var db = world.NewContext()) Assert.Equal(2, await db.CrewRemovals.CountAsync(TestWorld.Ct));

        world.CurrentUser.UserId = sam.Id;
        await using (var db = world.NewContext()) await world.Me(db).DeleteAsync(TestWorld.Ct);
        world.CurrentUser.UserId = jess.Id;
        await using (var db = world.NewContext()) await world.Crew(db).RemoveMemberAsync(work.Id, jess.Id, TestWorld.Ct);

        await using var check = world.NewContext();
        Assert.Empty(await check.CrewRemovals.ToListAsync(TestWorld.Ct));
    }

    [Fact]
    public async Task The_captaincy_passes_on_and_a_crew_ends_with_its_last_member()
    {
        var world = new TestWorld();
        var jess = await world.SignInAsync("Jess");
        var crew = await NewCrewAsync(world, "Family");
        var sam = await world.SignInAsync("Sam");
        await JoinCrewAsync(world, sam, crew.JoinCode);
        world.Time.Now = world.Time.Now.AddMinutes(1);
        var alex = await world.SignInAsync("Alex");
        await JoinCrewAsync(world, alex, crew.JoinCode);

        world.CurrentUser.UserId = jess.Id;
        await using (var db = world.NewContext()) await world.Crew(db).RemoveMemberAsync(crew.Id, jess.Id, TestWorld.Ct);
        await using (var db = world.NewContext()) Assert.Equal(sam.Id, (await db.Crews.SingleAsync(TestWorld.Ct)).CaptainId);

        foreach (var who in new[] { sam, alex })
        {
            world.CurrentUser.UserId = who.Id;
            await using var db = world.NewContext();
            await world.Crew(db).RemoveMemberAsync(crew.Id, who.Id, TestWorld.Ct);
        }

        await using var check = world.NewContext();
        Assert.Empty(await check.Crews.ToListAsync(TestWorld.Ct));
    }

    [Fact]
    public async Task Completing_earns_points_in_the_crew_and_reopening_takes_them_back()
    {
        var world = new TestWorld();
        var jess = await world.SignInAsync("Jess");
        var crew = await NewCrewAsync(world, "Family");
        var sam = await world.SignInAsync("Sam");
        await JoinCrewAsync(world, sam, crew.JoinCode);
        world.CurrentUser.UserId = jess.Id;
        var quest = await MakeQuestAsync(world, TestWorld.AQuest(points: 25) with { CrewId = crew.Id, ForWholeCrew = true });

        world.CurrentUser.UserId = sam.Id;
        await using (var db = world.NewContext()) await world.Quests(db).CompleteAsync(quest.Id, TestWorld.Ct);
        await using (var db = world.NewContext())
        {
            var board = Assert.Single(await world.Crew(db).ListAsync(TestWorld.Ct)).Members;
            Assert.Equal([("Sam", 25), ("Jess", 0)], board.Select(m => (m.Name, m.Points)));
        }

        world.CurrentUser.UserId = jess.Id;
        await using (var db = world.NewContext()) await world.Quests(db).ReopenAsync(quest.Id, TestWorld.Ct);
        await using var check = world.NewContext();
        Assert.All(await check.CrewMemberships.ToListAsync(TestWorld.Ct), m => Assert.Equal(0, m.Points));
    }

    [Fact]
    public async Task Someone_can_be_in_a_handful_of_crews_not_endless()
    {
        var world = new TestWorld();
        await world.SignInAsync("Jess");
        for (var i = 0; i < CrewRules.MaxCrewsPerPerson; i++) await NewCrewAsync(world, $"Crew {i}");

        await Assert.ThrowsAsync<RuleException>(() => NewCrewAsync(world, "One too many"));
    }

    [Fact]
    public void A_crew_needs_a_short_name()
    {
        Assert.Null(CrewRules.CleanName("   "));
        Assert.Null(CrewRules.CleanName(new string('x', Crew.NameMaxLength + 1)));
        Assert.Equal("Family", CrewRules.CleanName(" Family "));
        Assert.Equal(Crew.NameMaxLength, CrewRules.DefaultName(new string('x', 30)).Length);
    }
}
