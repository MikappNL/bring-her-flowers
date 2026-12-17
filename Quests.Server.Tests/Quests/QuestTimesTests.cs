using Microsoft.EntityFrameworkCore;
using Quests.Server.Helpers.Exceptions;
using Quests.Server.Logic.Quests;
using Quests.Server.Models.Requests;
using Quests.Server.Tests.Support;

namespace Quests.Server.Tests.Quests;

/// <summary>
/// A quest with a start or an end, for a party or a film night: before the start it shows but cannot be done, after
/// the end it leaves the map of everyone who did not do it, and the maker keeps it to change or remove.
/// </summary>
public sealed class QuestTimesTests
{
    // The fake clock stands on 16 December 2026, 14:00 UTC.
    private static readonly DateTime Saturday = new(2026, 12, 19, 18, 30, 0, DateTimeKind.Utc);

    private static async Task<(Guid QuestId, Guid JessId, Guid KimId)> SetUpAsync(TestWorld world, QuestTimes times, bool everyoneCompletes = false)
    {
        var jess = await world.SignInAsync("Jess");
        Guid questId;
        await using (var db = world.NewContext())
            questId = (await world.Quests(db).CreateAsync(TestWorld.AQuest() with { ForWholeCrew = true, EveryoneCompletes = everyoneCompletes, Times = times }, TestWorld.Ct)).Id;

        string crewCode;
        await using (var db = world.NewContext())
            crewCode = (await world.Crew(db).ListAsync(TestWorld.Ct)).Single().JoinCode;
        var kim = await world.SignInAsync("Kim");
        await using (var db = world.NewContext()) await world.Crew(db).JoinAsync(crewCode, TestWorld.Ct);
        return (questId, jess.Id, kim.Id);
    }

    [Fact]
    public async Task A_quest_has_no_times_unless_the_maker_sets_them()
    {
        var world = new TestWorld();
        await world.SignInAsync();
        await using var db = world.NewContext();

        var plain = await world.Quests(db).CreateAsync(TestWorld.AQuest(), TestWorld.Ct);
        Assert.Null(plain.StartsOn);
        Assert.Null(plain.EndsOn);

        var timed = await world.Quests(db).CreateAsync(TestWorld.AQuest() with { Times = new(Saturday, Saturday.AddHours(3.5)) }, TestWorld.Ct);
        Assert.Equal(Saturday, timed.StartsOn);
        Assert.Equal(Saturday.AddHours(3.5), timed.EndsOn);
    }

    [Fact]
    public async Task A_time_with_an_offset_is_kept_as_UTC()
    {
        var world = new TestWorld();
        await world.SignInAsync();
        await using var db = world.NewContext();

        var dutch = new DateTimeOffset(2026, 12, 19, 19, 30, 0, TimeSpan.FromHours(1)).UtcDateTime;
        var quest = await world.Quests(db).CreateAsync(TestWorld.AQuest() with { Times = new(dutch, null) }, TestWorld.Ct);
        Assert.Equal(Saturday, quest.StartsOn);
        Assert.Equal(DateTimeKind.Utc, quest.StartsOn!.Value.Kind);
    }

    [Fact]
    public void An_end_before_the_start_is_refused()
    {
        Assert.False(QuestRules.IsValid(TestWorld.AQuest() with { Times = new(Saturday, Saturday) }));
        Assert.False(QuestRules.IsValid(TestWorld.AQuest() with { Times = new(Saturday, Saturday.AddHours(-1)) }));
        Assert.True(QuestRules.IsValid(TestWorld.AQuest() with { Times = new(Saturday, Saturday.AddMinutes(1)) }));
        Assert.True(QuestRules.IsValid(TestWorld.AQuest() with { Times = new(null, null) }));
    }

    [Fact]
    public async Task An_end_that_has_passed_is_refused()
    {
        var world = new TestWorld();
        await world.SignInAsync();
        await using var db = world.NewContext();

        var past = world.Time.Now.UtcDateTime.AddMinutes(-1);
        await Assert.ThrowsAsync<RuleException>(() => world.Quests(db).CreateAsync(TestWorld.AQuest() with { Times = new(null, past) }, TestWorld.Ct));
    }

    [Fact]
    public async Task Before_the_start_it_shows_but_cannot_be_done()
    {
        var world = new TestWorld();
        var (questId, _, _) = await SetUpAsync(world, new(Saturday, null));

        await using (var db = world.NewContext())
        {
            Assert.Equal(questId, Assert.Single(await world.Quests(db).ListAsync(TestWorld.Ct)).Id);
            await Assert.ThrowsAsync<RuleException>(() => world.Quests(db).CompleteAsync(questId, TestWorld.Ct));
        }

        world.Time.Now = Saturday;
        await using (var db = world.NewContext())
            Assert.True((await world.Quests(db).CompleteAsync(questId, TestWorld.Ct)).DoneByMe);
    }

