using Microsoft.EntityFrameworkCore;
using Quests.Server.Data;
using Quests.Server.Data.Entities;
using Quests.Server.Helpers.Exceptions;
using Quests.Server.Models.Requests;
using Quests.Server.Models.Results;
using Quests.Server.Tests.Support;

namespace Quests.Server.Tests.Homes;

/// <summary>A quest at a friend's home: only for people who see that home exactly, and it follows the home.</summary>
public sealed class HomeQuestTests
{
    private const double Latitude = 50.8901;
    private const double Longitude = 6.0204;

    private sealed record People(TestWorld World, User Sam, User Mika, User Eva, CrewResult Crew);

    /// <summary>Sam, Mika and Eva share a crew and are friends; Sam shows Mika the home exactly and Eva roughly.</summary>
    private static async Task<People> SetUpAsync()
    {
        var world = new TestWorld();
        var sam = await world.SignInAsync("Sam");
        var mika = await world.SignInAsync("Mika");
        var eva = await world.SignInAsync("Eva");
        await MakeFriendsAsync(world, sam, mika);
        await MakeFriendsAsync(world, sam, eva);
        var crew = await CrewOfAsync(world, mika, sam, eva);
        await ShareAsync(world, sam, Latitude, Longitude, Exact(mika), Rough(eva));
        return new People(world, sam, mika, eva, crew);
    }

    private static HomeShareRequest Exact(User friend) => new(friend.Id, null, true);
    private static HomeShareRequest Rough(User friend) => new(friend.Id, null, false);

    private static QuestRequest AtHomeOf(People p, User owner, params User[] invitees) =>
        TestWorld.AQuest() with { CrewId = p.Crew.Id, InviteeIds = invitees.Select(i => i.Id).ToList(), AtHomeOf = owner.Id };

    private static async Task<T> As<T>(TestWorld world, User who, Func<ApplicationDbContext, Task<T>> act)
    {
        world.CurrentUser.UserId = who.Id;
        await using var db = world.NewContext();
        return await act(db);
    }

    private static Task<QuestResult> MakeAsync(People p, User maker, QuestRequest request) =>
        As(p.World, maker, db => p.World.Quests(db).CreateAsync(request, TestWorld.Ct));

    private static Task<OwnHomeResult> ShareAsync(TestWorld world, User who, double latitude, double longitude, params HomeShareRequest[] shares) =>
        As(world, who, db => world.Homes(db).SetAsync(new HomeRequest(latitude, longitude, [.. shares]), TestWorld.Ct));

    private static Task<List<QuestResult>> QuestsOfAsync(People p, User who) =>
        As(p.World, who, db => p.World.Quests(db).ListAsync(TestWorld.Ct));

    private static async Task MakeFriendsAsync(TestWorld world, User one, User other)
    {
        var link = await As(world, one, db => world.Friends(db).CreateLinkAsync(TestWorld.Ct));
        await As(world, other, async db =>
        {
            await world.Friends(db).AcceptLinkAsync(link.Code, TestWorld.Ct);
            return true;
        });
    }

    private static async Task<CrewResult> CrewOfAsync(TestWorld world, params User[] people)
    {
        var crew = await As(world, people[0], db => world.Crew(db).CreateAsync(new CrewRequest("Family"), TestWorld.Ct));
        foreach (var person in people.Skip(1))
            await As(world, person, db => world.Crew(db).JoinAsync(crew.JoinCode, TestWorld.Ct));
        return crew;
    }

    [Fact]
    public async Task A_friend_who_sees_the_home_exactly_drops_a_quest_on_it_for_its_owner()
    {
        var p = await SetUpAsync();

        var quest = await MakeAsync(p, p.Mika, AtHomeOf(p, p.Sam, p.Sam));

        // The pin is the home, whatever place the app sent along.
        Assert.Equal(Latitude, quest.Latitude);
        Assert.Equal(Longitude, quest.Longitude);
        Assert.Equal(p.Sam.Id, quest.AtHomeOf?.Id);
        Assert.Single(await QuestsOfAsync(p, p.Sam));
    }

    [Fact]
    public async Task Someone_who_sees_the_home_only_roughly_cannot_drop_a_quest_on_it()
    {
        var p = await SetUpAsync();

        await Assert.ThrowsAsync<EntityNotFoundException>(() => MakeAsync(p, p.Eva, AtHomeOf(p, p.Sam, p.Sam)));
    }

