using Microsoft.EntityFrameworkCore;
using Quests.Server.Data.Entities;
using Quests.Server.Tests.Support;

namespace Quests.Server.Tests.Quests;

/// <summary>
/// A quest behind a QR code on a poster: anyone who scans it may do it, without joining the maker's crew or learning
/// who else did it.
/// </summary>
public sealed class PublicQuestTests
{
    private static async Task<(User Jess, User Kim, Guid QuestId, string Code)> SetUpAsync(TestWorld world)
    {
        var jess = await world.SignInAsync("Jess");
        string code;
        Guid questId;
        await using (var db = world.NewContext())
        {
            var quest = await world.Quests(db).CreateAsync(TestWorld.AQuest(points: 30) with { IsPublic = true }, TestWorld.Ct);
            (questId, code) = (quest.Id, quest.ShareCode!);
        }

        // Kim is in Jess's crew, so she sees it as any crew quest.
        string crewCode;
        await using (var db = world.NewContext())
            crewCode = (await world.Crew(db).ListAsync(TestWorld.Ct)).Single().JoinCode;
        var kim = await world.SignInAsync("Kim");
        await using (var db = world.NewContext()) await world.Crew(db).JoinAsync(crewCode, TestWorld.Ct);
        return (jess, kim, questId, code);
    }

    private static async Task<User> ScanAsync(TestWorld world, string name, string code)
    {
        var user = await world.SignInAsync(name);
        await using var db = world.NewContext();
        await world.Invites(db).JoinAsync(code, TestWorld.Ct);
        return user;
    }

    [Fact]
    public async Task It_is_for_everyone_on_their_own_and_for_the_whole_crew()
    {
        var world = new TestWorld();
        var (_, kim, questId, _) = await SetUpAsync(world);

        world.CurrentUser.UserId = kim.Id;
        await using var db = world.NewContext();
        var quest = Assert.Single(await world.Quests(db).ListAsync(TestWorld.Ct));
        Assert.Equal(questId, quest.Id);
        Assert.True(quest.IsPublic);
        Assert.True(quest.EveryoneCompletes);
        Assert.True(quest.ForWholeCrew);
    }

    [Fact]
    public async Task Whoever_scans_it_sees_it_without_joining_the_crew()
    {
        var world = new TestWorld();
        var (_, _, questId, code) = await SetUpAsync(world);

        await using (var db = world.NewContext())
            Assert.True((await world.Invites(db).PreviewAsync(code, TestWorld.Ct)).IsPublic);

        var lee = await ScanAsync(world, "Lee", code);
        await ScanAsync(world, "Lee", code); // a second scan changes nothing

        await using (var db = world.NewContext())
        {
            world.CurrentUser.UserId = lee.Id;
            var quest = Assert.Single(await world.Quests(db).ListAsync(TestWorld.Ct));
            Assert.Equal(questId, quest.Id);
            Assert.Empty(await world.Crew(db).ListAsync(TestWorld.Ct));
            Assert.Empty(quest.Invitees);
            Assert.False(await db.CrewMemberships.AnyAsync(m => m.UserId == lee.Id, TestWorld.Ct));
        }
    }

    [Fact]
    public async Task A_scanner_earns_the_points_but_not_on_the_crews_leaderboard()
    {
        var world = new TestWorld();
        var (_, kim, questId, code) = await SetUpAsync(world);
        var lee = await ScanAsync(world, "Lee", code);

        await using (var db = world.NewContext())
        {
            var done = await world.Quests(db).CompleteAsync(questId, TestWorld.Ct);
            Assert.True(done.DoneByMe);
        }
        world.CurrentUser.UserId = kim.Id;
        await using (var db = world.NewContext()) await world.Quests(db).CompleteAsync(questId, TestWorld.Ct);

        await using (var db = world.NewContext())
        {
            Assert.Equal(30, (await db.Users.SingleAsync(u => u.Id == lee.Id, TestWorld.Ct)).Points);
            Assert.Equal(30, (await db.CrewMemberships.SingleAsync(m => m.UserId == kim.Id, TestWorld.Ct)).Points);
        }
    }

    [Fact]
    public async Task Nobody_learns_which_strangers_did_it_only_how_many()
    {
        var world = new TestWorld();
        var (jess, kim, questId, code) = await SetUpAsync(world);
        foreach (var name in new[] { "Lee", "Max" })
        {
            await ScanAsync(world, name, code);
            await using var db = world.NewContext();
            await world.Quests(db).CompleteAsync(questId, TestWorld.Ct);
        }
        world.CurrentUser.UserId = kim.Id;
        await using (var db = world.NewContext()) await world.Quests(db).CompleteAsync(questId, TestWorld.Ct);

        world.CurrentUser.UserId = jess.Id;
        await using (var db = world.NewContext())
        {
            var quest = Assert.Single(await world.Quests(db).ListAsync(TestWorld.Ct));
            Assert.Equal(3, quest.CompletionCount);
            Assert.Equal(["Kim"], quest.Completions.Select(c => c.Person.Name));
        }

        var nia = await ScanAsync(world, "Nia", code);
        await using (var db = world.NewContext())
        {
            var quest = await world.Quests(db).CompleteAsync(questId, TestWorld.Ct);
            Assert.Equal(["Kim", "Nia"], quest.Completions.Select(c => c.Person.Name));
            Assert.Equal(4, quest.CompletionCount);
        }
    }

    [Fact]
    public async Task Changing_it_keeps_it_public_and_keeps_who_scanned_it()
    {
        var world = new TestWorld();
        var (jess, _, questId, code) = await SetUpAsync(world);
        var lee = await ScanAsync(world, "Lee", code);

        world.CurrentUser.UserId = jess.Id;
        await using (var db = world.NewContext())
        {
            var changed = await world.Quests(db).UpdateAsync(
                questId,
                TestWorld.AQuest("Treat yourself") with { InviteeIds = [], ForWholeCrew = false, IsPublic = false },
                TestWorld.Ct);
            Assert.True(changed.IsPublic);
            Assert.True(changed.ForWholeCrew);
        }

        world.CurrentUser.UserId = lee.Id;
        await using (var db = world.NewContext())
            Assert.Equal("Treat yourself", Assert.Single(await world.Quests(db).ListAsync(TestWorld.Ct)).Title);
    }
}
