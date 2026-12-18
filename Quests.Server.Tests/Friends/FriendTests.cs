using Microsoft.EntityFrameworkCore;
using Quests.Server.Data.Entities;
using Quests.Server.Helpers.Exceptions;
using Quests.Server.Logic.Friends;
using Quests.Server.Models.Requests;
using Quests.Server.Models.Results;
using Quests.Server.Tests.Support;

namespace Quests.Server.Tests.Friends;

public sealed class FriendTests
{
    private static async Task<FriendsResult> ListOfAsync(TestWorld world, User who)
    {
        world.CurrentUser.UserId = who.Id;
        await using var db = world.NewContext();
        return await world.Friends(db).ListAsync(TestWorld.Ct);
    }

    private static async Task As(TestWorld world, User who, Func<FriendService, Task> act)
    {
        world.CurrentUser.UserId = who.Id;
        await using var db = world.NewContext();
        await act(world.Friends(db));
    }

    private static async Task<T> As<T>(TestWorld world, User who, Func<FriendService, Task<T>> act)
    {
        world.CurrentUser.UserId = who.Id;
        await using var db = world.NewContext();
        return await act(world.Friends(db));
    }

    /// <summary>Puts everyone in one crew made by the first, so they may ask each other.</summary>
    private static async Task<CrewResult> SameCrewAsync(TestWorld world, params User[] people)
    {
        world.CurrentUser.UserId = people[0].Id;
        CrewResult crew;
        await using (var db = world.NewContext()) crew = await world.Crew(db).CreateAsync(new CrewRequest("Football"), TestWorld.Ct);
        foreach (var person in people.Skip(1))
        {
            world.CurrentUser.UserId = person.Id;
            await using var db = world.NewContext();
            await world.Crew(db).JoinAsync(crew.JoinCode, TestWorld.Ct);
        }
        return crew;
    }

    private static async Task MakeFriendsAsync(TestWorld world, User one, User other)
    {
        var link = await As(world, one, friends => friends.CreateLinkAsync(TestWorld.Ct));
        await As(world, other, friends => friends.AcceptLinkAsync(link.Code, TestWorld.Ct));
    }

    [Fact]
    public async Task A_friend_link_shows_who_sent_it_and_makes_both_friends_once()
    {
        var world = new TestWorld();
        var jess = await world.SignInAsync("Jess");
        var sam = await world.SignInAsync("Sam");
        var tom = await world.SignInAsync("Tom");

        var link = await As(world, jess, friends => friends.CreateLinkAsync(TestWorld.Ct));
        Assert.Equal(world.Time.Now.UtcDateTime.AddDays(7), link.ExpiresOn);

        world.CurrentUser.UserId = null;
        await using (var db = world.NewContext())
            Assert.Equal("Jess", (await world.Friends(db).PreviewLinkAsync(link.Code, TestWorld.Ct)).From.Name);

        var friend = await As(world, sam, friends => friends.AcceptLinkAsync(link.Code, TestWorld.Ct));
        Assert.Equal("Jess", friend.Name);
        Assert.Equal("Sam", Assert.Single((await ListOfAsync(world, jess)).Friends).Name);
        Assert.Equal("Jess", Assert.Single((await ListOfAsync(world, sam)).Friends).Name);

        // One use only, so a link sent on to someone else lets no stranger in.
        await Assert.ThrowsAsync<EntityNotFoundException>(() => As(world, tom, friends => friends.AcceptLinkAsync(link.Code, TestWorld.Ct)));
        Assert.Empty((await ListOfAsync(world, tom)).Friends);
    }

    [Fact]
    public async Task A_friend_link_works_for_a_week_and_not_for_its_maker()
    {
        var world = new TestWorld();
        var jess = await world.SignInAsync("Jess");
        var sam = await world.SignInAsync("Sam");

        var link = await As(world, jess, friends => friends.CreateLinkAsync(TestWorld.Ct));
        await Assert.ThrowsAsync<RuleException>(() => As(world, jess, friends => friends.AcceptLinkAsync(link.Code, TestWorld.Ct)));

        world.Time.Now = world.Time.Now.AddDays(7).AddMinutes(1);
        await Assert.ThrowsAsync<EntityNotFoundException>(() => As(world, sam, friends => friends.AcceptLinkAsync(link.Code, TestWorld.Ct)));
    }

