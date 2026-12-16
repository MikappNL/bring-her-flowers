using Microsoft.EntityFrameworkCore;
using Quests.Server.Data.Entities;
using Quests.Server.Helpers.Exceptions;
using Quests.Server.Tests.Support;

namespace Quests.Server.Tests.Quests;

public sealed class CompletingTests
{
    /// <summary>Jess makes a quest worth 50 points and shares it with Sam and Alex.</summary>
    private static async Task<(User Jess, User Sam, User Alex, Guid QuestId)> SetUpAsync(TestWorld world)
    {
        var jess = await world.SignInAsync("Jess");
        string code;
        Guid questId;
        await using (var db = world.NewContext())
        {
            var quest = await world.Quests(db).CreateAsync(TestWorld.AQuest(points: 50), TestWorld.Ct);
            (questId, code) = (quest.Id, quest.ShareCode!);
        }

        var sam = await world.SignInAsync("Sam");
        await using (var db = world.NewContext()) await world.Invites(db).JoinAsync(code, TestWorld.Ct);
        var alex = await world.SignInAsync("Alex");
        await using (var db = world.NewContext()) await world.Invites(db).JoinAsync(code, TestWorld.Ct);
        return (jess, sam, alex, questId);
    }

    private static async Task<int> PointsAsync(TestWorld world, User user)
    {
        await using var db = world.NewContext();
        return (await db.Users.SingleAsync(u => u.Id == user.Id, TestWorld.Ct)).Points;
    }

    [Fact]
    public async Task The_first_to_complete_earns_the_points_and_everyone_sees_who()
    {
        var world = new TestWorld();
        var (jess, sam, alex, questId) = await SetUpAsync(world);

        world.CurrentUser.UserId = sam.Id;
        await using (var db = world.NewContext())
        {
            var done = await world.Quests(db).CompleteAsync(questId, TestWorld.Ct);
            Assert.Equal(sam.Id, done.CompletedBy!.Id);
            Assert.Equal(world.Time.Now.UtcDateTime, done.CompletedOn);
        }

        world.CurrentUser.UserId = alex.Id;
        await using (var db = world.NewContext())
        {
            Assert.Equal("Sam", Assert.Single(await world.Quests(db).ListAsync(TestWorld.Ct)).CompletedBy!.Name);
            await Assert.ThrowsAsync<RuleException>(() => world.Quests(db).CompleteAsync(questId, TestWorld.Ct));
        }

        Assert.Equal(50, await PointsAsync(world, sam));
        Assert.Equal(0, await PointsAsync(world, alex));
        Assert.Equal(0, await PointsAsync(world, jess));
    }

    [Fact]
    public async Task A_maker_cannot_earn_points_on_their_own_quest()
    {
        var world = new TestWorld();
        var (jess, _, _, questId) = await SetUpAsync(world);

        world.CurrentUser.UserId = jess.Id;
        await using var db = world.NewContext();
        await Assert.ThrowsAsync<RuleException>(() => world.Quests(db).CompleteAsync(questId, TestWorld.Ct));
    }

    [Fact]
    public async Task Someone_who_does_not_see_the_quest_cannot_complete_it()
    {
        var world = new TestWorld();
        var (_, _, _, questId) = await SetUpAsync(world);

        await world.SignInAsync("Stranger");
        await using var db = world.NewContext();
        await Assert.ThrowsAsync<EntityNotFoundException>(() => world.Quests(db).CompleteAsync(questId, TestWorld.Ct));
    }

    [Fact]
    public async Task The_maker_reopens_it_and_the_points_go_back()
    {
        var world = new TestWorld();
        var (jess, sam, _, questId) = await SetUpAsync(world);
        world.CurrentUser.UserId = sam.Id;
        await using (var db = world.NewContext()) await world.Quests(db).CompleteAsync(questId, TestWorld.Ct);

        await using (var db = world.NewContext())
            await Assert.ThrowsAsync<EntityNotFoundException>(() => world.Quests(db).ReopenAsync(questId, TestWorld.Ct));

        world.CurrentUser.UserId = jess.Id;
        await using (var db = world.NewContext())
        {
            // A change of reward after it was done never changes what was earned.
            await world.Quests(db).UpdateAsync(questId, TestWorld.AQuest(points: 100), TestWorld.Ct);
        }
        await using (var db = world.NewContext())
        {
            var open = await world.Quests(db).ReopenAsync(questId, TestWorld.Ct);
            Assert.Null(open.CompletedBy);
        }

        Assert.Equal(0, await PointsAsync(world, sam));
    }

    [Fact]
    public async Task Removing_a_done_quest_keeps_the_points_earned()
    {
        var world = new TestWorld();
        var (jess, sam, _, questId) = await SetUpAsync(world);
        world.CurrentUser.UserId = sam.Id;
        await using (var db = world.NewContext()) await world.Quests(db).CompleteAsync(questId, TestWorld.Ct);

        world.CurrentUser.UserId = jess.Id;
        await using (var db = world.NewContext()) await world.Quests(db).DeleteAsync(questId, TestWorld.Ct);

        Assert.Equal(50, await PointsAsync(world, sam));
    }
}
