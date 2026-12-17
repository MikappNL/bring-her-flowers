using Microsoft.EntityFrameworkCore;
using Quests.Server.Data.Entities;
using Quests.Server.Helpers.Exceptions;
using Quests.Server.Logic.Homes;
using Quests.Server.Models.Requests;
using Quests.Server.Models.Results;
using Quests.Server.Tests.Support;

namespace Quests.Server.Tests.Homes;

public sealed class HomeTests
{
    private const double Latitude = 50.8901;
    private const double Longitude = 6.0204;

    private static async Task<T> As<T>(TestWorld world, User who, Func<HomeService, Task<T>> act)
    {
        world.CurrentUser.UserId = who.Id;
        await using var db = world.NewContext();
        return await act(world.Homes(db));
    }

    private static Task<List<SharedHomeResult>> HomesSeenByAsync(TestWorld world, User who) =>
        As(world, who, homes => homes.SeenAsync(TestWorld.Ct));

    private static Task<OwnHomeResult> ShareAsync(TestWorld world, User who, params HomeShareRequest[] shares) =>
        ShareAtAsync(world, who, Latitude, Longitude, shares);

    private static Task<OwnHomeResult> ShareAtAsync(TestWorld world, User who, double latitude, double longitude, params HomeShareRequest[] shares) =>
        As(world, who, homes => homes.SetAsync(new HomeRequest(latitude, longitude, [.. shares]), TestWorld.Ct));

    private static async Task MakeFriendsAsync(TestWorld world, User one, User other)
    {
        world.CurrentUser.UserId = one.Id;
        FriendLinkResult link;
        await using (var db = world.NewContext()) link = await world.Friends(db).CreateLinkAsync(TestWorld.Ct);
        world.CurrentUser.UserId = other.Id;
        await using (var db = world.NewContext()) await world.Friends(db).AcceptLinkAsync(link.Code, TestWorld.Ct);
    }

    private static async Task<CrewResult> CrewOfAsync(TestWorld world, params User[] people)
    {
        world.CurrentUser.UserId = people[0].Id;
        CrewResult crew;
        await using (var db = world.NewContext()) crew = await world.Crew(db).CreateAsync(new CrewRequest("Family"), TestWorld.Ct);
        foreach (var person in people.Skip(1))
        {
            world.CurrentUser.UserId = person.Id;
            await using var db = world.NewContext();
            await world.Crew(db).JoinAsync(crew.JoinCode, TestWorld.Ct);
        }
        return crew;
    }

    private static double MetresBetween(double lat1, double lng1, double lat2, double lng2)
    {
        const double earth = 6_371_000;
        var dLat = (lat2 - lat1) * Math.PI / 180;
        var dLng = (lng2 - lng1) * Math.PI / 180;
        var a = Math.Sin(dLat / 2) * Math.Sin(dLat / 2) +
                Math.Cos(lat1 * Math.PI / 180) * Math.Cos(lat2 * Math.PI / 180) * Math.Sin(dLng / 2) * Math.Sin(dLng / 2);
        return 2 * earth * Math.Asin(Math.Sqrt(a));
    }

    [Fact]
    public async Task A_friend_who_sees_it_exactly_gets_the_home_itself()
    {
        var world = new TestWorld();
        var sam = await world.SignInAsync("Sam");
        var mika = await world.SignInAsync("Mika");
        await MakeFriendsAsync(world, sam, mika);

        var own = await ShareAsync(world, sam, new HomeShareRequest(mika.Id, null, Exact: true));

        Assert.Equal([new HomeShareResult(mika.Id, null, true)], own.Shares);
        var seen = Assert.Single(await HomesSeenByAsync(world, mika));
        Assert.Equal(sam.Id, seen.Owner.Id);
        Assert.True(seen.Exact);
        Assert.Equal(Latitude, seen.Latitude);
        Assert.Equal(Longitude, seen.Longitude);
        Assert.Null(seen.RadiusMetres);
    }