    [Fact]
    public async Task Someone_from_a_crew_can_be_asked_and_says_yes()
    {
        var world = new TestWorld();
        var jess = await world.SignInAsync("Jess");
        var sam = await world.SignInAsync("Sam");
        await SameCrewAsync(world, jess, sam);
        await world.PhoneAsync(sam.Id, "sams-phone");

        await As(world, jess, friends => friends.AskAsync(new FriendAskRequest(sam.Id), TestWorld.Ct));

        Assert.Equal([sam.Id], (await ListOfAsync(world, jess)).Asked);
        var request = Assert.Single((await ListOfAsync(world, sam)).Requests);
        Assert.Equal(("Jess", "Football"), (request.From.Name, request.CrewName));
        var push = Assert.Single(world.Pushes.Pending());
        Assert.Equal(["sams-phone"], push.Tokens);
        Assert.Equal("Jess wants to be friends", push.Title);

        await As(world, sam, friends => friends.AcceptAsync(request.Id, TestWorld.Ct));

        Assert.Equal("Sam", Assert.Single((await ListOfAsync(world, jess)).Friends).Name);
        var sams = await ListOfAsync(world, sam);
        Assert.Equal("Jess", Assert.Single(sams.Friends).Name);
        Assert.Empty(sams.Requests);
        Assert.Empty((await ListOfAsync(world, jess)).Asked);
    }

    [Fact]
    public async Task Only_someone_who_shares_a_crew_can_be_asked()
    {
        var world = new TestWorld();
        var jess = await world.SignInAsync("Jess");
        var stranger = await world.SignInAsync("Stranger");

        await Assert.ThrowsAsync<EntityNotFoundException>(() => As(world, jess, friends => friends.AskAsync(new FriendAskRequest(stranger.Id), TestWorld.Ct)));
        await Assert.ThrowsAsync<EntityNotFoundException>(() => As(world, jess, friends => friends.AskAsync(new FriendAskRequest(jess.Id), TestWorld.Ct)));
    }

    [Fact]
    public async Task Asking_someone_who_already_asked_you_makes_you_friends()
    {
        var world = new TestWorld();
        var jess = await world.SignInAsync("Jess");
        var sam = await world.SignInAsync("Sam");
        await SameCrewAsync(world, jess, sam);

        await As(world, jess, friends => friends.AskAsync(new FriendAskRequest(sam.Id), TestWorld.Ct));
        await As(world, sam, friends => friends.AskAsync(new FriendAskRequest(jess.Id), TestWorld.Ct));

        Assert.Single((await ListOfAsync(world, jess)).Friends);
        Assert.Empty((await ListOfAsync(world, sam)).Requests);
    }

    [Fact]
    public async Task A_no_holds_for_thirty_days_without_telling_the_one_who_asked()
    {
        var world = new TestWorld();
        var jess = await world.SignInAsync("Jess");
        var sam = await world.SignInAsync("Sam");
        await SameCrewAsync(world, jess, sam);

        await As(world, jess, friends => friends.AskAsync(new FriendAskRequest(sam.Id), TestWorld.Ct));
        var request = Assert.Single((await ListOfAsync(world, sam)).Requests);
        await As(world, sam, friends => friends.DeclineAsync(request.Id, TestWorld.Ct));
        Assert.Empty((await ListOfAsync(world, sam)).Requests);

        // Asking again looks the same to Jess, but Sam hears nothing.
        world.Time.Now = world.Time.Now.AddDays(29);
        await As(world, jess, friends => friends.AskAsync(new FriendAskRequest(sam.Id), TestWorld.Ct));
        Assert.Empty((await ListOfAsync(world, sam)).Requests);
        Assert.Equal([sam.Id], (await ListOfAsync(world, jess)).Asked);

        world.Time.Now = world.Time.Now.AddDays(2);
        await As(world, jess, friends => friends.AskAsync(new FriendAskRequest(sam.Id), TestWorld.Ct));
        Assert.Single((await ListOfAsync(world, sam)).Requests);
    }

