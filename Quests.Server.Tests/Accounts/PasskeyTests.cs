using Microsoft.AspNetCore.DataProtection;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Quests.Server.Data;
using Quests.Server.Data.Entities;
using Quests.Server.Helpers;
using Quests.Server.Helpers.Exceptions;
using Quests.Server.Logic.Passkeys;
using Quests.Server.Tests.Support;

namespace Quests.Server.Tests.Accounts;

/// <summary>
/// The rules around passkeys; the WebAuthn checks themselves are Identity's, so these tests stop before the handler
/// is asked anything.
/// </summary>
public sealed class PasskeyTests
{
    private static readonly IDataProtectionProvider Protection = new EphemeralDataProtectionProvider();

    // The handler is never reached in these tests: every rule here is checked before it.
    private static PasskeyService Passkeys(TestWorld world, ApplicationDbContext db) =>
        new(db, world.CurrentUser, null!, Protection, world.Mail, world.Time);

    private static UserPasskey AKey(Guid userId, byte id) =>
        new(userId, new UserPasskeyInfo([id], [1, 2, 3], DateTimeOffset.UtcNow, 0, ["internal"], true, true, true, [0], [0]), $"Phone {id}");

    private static async Task GiveEmailAsync(TestWorld world, Guid userId)
    {
        await using var db = world.NewContext();
        (await db.Users.SingleAsync(u => u.Id == userId, TestWorld.Ct)).SetEmail("jess@example.com");
        await db.SaveChangesAsync(TestWorld.Ct);
    }

    [Fact]
    public async Task A_guest_adds_an_address_before_a_passkey()
    {
        var world = new TestWorld();
        await world.SignInAsync("Jess");

        await using var db = world.NewContext();
        await Assert.ThrowsAsync<ForbiddenException>(() => Passkeys(world, db).StartAddingAsync(new DefaultHttpContext(), TestWorld.Ct));
    }

    [Fact]
    public async Task Ten_passkeys_is_the_most()
    {
        var world = new TestWorld();
        var jess = await world.SignInAsync("Jess");
        await GiveEmailAsync(world, jess.Id);
        await using (var db = world.NewContext())
        {
            for (byte i = 0; i < UserPasskey.MaxPerUser; i++) db.UserPasskeys.Add(AKey(jess.Id, i));
            await db.SaveChangesAsync(TestWorld.Ct);
        }

        await using var act = world.NewContext();
        await Assert.ThrowsAsync<RuleException>(() => Passkeys(world, act).StartAddingAsync(new DefaultHttpContext(), TestWorld.Ct));
    }

    [Fact]
    public async Task Only_your_own_passkeys_show_and_go()
    {
        var world = new TestWorld();
        var jess = await world.SignInAsync("Jess");
        var sam = await world.SignInAsync("Sam");
        var jessKey = AKey(jess.Id, 1);
        await using (var db = world.NewContext())
        {
            db.UserPasskeys.AddRange(jessKey, AKey(sam.Id, 2));
            await db.SaveChangesAsync(TestWorld.Ct);
        }

        await using (var db = world.NewContext())
        {
            Assert.Equal("Phone 2", Assert.Single(await Passkeys(world, db).GetAsync(TestWorld.Ct)).Name);
            await Assert.ThrowsAsync<EntityNotFoundException>(() => Passkeys(world, db).RemoveAsync(jessKey.Id, TestWorld.Ct));
        }

        world.CurrentUser.UserId = jess.Id;
        await using (var db = world.NewContext()) await Passkeys(world, db).RemoveAsync(jessKey.Id, TestWorld.Ct);
        await using var check = world.NewContext();
        Assert.Equal(sam.Id, (await check.UserPasskeys.SingleAsync(TestWorld.Ct)).UserId);
    }

    [Fact]
    public async Task Deleting_the_account_removes_its_passkeys()
    {
        var world = new TestWorld();
        var jess = await world.SignInAsync("Jess");
        await using (var db = world.NewContext())
        {
            db.UserPasskeys.Add(AKey(jess.Id, 1));
            await db.SaveChangesAsync(TestWorld.Ct);
        }

        await using (var db = world.NewContext()) await world.Me(db).DeleteAsync(TestWorld.Ct);

        await using var check = world.NewContext();
        Assert.Empty(await check.UserPasskeys.ToListAsync(TestWorld.Ct));
    }

    [Fact]
    public void A_sealed_state_comes_back_once_for_five_minutes_and_only_for_its_purpose()
    {
        var protector = Protection.CreateProtector("Passkeys", "SignIn");
        var now = new DateTime(2026, 12, 16, 14, 0, 0, DateTimeKind.Utc);
        var sealedState = CeremonyState.Seal(protector, "challenge", now);

        Assert.Equal("challenge", CeremonyState.Unseal(protector, sealedState, now.AddMinutes(4)));
        Assert.Null(CeremonyState.Unseal(protector, sealedState, now.AddMinutes(6)));
        Assert.Null(CeremonyState.Unseal(Protection.CreateProtector("Passkeys", "Adding"), sealedState, now));
        Assert.Null(CeremonyState.Unseal(protector, "not sealed", now));
    }

    [Fact]
    public void The_website_is_the_relying_party()
    {
        var options = new IdentityPasskeyOptions();
        PasskeySetup.Configure(options, new AppOptions { FrontendUrl = "https://www.questpin.nl" });

        Assert.Equal("www.questpin.nl", options.ServerDomain);
        Assert.Equal("required", options.UserVerificationRequirement);
    }
}
