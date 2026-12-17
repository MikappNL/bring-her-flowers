using Microsoft.EntityFrameworkCore;
using Quests.Server.Data.Entities;
using Quests.Server.Helpers.Exceptions;
using Quests.Server.Logic.Admin;
using Quests.Server.Tests.Support;

namespace Quests.Server.Tests.Admin;

public sealed class AdminTests
{
    private static AdminService Admin(TestWorld world, Server.Data.ApplicationDbContext db) =>
        new(db, world.CurrentUser, world.Time, new AdminOptions { Email = "mika@example.com" });

    private static async Task<User> WithEmailAsync(TestWorld world, string name, string email)
    {
        var user = await world.SignInAsync(name);
        await using var db = world.NewContext();
        (await db.Users.SingleAsync(u => u.Id == user.Id, TestWorld.Ct)).SetEmail(email);
        await db.SaveChangesAsync(TestWorld.Ct);
        return user;
    }

    [Fact]
    public async Task Counts_people_crews_quests_and_friendships_for_the_admin()
    {
        var world = new TestWorld();
        await world.SignInAsync("Guest");
        await using (var db = world.NewContext())
        {
            var quest = await world.Quests(db).CreateAsync(TestWorld.AQuest(), TestWorld.Ct);
            db.Sessions.Add(new Session(world.CurrentUser.UserId!.Value, "hash", world.Time.Now.UtcDateTime.AddDays(365)));
            await db.SaveChangesAsync(TestWorld.Ct);
        }
        var guestId = world.CurrentUser.UserId!.Value;
        var mika = await WithEmailAsync(world, "Mika", "mika@example.com");
        await using (var db = world.NewContext())
        {
            db.Friendships.AddRange(new Friendship(guestId, mika.Id), new Friendship(mika.Id, guestId));
            await db.SaveChangesAsync(TestWorld.Ct);
        }

        await using var check = world.NewContext();
        var stats = await Admin(world, check).StatsAsync(TestWorld.Ct);

        Assert.Equal(2, stats.People);
        Assert.Equal(1, stats.WithEmail);
        Assert.Equal(2, stats.NewThisWeek);
        Assert.Equal(1, stats.ActiveThisWeek);
        Assert.Equal(1, stats.Crews);
        Assert.Equal(1, stats.Quests);
        Assert.Equal(0, stats.QuestsDone);
        Assert.Equal(1, stats.Friendships);
    }

    [Fact]
    public async Task Anyone_else_finds_nothing_there()
    {
        var world = new TestWorld();
        await WithEmailAsync(world, "Sam", "sam@example.com");

        await using var db = world.NewContext();
        await Assert.ThrowsAsync<EntityNotFoundException>(() => Admin(world, db).StatsAsync(TestWorld.Ct));
        Assert.False(await Admin(world, db).IsAdminAsync(TestWorld.Ct));
    }

    [Fact]
    public async Task Without_an_admin_address_nobody_is_admin()
    {
        var world = new TestWorld();
        await world.SignInAsync("Guest");

        await using var db = world.NewContext();
        var admin = new AdminService(db, world.CurrentUser, world.Time, new AdminOptions());
        Assert.False(await admin.IsAdminAsync(TestWorld.Ct));
    }
}