    [Fact]
    public async Task Removing_a_friend_ends_it_for_both()
    {
        var world = new TestWorld();
        var jess = await world.SignInAsync("Jess");
        var sam = await world.SignInAsync("Sam");
        await MakeFriendsAsync(world, jess, sam);

        await As(world, sam, friends => friends.RemoveAsync(jess.Id, TestWorld.Ct));

        Assert.Empty((await ListOfAsync(world, jess)).Friends);
        Assert.Empty((await ListOfAsync(world, sam)).Friends);
        await Assert.ThrowsAsync<EntityNotFoundException>(() => As(world, sam, friends => friends.RemoveAsync(jess.Id, TestWorld.Ct)));
    }

    [Fact]
    public async Task Blocking_ends_the_friendship_and_stops_every_way_back_until_undone()
    {
        var world = new TestWorld();
        var jess = await world.SignInAsync("Jess");
        var sam = await world.SignInAsync("Sam");
        await SameCrewAsync(world, jess, sam);
        await MakeFriendsAsync(world, jess, sam);

        await As(world, sam, friends => friends.BlockAsync(jess.Id, TestWorld.Ct));

        Assert.Empty((await ListOfAsync(world, jess)).Friends);
        var sams = await ListOfAsync(world, sam);
        Assert.Empty(sams.Friends);
        Assert.Equal("Jess", Assert.Single(sams.Blocked).Name);

        // Jess is not told: asking looks sent, a link from Sam looks gone, and Sam sees nothing.
        await As(world, jess, friends => friends.AskAsync(new FriendAskRequest(sam.Id), TestWorld.Ct));
        Assert.Empty((await ListOfAsync(world, sam)).Requests);
        var link = await As(world, sam, friends => friends.CreateLinkAsync(TestWorld.Ct));
        await Assert.ThrowsAsync<EntityNotFoundException>(() => As(world, jess, friends => friends.AcceptLinkAsync(link.Code, TestWorld.Ct)));
        var jessLink = await As(world, jess, friends => friends.CreateLinkAsync(TestWorld.Ct));
        await Assert.ThrowsAsync<EntityNotFoundException>(() => As(world, sam, friends => friends.AcceptLinkAsync(jessLink.Code, TestWorld.Ct)));

        await As(world, sam, friends => friends.UnblockAsync(jess.Id, TestWorld.Ct));
        await As(world, jess, friends => friends.AcceptLinkAsync(link.Code, TestWorld.Ct));
        Assert.Single((await ListOfAsync(world, sam)).Friends);
    }

    [Fact]
    public async Task Nobody_can_block_someone_they_never_met_in_the_app()
    {
        var world = new TestWorld();
        var jess = await world.SignInAsync("Jess");
        var stranger = await world.SignInAsync("Stranger");

        await Assert.ThrowsAsync<EntityNotFoundException>(() => As(world, jess, friends => friends.BlockAsync(stranger.Id, TestWorld.Ct)));
    }

    [Fact]
    public async Task Asking_is_capped_per_day()
    {
        var world = new TestWorld();
        var jess = await world.SignInAsync("Jess");
        var others = new List<User>();
        for (var i = 0; i <= FriendRules.MaxAsksPerDay; i++) others.Add(await world.SignInAsync($"Person {i}"));
        await SameCrewAsync(world, [jess, .. others]);

        foreach (var other in others.Take(FriendRules.MaxAsksPerDay))
            await As(world, jess, friends => friends.AskAsync(new FriendAskRequest(other.Id), TestWorld.Ct));
        await Assert.ThrowsAsync<RuleException>(() => As(world, jess, friends => friends.AskAsync(new FriendAskRequest(others[^1].Id), TestWorld.Ct)));

        world.Time.Now = world.Time.Now.AddDays(1).AddMinutes(1);
        await As(world, jess, friends => friends.AskAsync(new FriendAskRequest(others[^1].Id), TestWorld.Ct));
    }