    [Fact]
    public async Task A_quest_at_a_home_is_only_for_people_who_see_that_home_exactly()
    {
        var p = await SetUpAsync();

        await Assert.ThrowsAsync<RuleException>(() => MakeAsync(p, p.Mika, AtHomeOf(p, p.Sam, p.Sam, p.Eva)));
        await Assert.ThrowsAsync<RuleException>(() => MakeAsync(p, p.Mika, AtHomeOf(p, p.Sam) with { ForWholeCrew = true }));
        await Assert.ThrowsAsync<RuleException>(() => MakeAsync(p, p.Mika, AtHomeOf(p, p.Sam) with { IsPublic = true }));
    }

    [Fact]
    public async Task Changing_the_quest_keeps_it_on_the_home_and_for_who_sees_it()
    {
        var p = await SetUpAsync();
        var quest = await MakeAsync(p, p.Mika, AtHomeOf(p, p.Sam, p.Sam));

        var changed = await As(p.World, p.Mika, db => p.World.Quests(db).UpdateAsync(quest.Id, AtHomeOf(p, p.Sam, p.Sam) with { Title = "Bring cake", AtHomeOf = null }, TestWorld.Ct));

        Assert.Equal("Bring cake", changed.Title);
        Assert.Equal(Latitude, changed.Latitude);
        Assert.Equal(p.Sam.Id, changed.AtHomeOf?.Id);
        await Assert.ThrowsAsync<RuleException>(() =>
            As(p.World, p.Mika, db => p.World.Quests(db).UpdateAsync(quest.Id, AtHomeOf(p, p.Sam, p.Sam, p.Eva), TestWorld.Ct)));
    }

    [Fact]
    public async Task When_the_home_moves_its_quests_move_along()
    {
        var p = await SetUpAsync();
        await MakeAsync(p, p.Mika, AtHomeOf(p, p.Sam, p.Sam));

        await ShareAsync(p.World, p.Sam, 51.0, 5.9, Exact(p.Mika), Rough(p.Eva));

        var quest = Assert.Single(await QuestsOfAsync(p, p.Mika));
        Assert.Equal(51.0, quest.Latitude);
        Assert.Equal(5.9, quest.Longitude);
    }

    [Fact]
    public async Task When_the_maker_no_longer_sees_the_home_exactly_the_quest_goes()
    {
        var p = await SetUpAsync();
        await MakeAsync(p, p.Mika, AtHomeOf(p, p.Sam, p.Sam));

        await ShareAsync(p.World, p.Sam, Latitude, Longitude, Rough(p.Mika), Rough(p.Eva));

        Assert.Empty(await QuestsOfAsync(p, p.Sam));
    }

    [Fact]
    public async Task When_an_invitee_no_longer_sees_the_home_exactly_the_quest_goes()
    {
        var p = await SetUpAsync();
        await ShareAsync(p.World, p.Sam, Latitude, Longitude, Exact(p.Mika), Exact(p.Eva));
        await MakeAsync(p, p.Mika, AtHomeOf(p, p.Sam, p.Eva));

        await ShareAsync(p.World, p.Sam, Latitude, Longitude, Exact(p.Mika), Rough(p.Eva));

        Assert.Empty(await QuestsOfAsync(p, p.Mika));
    }

    [Fact]
    public async Task Hiding_the_home_or_ending_the_friendship_takes_its_quests_along()
    {
        var p = await SetUpAsync();
        await MakeAsync(p, p.Mika, AtHomeOf(p, p.Sam, p.Sam));
        await As(p.World, p.Sam, async db =>
        {
            await p.World.Homes(db).HideAsync(TestWorld.Ct);
            return true;
        });
        Assert.Empty(await QuestsOfAsync(p, p.Mika));

        await ShareAsync(p.World, p.Sam, Latitude, Longitude, Exact(p.Mika));
        await MakeAsync(p, p.Mika, AtHomeOf(p, p.Sam, p.Sam));
        await As(p.World, p.Sam, async db =>
        {
            await p.World.Friends(db).RemoveAsync(p.Mika.Id, TestWorld.Ct);
            return true;
        });
        Assert.Empty(await QuestsOfAsync(p, p.Mika));
        await using var check = p.World.NewContext();
        Assert.Equal(0, await check.Quests.CountAsync(TestWorld.Ct));
    }

    [Fact]
    public async Task Its_link_lets_in_only_someone_who_sees_the_home_exactly()
    {
        var p = await SetUpAsync();
        var quest = await MakeAsync(p, p.Mika, AtHomeOf(p, p.Sam, p.Sam));

        await Assert.ThrowsAsync<RuleException>(() => As(p.World, p.Eva, db => p.World.Invites(db).JoinAsync(quest.ShareCode!, TestWorld.Ct)));
        var joined = await As(p.World, p.Sam, db => p.World.Invites(db).JoinAsync(quest.ShareCode!, TestWorld.Ct));
        Assert.Equal(quest.Id, joined.Id);
    }
}
