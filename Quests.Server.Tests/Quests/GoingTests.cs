using Microsoft.EntityFrameworkCore;
using Quests.Server.Helpers.Exceptions;
using Quests.Server.Models.Requests;
using Quests.Server.Tests.Support;

namespace Quests.Server.Tests.Quests;

/// <summary>
/// "Ik ben erbij": on an event (a quest with a start that everyone does on their own) people say they are coming, so
/// the maker can plan. It earns nothing, and only who sees the quest sees who is in.
/// </summary>
public sealed class GoingTests
{
    // The fake clock stands on 16 December 2026, 14:00 UTC.
    private static readonly DateTime Saturday = new(2026, 12, 19, 18, 30, 0, DateTimeKind.Utc);

    private static QuestRequest AnEvent() =>
        TestWorld.AQuest("Film night") with { ForWholeCrew = true, EveryoneCompletes = true, Times = new(Saturday, Saturday.AddHours(3.5)) };

    private static async Task<(Guid QuestId, Guid JessId, Guid KimId, Guid CrewId)> SetUpAsync(TestWorld world, QuestRequest quest)
    {
        var jess = await world.SignInAsync("Jess");
        Guid questId;
        await using (var db = world.NewContext())
            questId = (await world.Quests(db).CreateAsync(quest, TestWorld.Ct)).Id;

        string crewCode;
        Guid crewId;
        await using (var db = world.NewContext())
        {
            var crew = (await world.Crew(db).ListAsync(TestWorld.Ct)).Single();
            (crewCode, crewId) = (crew.JoinCode, crew.Id);
        }
        var kim = await world.SignInAsync("Kim");
        await using (var db = world.NewContext()) await world.Crew(db).JoinAsync(crewCode, TestWorld.Ct);
        return (questId, jess.Id, kim.Id, crewId);
    }

    [Fact]
    public async Task Someone_says_they_are_in_and_everyone_who_sees_it_sees_that()
    {
        var world = new TestWorld();
        var (questId, jessId, kimId, _) = await SetUpAsync(world, AnEvent());

        await using (var db = world.NewContext())
        {
            var quest = await world.Quests(db).GoAsync(questId, TestWorld.Ct);
            Assert.True(quest.GoingByMe);
            Assert.Equal(kimId, Assert.Single(quest.Going).Id);
        }
        // Saying it twice changes nothing.
        await using (var db = world.NewContext())
            Assert.Single((await world.Quests(db).GoAsync(questId, TestWorld.Ct)).Going);

        world.CurrentUser.UserId = jessId;
        await using (var db = world.NewContext())
        {
            var seen = Assert.Single(await world.Quests(db).ListAsync(TestWorld.Ct));
            Assert.Equal("Kim", Assert.Single(seen.Going).Name);
            Assert.False(seen.GoingByMe);
        }
    }

    [Fact]
    public async Task Who_is_in_comes_in_the_order_they_said_it()
    {
        var world = new TestWorld();
        var (questId, _, kimId, crewId) = await SetUpAsync(world, AnEvent());
        await using (var db = world.NewContext()) await world.Quests(db).GoAsync(questId, TestWorld.Ct);

        string code;
        await using (var db = world.NewContext())
            code = (await world.Crew(db).ListAsync(TestWorld.Ct)).Single(c => c.Id == crewId).JoinCode;
        world.Time.Now = world.Time.Now.AddMinutes(5);
        await world.SignInAsync("Sam");
        await using (var db = world.NewContext()) await world.Crew(db).JoinAsync(code, TestWorld.Ct);
        await using (var db = world.NewContext())
            Assert.Equal(["Kim", "Sam"], (await world.Quests(db).GoAsync(questId, TestWorld.Ct)).Going.Select(p => p.Name));
    }

    [Fact]
    public async Task Someone_can_take_it_back()
    {
        var world = new TestWorld();
        var (questId, _, _, _) = await SetUpAsync(world, AnEvent());
        await using (var db = world.NewContext()) await world.Quests(db).GoAsync(questId, TestWorld.Ct);

        await using (var db = world.NewContext())
        {
            var quest = await world.Quests(db).NotGoingAsync(questId, TestWorld.Ct);
            Assert.False(quest.GoingByMe);
            Assert.Empty(quest.Going);
        }
    }

    [Fact]
    public async Task Only_an_event_has_it()
    {
        var world = new TestWorld();
        var (noStart, _, _, _) = await SetUpAsync(world, AnEvent() with { Times = new(null, Saturday) });
        await using (var db = world.NewContext())
            await Assert.ThrowsAsync<RuleException>(() => world.Quests(db).GoAsync(noStart, TestWorld.Ct));

        var (forOne, _, _, _) = await SetUpAsync(world, AnEvent() with { EveryoneCompletes = false });
        await using (var db = world.NewContext())
            await Assert.ThrowsAsync<RuleException>(() => world.Quests(db).GoAsync(forOne, TestWorld.Ct));
    }