    [Fact]
    public async Task Friends_are_capped_on_both_sides()
    {
        var world = new TestWorld();
        var jess = await world.SignInAsync("Jess");
        var sam = await world.SignInAsync("Sam");
        await using (var db = world.NewContext())
        {
            for (var i = 0; i < FriendRules.MaxFriends; i++)
            {
                var other = new User($"Friend {i}", Models.Enums.AvatarColour.Blue, Models.Enums.Language.En);
                db.Users.Add(other);
                db.Friendships.AddRange(new Friendship(sam.Id, other.Id), new Friendship(other.Id, sam.Id));
            }
            await db.SaveChangesAsync(TestWorld.Ct);
        }

        var link = await As(world, jess, friends => friends.CreateLinkAsync(TestWorld.Ct));
        await Assert.ThrowsAsync<RuleException>(() => As(world, sam, friends => friends.AcceptLinkAsync(link.Code, TestWorld.Ct)));
    }

    [Fact]
    public async Task A_quest_for_a_friend_goes_in_the_smallest_shared_crew_or_a_new_one_for_two()
    {
        var world = new TestWorld();
        var jess = await world.SignInAsync("Jess");
        var sam = await world.SignInAsync("Sam");
        var tom = await world.SignInAsync("Tom");
        await MakeFriendsAsync(world, jess, sam);

        var made = await As(world, jess, friends => friends.CrewForAsync(sam.Id, TestWorld.Ct));
        Assert.Equal("Jess & Sam", made.Name);
        Assert.Equal(new HashSet<Guid> { jess.Id, sam.Id }, made.Members.Select(m => m.Id).ToHashSet());
        Assert.Equal(made.Id, (await As(world, sam, friends => friends.CrewForAsync(jess.Id, TestWorld.Ct))).Id);

        await SameCrewAsync(world, jess, sam, tom);
        Assert.Equal(made.Id, (await As(world, jess, friends => friends.CrewForAsync(sam.Id, TestWorld.Ct))).Id);

        await Assert.ThrowsAsync<EntityNotFoundException>(() => As(world, jess, friends => friends.CrewForAsync(tom.Id, TestWorld.Ct)));
    }

    [Fact]
    public async Task A_crew_for_two_with_long_names_fits_the_longest_name_a_crew_may_have()
    {
        var world = new TestWorld();
        var alexandra = await world.SignInAsync("Alexandra-Charlotte");
        var max = await world.SignInAsync("Maximiliaan Bernhard");
        await MakeFriendsAsync(world, alexandra, max);

        var made = await As(world, alexandra, friends => friends.CrewForAsync(max.Id, TestWorld.Ct));

        // The same example as duoCrew.test.ts, so the API and the web app name a crew for two alike.
        Assert.Equal("Alexandra-Charlotte & Maximili", made.Name);
    }

    [Fact]
    public async Task Deleting_an_account_takes_its_friends_requests_links_and_blocks_along()
    {
        var world = new TestWorld();
        var jess = await world.SignInAsync("Jess");
        var sam = await world.SignInAsync("Sam");
        var tom = await world.SignInAsync("Tom");
        await SameCrewAsync(world, jess, sam, tom);
        await MakeFriendsAsync(world, jess, sam);
        await As(world, jess, friends => friends.AskAsync(new FriendAskRequest(tom.Id), TestWorld.Ct));
        await As(world, jess, friends => friends.CreateLinkAsync(TestWorld.Ct));
        await As(world, tom, friends => friends.BlockAsync(jess.Id, TestWorld.Ct));

        world.CurrentUser.UserId = jess.Id;
        await using (var db = world.NewContext()) await world.Me(db).DeleteAsync(TestWorld.Ct);

        Assert.Empty((await ListOfAsync(world, sam)).Friends);
        Assert.Empty((await ListOfAsync(world, tom)).Blocked);
        await using var check = world.NewContext();
        Assert.Equal(0, await check.Friendships.CountAsync(TestWorld.Ct));
        Assert.Equal(0, await check.FriendRequests.CountAsync(TestWorld.Ct));
        Assert.Equal(0, await check.FriendLinks.CountAsync(TestWorld.Ct));
        Assert.Equal(0, await check.UserBlocks.CountAsync(TestWorld.Ct));
    }
}