    [Fact]
    public async Task Roughly_gives_only_a_point_near_the_home_that_stays_the_same_until_it_moves()
    {
        var world = new TestWorld();
        var sam = await world.SignInAsync("Sam");
        var mika = await world.SignInAsync("Mika");
        await MakeFriendsAsync(world, sam, mika);

        await ShareAsync(world, sam, new HomeShareRequest(mika.Id, null, Exact: false));
        var first = Assert.Single(await HomesSeenByAsync(world, mika));
        Assert.False(first.Exact);
        Assert.Equal(HomeRules.RoughRadiusMetres, first.RadiusMetres);
        Assert.True(MetresBetween(Latitude, Longitude, first.Latitude, first.Longitude) <= HomeRules.RoughOffsetMetres + 1);
        Assert.NotEqual((Latitude, Longitude), (first.Latitude, first.Longitude));

        // Looking again, or changing who sees it, never gives a new guess to average out.
        await ShareAsync(world, sam, new HomeShareRequest(mika.Id, null, Exact: false));
        var again = Assert.Single(await HomesSeenByAsync(world, mika));
        Assert.Equal((first.Latitude, first.Longitude), (again.Latitude, again.Longitude));

        await ShareAtAsync(world, sam, 50.9, 6.0, new HomeShareRequest(mika.Id, null, Exact: false));
        var moved = Assert.Single(await HomesSeenByAsync(world, mika));
        Assert.True(MetresBetween(50.9, 6.0, moved.Latitude, moved.Longitude) <= HomeRules.RoughOffsetMetres + 1);
    }

    [Fact]
    public async Task A_crew_sees_it_roughly_also_who_joins_later_and_never_exactly()
    {
        var world = new TestWorld();
        var sam = await world.SignInAsync("Sam");
        var mika = await world.SignInAsync("Mika");
        var crew = await CrewOfAsync(world, sam, mika);

        await Assert.ThrowsAsync<RuleException>(() => ShareAsync(world, sam, new HomeShareRequest(null, crew.Id, Exact: true)));
        await ShareAsync(world, sam, new HomeShareRequest(null, crew.Id, Exact: false));
        Assert.False(Assert.Single(await HomesSeenByAsync(world, mika)).Exact);

        var eva = await world.SignInAsync("Eva");
        world.CurrentUser.UserId = eva.Id;
        await using (var db = world.NewContext()) await world.Crew(db).JoinAsync(crew.JoinCode, TestWorld.Ct);
        Assert.Single(await HomesSeenByAsync(world, eva));
    }

    [Fact]
    public async Task Exactly_wins_when_someone_is_both_a_friend_and_in_the_crew()
    {
        var world = new TestWorld();
        var sam = await world.SignInAsync("Sam");
        var mika = await world.SignInAsync("Mika");
        var crew = await CrewOfAsync(world, sam, mika);
        await MakeFriendsAsync(world, sam, mika);

        await ShareAsync(world, sam, new HomeShareRequest(null, crew.Id, false), new HomeShareRequest(mika.Id, null, true));

        Assert.True(Assert.Single(await HomesSeenByAsync(world, mika)).Exact);
    }

    [Fact]
    public async Task Only_your_own_friends_and_crews_can_be_picked()
    {
        var world = new TestWorld();
        var sam = await world.SignInAsync("Sam");
        var stranger = await world.SignInAsync("Stranger");
        var otherCrew = await CrewOfAsync(world, stranger);

        await Assert.ThrowsAsync<EntityNotFoundException>(() => ShareAsync(world, sam, new HomeShareRequest(stranger.Id, null, true)));
        await Assert.ThrowsAsync<EntityNotFoundException>(() => ShareAsync(world, sam, new HomeShareRequest(null, otherCrew.Id, false)));
        Assert.Empty(await HomesSeenByAsync(world, stranger));
    }

    [Fact]
    public async Task Nobody_else_sees_it_and_the_server_forgets_it_once_nobody_does()
    {
        var world = new TestWorld();
        var sam = await world.SignInAsync("Sam");
        var mika = await world.SignInAsync("Mika");
        var tom = await world.SignInAsync("Tom");
        await MakeFriendsAsync(world, sam, mika);
        await ShareAsync(world, sam, new HomeShareRequest(mika.Id, null, true));

        Assert.Empty(await HomesSeenByAsync(world, tom));

        var own = await ShareAsync(world, sam);
        Assert.Empty(own.Shares);
        Assert.Empty(await HomesSeenByAsync(world, mika));
        await using var db = world.NewContext();
        Assert.False(await db.Homes.AnyAsync(TestWorld.Ct));
    }

    [Fact]
    public async Task Hiding_from_everyone_forgets_it_on_the_server()
    {
        var world = new TestWorld();
        var sam = await world.SignInAsync("Sam");
        var mika = await world.SignInAsync("Mika");
        await MakeFriendsAsync(world, sam, mika);
        await ShareAsync(world, sam, new HomeShareRequest(mika.Id, null, true));

        await As(world, sam, async homes => { await homes.HideAsync(TestWorld.Ct); return 0; });

        Assert.Empty(await HomesSeenByAsync(world, mika));
        Assert.Null((await As(world, sam, homes => homes.GetAsync(TestWorld.Ct))).Latitude);
        await using var db = world.NewContext();
        Assert.False(await db.Homes.AnyAsync(TestWorld.Ct));
        Assert.False(await db.HomeShares.AnyAsync(TestWorld.Ct));
    }

