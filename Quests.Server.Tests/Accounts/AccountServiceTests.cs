using Microsoft.EntityFrameworkCore;
using Quests.Server.Data.Entities;
using Quests.Server.Logic.Accounts;
using Quests.Server.Models.Enums;
using Quests.Server.Models.Requests;
using Quests.Server.Models.Results;
using Quests.Server.Tests.Support;

namespace Quests.Server.Tests.Accounts;

public sealed class AccountServiceTests
{
    [Fact]
    public async Task A_guest_starts_with_a_clean_name_and_a_session_for_a_year()
    {
        var world = new TestWorld();

        SessionResult result;
        await using (var db = world.NewContext())
            result = await world.Accounts(db).StartAsGuestAsync(new StartAsGuestRequest("  Jess   Yin ", AvatarColour.Teal, Language.Nl), TestWorld.Ct);

        await using var check = world.NewContext();
        var user = await check.Users.SingleAsync(TestWorld.Ct);
        Assert.Equal("Jess Yin", user.Name);
        Assert.Equal(AvatarColour.Teal, user.Colour);
        Assert.Equal(Language.Nl, user.Language);
        Assert.Equal(user.Id, result.Me.Id);

        var session = await check.Sessions.SingleAsync(TestWorld.Ct);
        Assert.Equal(user.Id, session.UserId);
        Assert.Equal(world.Time.Now.UtcDateTime + SessionKeys.Lifetime, session.ExpiresOn);
    }

    [Fact]
    public async Task Only_a_hash_of_the_key_is_stored()
    {
        var world = new TestWorld();

        string key;
        await using (var db = world.NewContext())
            key = (await world.Accounts(db).StartAsGuestAsync(new StartAsGuestRequest("Jess", AvatarColour.Pink, Language.En), TestWorld.Ct)).Key;

        await using var check = world.NewContext();
        var session = await check.Sessions.SingleAsync(TestWorld.Ct);
        Assert.NotEqual(key, session.KeyHash);
        Assert.Equal(SessionKeys.Hash(key), session.KeyHash);
        Assert.True(key.Length >= 40);
    }

    [Fact]
    public async Task Signing_out_ends_this_device_only()
    {
        var world = new TestWorld();
        var user = await world.SignInAsync();
        var thisDevice = new Session(user.Id, SessionKeys.Hash("this"), DateTime.UtcNow.AddDays(10));
        var otherDevice = new Session(user.Id, SessionKeys.Hash("other"), DateTime.UtcNow.AddDays(10));
        await using (var seed = world.NewContext())
        {
            seed.Sessions.AddRange(thisDevice, otherDevice);
            await seed.SaveChangesAsync(TestWorld.Ct);
        }
        world.CurrentUser.SessionId = thisDevice.Id;

        await using (var db = world.NewContext())
            await world.Accounts(db).SignOutAsync(TestWorld.Ct);

        await using var check = world.NewContext();
        Assert.Equal([otherDevice.Id], await check.Sessions.Select(s => s.Id).ToListAsync(TestWorld.Ct));
        Assert.True(await check.Users.AnyAsync(TestWorld.Ct));
    }
}
