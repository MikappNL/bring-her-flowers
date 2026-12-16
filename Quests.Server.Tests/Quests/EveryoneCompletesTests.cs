using Microsoft.EntityFrameworkCore;
using Quests.Server.Data.Entities;
using Quests.Server.Helpers.Exceptions;
using Quests.Server.Tests.Support;

namespace Quests.Server.Tests.Quests;

/// <summary>A quest everyone invited does on their own ("ride the roller coaster"), each earning its points.</summary>
public sealed class EveryoneCompletesTests
{
    private static async Task<(User Jess, User Sam, User Alex, Guid QuestId)> SetUpAsync(TestWorld world)
    {
        var jess = await world.SignInAsync("Jess");
        string code;
        Guid questId;
        await using (var db = world.NewContext())
        {
            var quest = await world.Quests(db).CreateAsync(TestWorld.AQuest(points: 50) with { EveryoneCompletes = true }, TestWorld.Ct);
            Assert.True(quest.EveryoneCompletes);
            (questId, code) = (quest.Id, quest.ShareCode!);
        }

        var sam = await world.SignInAsync("Sam");
        await using (var db = world.NewContext()) await world.Invites(db).JoinAsync(code, TestWorld.Ct);
        var alex = await world.SignInAsync("Alex");
        await using (var db = world.NewContext()) await world.Invites(db).JoinAsync(code, TestWorld.Ct);
        return (jess, sam, alex, questId);
    }

    private static async Task<(int Total, int InCrew)> PointsAsync(TestWorld world, User user)
    {
        await using var db = world.NewContext();
        var total = (await db.Users.SingleAsync(u => u.Id == user.Id, TestWorld.Ct)).Points;
        var inCrew = await db.CrewMemberships.Where(m => m.UserId == user.Id).SumAsync(m => m.Points, TestWorld.Ct);
        return (total, inCrew);
    }

    [Fact]
    public async Task Each_invitee_completes_it_once_and_earns_the_points()
    {
        var world = new TestWorld();
        var (jess, sam, alex, questId) = await SetUpAsync(world);

        world.CurrentUser.UserId = sam.Id;
        await using (var db = world.NewContext())
        {
            var done = await world.Quests(db).CompleteAsync(questId, TestWorld.Ct);
            Assert.True(done.DoneByMe);
            Assert.Null(done.CompletedBy);
            Assert.Equal("Sam", Assert.Single(done.Completions).Person.Name);
        }
        await using (var db = world.NewContext())
            await Assert.ThrowsAsync<RuleException>(() => world.Quests(db).CompleteAsync(questId, TestWorld.Ct));

        world.CurrentUser.UserId = alex.Id;
        await using (var db = world.NewContext())
        {
            Assert.False(Assert.Single(await world.Quests(db).ListAsync(TestWorld.Ct)).DoneByMe);
            var done = await world.Quests(db).CompleteAsync(questId, TestWorld.Ct);
            Assert.Equal(["Sam", "Alex"], done.Completions.Select(c => c.Person.Name));
        }

        Assert.Equal((50, 50), await PointsAsync(world, sam));
        Assert.Equal((50, 50), await PointsAsync(world, alex));
        Assert.Equal((0, 0), await PointsAsync(world, jess));
    }

    [Fact]
    public async Task The_maker_still_cannot_complete_it()
    {
        var world = new TestWorld();
        var (jess, _, _, questId) = await SetUpAsync(world);

        world.CurrentUser.UserId = jess.Id;
        await using var db = world.NewContext();
        await Assert.ThrowsAsync<RuleException>(() => world.Quests(db).CompleteAsync(questId, TestWorld.Ct));
    }

    [Fact]
    public async Task Opening_it_again_takes_back_what_everyone_earned()
    {
        var world = new TestWorld();
        var (jess, sam, alex, questId) = await SetUpAsync(world);
        foreach (var user in new[] { sam, alex })
        {
            world.CurrentUser.UserId = user.Id;
            await using var db = world.NewContext();
            await world.Quests(db).CompleteAsync(questId, TestWorld.Ct);
        }

        world.CurrentUser.UserId = jess.Id;
        await using (var db = world.NewContext())
            Assert.Empty((await world.Quests(db).ReopenAsync(questId, TestWorld.Ct)).Completions);

        Assert.Equal((0, 0), await PointsAsync(world, sam));
        Assert.Equal((0, 0), await PointsAsync(world, alex));
    }

    [Fact]
    public async Task Removing_it_keeps_what_was_earned()
    {
        var world = new TestWorld();
        var (jess, sam, _, questId) = await SetUpAsync(world);
        world.CurrentUser.UserId = sam.Id;
        await using (var db = world.NewContext()) await world.Quests(db).CompleteAsync(questId, TestWorld.Ct);

        world.CurrentUser.UserId = jess.Id;
        await using (var db = world.NewContext()) await world.Quests(db).DeleteAsync(questId, TestWorld.Ct);

        Assert.Equal(50, (await PointsAsync(world, sam)).Total);
        await using var check = world.NewContext();
        Assert.Empty(await check.QuestCompletions.ToListAsync(TestWorld.Ct));
    }

    [Fact]
    public async Task An_account_that_goes_takes_its_completions_along_and_others_keep_theirs()
    {
        var world = new TestWorld();
        var (_, sam, alex, questId) = await SetUpAsync(world);
        foreach (var user in new[] { sam, alex })
        {
            world.CurrentUser.UserId = user.Id;
            await using var db = world.NewContext();
            await world.Quests(db).CompleteAsync(questId, TestWorld.Ct);
        }

        world.CurrentUser.UserId = sam.Id;
        await using (var db = world.NewContext()) await world.Me(db).DeleteAsync(TestWorld.Ct);

        await using var check = world.NewContext();
        Assert.Equal(alex.Id, (await check.QuestCompletions.SingleAsync(TestWorld.Ct)).UserId);
    }

    [Fact]
    public async Task A_quest_for_one_stays_for_one()
    {
        var world = new TestWorld();
        await world.SignInAsync("Jess");

        await using var db = world.NewContext();
        var quest = await world.Quests(db).CreateAsync(TestWorld.AQuest(), TestWorld.Ct);
        Assert.False(quest.EveryoneCompletes);

        // Fixed once made, like its crew: a change that leaves it out or asks otherwise keeps what it is.
        var changed = await world.Quests(db).UpdateAsync(quest.Id, TestWorld.AQuest() with { EveryoneCompletes = true }, TestWorld.Ct);
        Assert.False(changed.EveryoneCompletes);
    }
}