    [Fact]
    public async Task A_poster_quest_does_not_have_it()
    {
        var world = new TestWorld();
        await world.SignInAsync("Jess");
        string code;
        Guid questId;
        await using (var db = world.NewContext())
        {
            var quest = await world.Quests(db).CreateAsync(AnEvent() with { IsPublic = true }, TestWorld.Ct);
            (code, questId) = (quest.ShareCode!, quest.Id);
        }
        await world.SignInAsync("Kim");
        await using (var db = world.NewContext()) await world.Invites(db).JoinAsync(code, TestWorld.Ct);

        await using var check = world.NewContext();
        await Assert.ThrowsAsync<RuleException>(() => world.Quests(check).GoAsync(questId, TestWorld.Ct));
    }

    [Fact]
    public async Task Once_it_started_there_is_nothing_to_sign_up_for()
    {
        var world = new TestWorld();
        var (questId, _, _, _) = await SetUpAsync(world, AnEvent());

        world.Time.Now = Saturday;
        await using var db = world.NewContext();
        await Assert.ThrowsAsync<RuleException>(() => world.Quests(db).GoAsync(questId, TestWorld.Ct));
    }

    [Fact]
    public async Task The_maker_is_the_host_and_strangers_do_not_find_it()
    {
        var world = new TestWorld();
        var (questId, jessId, _, _) = await SetUpAsync(world, AnEvent());

        world.CurrentUser.UserId = jessId;
        await using (var db = world.NewContext())
            await Assert.ThrowsAsync<RuleException>(() => world.Quests(db).GoAsync(questId, TestWorld.Ct));

        await world.SignInAsync("Stranger");
        await using (var db = world.NewContext())
            await Assert.ThrowsAsync<EntityNotFoundException>(() => world.Quests(db).GoAsync(questId, TestWorld.Ct));
    }

    [Fact]
    public async Task Leaving_the_crew_takes_it_along()
    {
        var world = new TestWorld();
        var (questId, _, kimId, crewId) = await SetUpAsync(world, AnEvent());
        await using (var db = world.NewContext()) await world.Quests(db).GoAsync(questId, TestWorld.Ct);

        await using (var db = world.NewContext()) await world.Crew(db).RemoveMemberAsync(crewId, kimId, TestWorld.Ct);

        await using var check = world.NewContext();
        Assert.False(await check.QuestAttendees.AnyAsync(TestWorld.Ct));
    }

    [Fact]
    public async Task Someone_the_maker_takes_off_the_quest_is_no_longer_in()
    {
        var world = new TestWorld();
        var (questId, jessId, kimId, _) = await SetUpAsync(world, AnEvent());
        await using (var db = world.NewContext()) await world.Quests(db).GoAsync(questId, TestWorld.Ct);

        world.CurrentUser.UserId = jessId;
        await using (var db = world.NewContext())
            Assert.Empty((await world.Quests(db).UpdateAsync(questId, AnEvent() with { ForWholeCrew = false, InviteeIds = [] }, TestWorld.Ct)).Going);
        await using var check = world.NewContext();
        Assert.False(await check.QuestAttendees.AnyAsync(a => a.UserId == kimId, TestWorld.Ct));
    }

    [Fact]
    public async Task Deleting_the_account_takes_it_along()
    {
        var world = new TestWorld();
        var (questId, _, _, _) = await SetUpAsync(world, AnEvent());
        await using (var db = world.NewContext()) await world.Quests(db).GoAsync(questId, TestWorld.Ct);

        await using (var db = world.NewContext()) await world.Me(db).DeleteAsync(TestWorld.Ct);
        await using var check = world.NewContext();
        Assert.False(await check.QuestAttendees.AnyAsync(TestWorld.Ct));
    }

    [Fact]
    public async Task Removing_the_quest_takes_it_along()
    {
        var world = new TestWorld();
        var (questId, jessId, _, _) = await SetUpAsync(world, AnEvent());
        await using (var db = world.NewContext()) await world.Quests(db).GoAsync(questId, TestWorld.Ct);

        world.CurrentUser.UserId = jessId;
        await using (var db = world.NewContext()) await world.Quests(db).DeleteAsync(questId, TestWorld.Ct);
        await using var check = world.NewContext();
        Assert.False(await check.QuestAttendees.AnyAsync(TestWorld.Ct));
    }

    [Fact]
    public async Task Saying_you_are_in_earns_nothing()
    {
        var world = new TestWorld();
        var (questId, _, kimId, _) = await SetUpAsync(world, AnEvent());
        await using (var db = world.NewContext()) await world.Quests(db).GoAsync(questId, TestWorld.Ct);

        await using var check = world.NewContext();
        Assert.Equal(0, (await check.Users.SingleAsync(u => u.Id == kimId, TestWorld.Ct)).Points);
    }
}
