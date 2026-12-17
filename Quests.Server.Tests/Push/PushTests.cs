using Microsoft.EntityFrameworkCore;
using Quests.Server.Data.Entities;
using Quests.Server.Models.Enums;
using Quests.Server.Tests.Support;

namespace Quests.Server.Tests.Push;

public sealed class PushTests
{
    /// <summary>Jess and Sam in one crew, Sam's phone signed in with a push token; Jess is signed in at the end.</summary>
    private static async Task<(User Jess, User Sam)> CrewAsync(TestWorld world, Language samLanguage = Language.En)
    {
        var jess = await world.SignInAsync("Jess");
        string code;
        await using (var db = world.NewContext())
            code = (await world.Quests(db).CreateAsync(TestWorld.AQuest("First"), TestWorld.Ct)).ShareCode!;

        var sam = await world.SignInAsync("Sam");
        await using (var db = world.NewContext())
        {
            await world.Invites(db).JoinAsync(code, TestWorld.Ct);
            (await db.Users.SingleAsync(u => u.Id == sam.Id, TestWorld.Ct)).SetLanguage(samLanguage);
            await db.SaveChangesAsync(TestWorld.Ct);
        }
        await world.PhoneAsync(sam.Id, "sam-phone");

        world.CurrentUser.UserId = jess.Id;
        world.Pushes.Pending();
        return (jess, sam);
    }

    [Fact]
    public async Task Tells_whoever_a_new_quest_is_for_on_their_phone_in_their_own_language()
    {
        var world = new TestWorld();
        var (_, sam) = await CrewAsync(world, Language.Nl);

        Guid questId;
        await using (var db = world.NewContext())
            questId = (await world.Quests(db).CreateAsync(TestWorld.AQuest("Tulpen") with { InviteeIds = [sam.Id] }, TestWorld.Ct)).Id;

        var push = Assert.Single(world.Pushes.Pending());
        Assert.Equal(["sam-phone"], push.Tokens);
        Assert.Equal("Jess heeft een quest voor je", push.Title);
        Assert.Equal("Tulpen (+50 punten)", push.Body);
        Assert.Equal(questId.ToString(), push.Data["questId"]);
    }

    [Fact]
    public async Task Needs_no_address_and_tells_only_people_a_change_adds()
    {
        var world = new TestWorld();
        var (_, sam) = await CrewAsync(world);

        Guid questId;
        await using (var db = world.NewContext())
            questId = (await world.Quests(db).CreateAsync(TestWorld.AQuest(), TestWorld.Ct)).Id;
        Assert.Empty(world.Pushes.Pending());

        await using (var db = world.NewContext())
            await world.Quests(db).UpdateAsync(questId, TestWorld.AQuest() with { InviteeIds = [sam.Id] }, TestWorld.Ct);
        Assert.Single(world.Pushes.Pending());

        await using (var db = world.NewContext())
            await world.Quests(db).UpdateAsync(questId, TestWorld.AQuest("Roses") with { InviteeIds = [sam.Id] }, TestWorld.Ct);
        Assert.Empty(world.Pushes.Pending());
    }

    [Theory]
    [InlineData(false)]
    [InlineData(true)]
    public async Task Tells_the_maker_when_someone_completes_their_quest(bool everyoneCompletes)
    {
        var world = new TestWorld();
        var (jess, sam) = await CrewAsync(world);
        await world.PhoneAsync(jess.Id, "jess-phone");

        Guid questId;
        await using (var db = world.NewContext())
            questId = (await world.Quests(db).CreateAsync(TestWorld.AQuest() with { InviteeIds = [sam.Id], EveryoneCompletes = everyoneCompletes }, TestWorld.Ct)).Id;
        world.Pushes.Pending();

        world.CurrentUser.UserId = sam.Id;
        await using (var db = world.NewContext())
            await world.Quests(db).CompleteAsync(questId, TestWorld.Ct);

        var push = Assert.Single(world.Pushes.Pending());
        Assert.Equal(["jess-phone"], push.Tokens);
        Assert.Equal("Sam did your quest", push.Title);
        Assert.Equal("Bring her flowers", push.Body);
        Assert.Equal(questId.ToString(), push.Data["questId"]);
    }

    [Fact]
    public async Task Tells_nobody_without_a_phone()
    {
        var world = new TestWorld();
        var (_, sam) = await CrewAsync(world);
        await using (var db = world.NewContext())
        {
            db.Sessions.RemoveRange(db.Sessions);
            await db.SaveChangesAsync(TestWorld.Ct);
        }

        await using (var db = world.NewContext())
            await world.Quests(db).CreateAsync(TestWorld.AQuest() with { InviteeIds = [sam.Id] }, TestWorld.Ct);

        Assert.Empty(world.Pushes.Pending());
    }

    [Fact]
    public async Task A_token_belongs_to_the_session_that_registered_it_last()
    {
        var world = new TestWorld();
        var jess = await world.SignInAsync("Jess");
        var before = await world.PhoneAsync(jess.Id, "shared-phone");
        var after = await world.PhoneAsync(jess.Id, token: null);

        world.CurrentUser.SessionId = after;
        await using (var db = world.NewContext())
            await world.PushDevices(db).RegisterAsync("shared-phone", TestWorld.Ct);

        await using var check = world.NewContext();
        Assert.Null((await check.Sessions.SingleAsync(s => s.Id == before, TestWorld.Ct)).PushToken);
        Assert.Equal("shared-phone", (await check.Sessions.SingleAsync(s => s.Id == after, TestWorld.Ct)).PushToken);
    }

    [Fact]
    public async Task Forgets_tokens_the_push_service_reports_as_gone()
    {
        var world = new TestWorld();
        var jess = await world.SignInAsync("Jess");
        await world.PhoneAsync(jess.Id, "old-phone");
        await world.PhoneAsync(jess.Id, "new-phone");

        await using (var db = world.NewContext())
            await world.PushDevices(db).ForgetAsync(["old-phone"], TestWorld.Ct);

        await using var check = world.NewContext();
        Assert.Equal(["new-phone"], await check.Sessions.Where(s => s.PushToken != null).Select(s => s.PushToken).ToListAsync(TestWorld.Ct));
    }
}