    [Fact]
    public async Task After_the_end_it_cannot_be_done_and_leaves_the_map_of_who_did_not_do_it()
    {
        var world = new TestWorld();
        var (questId, jessId, _) = await SetUpAsync(world, new(null, Saturday));

        world.Time.Now = Saturday;
        await using (var db = world.NewContext())
        {
            await Assert.ThrowsAsync<RuleException>(() => world.Quests(db).CompleteAsync(questId, TestWorld.Ct));
            Assert.Empty(await world.Quests(db).ListAsync(TestWorld.Ct));
        }

        // The maker keeps it, to change the end or remove it.
        world.CurrentUser.UserId = jessId;
        await using (var db = world.NewContext())
            Assert.Single(await world.Quests(db).ListAsync(TestWorld.Ct));
    }

    [Fact]
    public async Task Whoever_did_it_keeps_it_with_their_points()
    {
        var world = new TestWorld();
        var (questId, _, kimId) = await SetUpAsync(world, new(null, Saturday), everyoneCompletes: true);
        await using (var db = world.NewContext()) await world.Quests(db).CompleteAsync(questId, TestWorld.Ct);

        world.Time.Now = Saturday.AddDays(1);
        await using var check = world.NewContext();
        Assert.True(Assert.Single(await world.Quests(check).ListAsync(TestWorld.Ct)).DoneByMe);
        Assert.Equal(50, (await check.Users.SingleAsync(u => u.Id == kimId, TestWorld.Ct)).Points);
    }

    [Fact]
    public async Task The_maker_moves_the_end_to_bring_it_back_and_an_older_app_keeps_the_times()
    {
        var world = new TestWorld();
        var (questId, jessId, kimId) = await SetUpAsync(world, new(null, Saturday));

        world.Time.Now = Saturday.AddHours(1);
        world.CurrentUser.UserId = jessId;
        // An app from before the times sends none, and a rename keeps them even though the end has passed.
        await using (var db = world.NewContext())
            Assert.Equal(Saturday, (await world.Quests(db).UpdateAsync(questId, TestWorld.AQuest("Bring her tulips"), TestWorld.Ct)).EndsOn);
        await using (var db = world.NewContext())
            await world.Quests(db).UpdateAsync(questId, TestWorld.AQuest() with { Times = new(null, Saturday.AddDays(1)) }, TestWorld.Ct);

        world.CurrentUser.UserId = kimId;
        await using (var db = world.NewContext())
            Assert.Single(await world.Quests(db).ListAsync(TestWorld.Ct));

        world.CurrentUser.UserId = jessId;
        await using (var db = world.NewContext())
            Assert.Null((await world.Quests(db).UpdateAsync(questId, TestWorld.AQuest() with { Times = new(null, null) }, TestWorld.Ct)).EndsOn);
    }

    [Fact]
    public async Task A_link_or_poster_lets_nobody_join_after_the_end()
    {
        var world = new TestWorld();
        await world.SignInAsync("Jess");
        string code;
        await using (var db = world.NewContext())
            code = (await world.Quests(db).CreateAsync(TestWorld.AQuest() with { IsPublic = true, Times = new(Saturday, Saturday.AddHours(3)) }, TestWorld.Ct)).ShareCode!;

        await using (var db = world.NewContext())
            Assert.Equal(Saturday, (await world.Invites(db).PreviewAsync(code, TestWorld.Ct)).StartsOn);

        world.Time.Now = Saturday.AddHours(3);
        await world.SignInAsync("Kim");
        await using (var db = world.NewContext())
            await Assert.ThrowsAsync<RuleException>(() => world.Invites(db).JoinAsync(code, TestWorld.Ct));
    }

    [Fact]
    public async Task An_ended_quest_no_longer_counts_as_open_for_its_maker()
    {
        var world = new TestWorld();
        await world.SignInAsync();
        await using (var db = world.NewContext())
            for (var i = 0; i < QuestRules.MaxOpenPerMaker; i++)
                await world.Quests(db).CreateAsync(TestWorld.AQuest() with { Times = new(null, Saturday) }, TestWorld.Ct);

        world.Time.Now = Saturday;
        await using var check = world.NewContext();
        await world.Quests(check).CreateAsync(TestWorld.AQuest(), TestWorld.Ct);
    }
}