    [Fact]
    public async Task Removing_or_blocking_a_friend_takes_the_home_away_from_them_at_once()
    {
        var world = new TestWorld();
        var sam = await world.SignInAsync("Sam");
        var mika = await world.SignInAsync("Mika");
        var eva = await world.SignInAsync("Eva");
        await MakeFriendsAsync(world, sam, mika);
        await MakeFriendsAsync(world, sam, eva);
        await ShareAsync(world, sam, new HomeShareRequest(mika.Id, null, true), new HomeShareRequest(eva.Id, null, false));

        world.CurrentUser.UserId = mika.Id;
        await using (var db = world.NewContext()) await world.Friends(db).RemoveAsync(sam.Id, TestWorld.Ct);
        Assert.Empty(await HomesSeenByAsync(world, mika));
        Assert.Equal([new HomeShareResult(eva.Id, null, false)], (await As(world, sam, homes => homes.GetAsync(TestWorld.Ct))).Shares);

        world.CurrentUser.UserId = sam.Id;
        await using (var db = world.NewContext()) await world.Friends(db).BlockAsync(eva.Id, TestWorld.Ct);
        Assert.Empty(await HomesSeenByAsync(world, eva));
        await using var check = world.NewContext();
        Assert.False(await check.Homes.AnyAsync(TestWorld.Ct));
    }

    [Fact]
    public async Task Leaving_the_crew_ends_what_that_crew_saw()
    {
        var world = new TestWorld();
        var sam = await world.SignInAsync("Sam");
        var mika = await world.SignInAsync("Mika");
        var crew = await CrewOfAsync(world, sam, mika);
        await ShareAsync(world, sam, new HomeShareRequest(null, crew.Id, false));

        world.CurrentUser.UserId = sam.Id;
        await using (var db = world.NewContext()) await world.Crew(db).RemoveMemberAsync(crew.Id, sam.Id, TestWorld.Ct);

        Assert.Empty(await HomesSeenByAsync(world, mika));
        await using var check = world.NewContext();
        Assert.False(await check.Homes.AnyAsync(TestWorld.Ct));
    }

    [Fact]
    public async Task Someone_blocked_never_sees_the_home_through_a_crew()
    {
        var world = new TestWorld();
        var sam = await world.SignInAsync("Sam");
        var mika = await world.SignInAsync("Mika");
        var crew = await CrewOfAsync(world, sam, mika);
        await ShareAsync(world, sam, new HomeShareRequest(null, crew.Id, false));

        world.CurrentUser.UserId = sam.Id;
        await using (var db = world.NewContext()) await world.Friends(db).BlockAsync(mika.Id, TestWorld.Ct);

        Assert.Empty(await HomesSeenByAsync(world, mika));
    }

    [Fact]
    public async Task After_ninety_days_it_asks_once_whether_it_is_still_right()
    {
        var world = new TestWorld();
        var sam = await world.SignInAsync("Sam");
        var mika = await world.SignInAsync("Mika");
        await MakeFriendsAsync(world, sam, mika);
        await ShareAsync(world, sam, new HomeShareRequest(mika.Id, null, true));
        Assert.False((await As(world, sam, homes => homes.GetAsync(TestWorld.Ct))).AskAgain);

        world.Time.Now = world.Time.Now.Add(HomeRules.AskAgainAfter);
        Assert.True((await As(world, sam, homes => homes.GetAsync(TestWorld.Ct))).AskAgain);

        await As(world, sam, async homes => { await homes.CheckedAsync(TestWorld.Ct); return 0; });
        Assert.False((await As(world, sam, homes => homes.GetAsync(TestWorld.Ct))).AskAgain);
    }

    [Fact]
    public async Task Deleting_the_account_forgets_the_home_and_what_others_shared_with_it()
    {
        var world = new TestWorld();
        var sam = await world.SignInAsync("Sam");
        var mika = await world.SignInAsync("Mika");
        await MakeFriendsAsync(world, sam, mika);
        await ShareAsync(world, sam, new HomeShareRequest(mika.Id, null, true));
        await ShareAsync(world, mika, new HomeShareRequest(sam.Id, null, false));

        world.CurrentUser.UserId = mika.Id;
        await using (var db = world.NewContext()) await world.Me(db).DeleteAsync(TestWorld.Ct);

        await using var check = world.NewContext();
        Assert.False(await check.Homes.AnyAsync(TestWorld.Ct));
        Assert.False(await check.HomeShares.AnyAsync(TestWorld.Ct));
    }
}
