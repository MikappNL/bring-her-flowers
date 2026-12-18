using System.Text.RegularExpressions;
using Microsoft.EntityFrameworkCore;
using OtpNet;
using Quests.Server.Data.Entities;
using Quests.Server.Helpers.Exceptions;
using Quests.Server.Logic.Authenticator;
using Quests.Server.Tests.Support;

namespace Quests.Server.Tests.Accounts;

/// <summary>Changing the address, and signing in with an authenticator app next to the mailed code.</summary>
public sealed partial class SignInTests
{
    /// <summary>The code in the newest mail waiting to go out; it takes every waiting mail along.</summary>
    private static string LastCode(TestWorld world) => CodePattern().Match(world.Mail.Pending()[^1].Text).Value;

    private static async Task KeepAccountAsync(TestWorld world, string email = "jess@example.com")
    {
        await using (var db = world.NewContext()) await world.EmailCodes(db).SendAddressCodeAsync(email, TestWorld.Ct);
        await using (var db = world.NewContext()) await world.EmailCodes(db).ConfirmAddressAsync(email, LastCode(world), TestWorld.Ct);
    }

    private static string AppCode(string secret, DateTimeOffset at) => new Totp(Base32Encoding.ToBytes(secret)).ComputeTotp(at.UtcDateTime);

    /// <summary>Sets up the app for the signed-in user and gives its secret; the clock moves past the code it used.</summary>
    private static async Task<string> SetUpAppAsync(TestWorld world)
    {
        string secret;
        await using (var db = world.NewContext()) secret = (await world.Authenticator(db).StartAsync(TestWorld.Ct)).Secret;
        await using (var db = world.NewContext()) await world.Authenticator(db).ConfirmAsync(AppCode(secret, world.Time.Now), TestWorld.Ct);
        world.Time.Now += TimeSpan.FromSeconds(90);
        return secret;
    }

    [Fact]
    public async Task Changing_the_address_needs_a_code_from_the_new_one_and_tells_the_old_one()
    {
        var world = new TestWorld();
        var jess = await world.SignInAsync("Jess");
        await KeepAccountAsync(world);

        await using (var db = world.NewContext()) await world.EmailCodes(db).SendAddressCodeAsync("jess@new.example", TestWorld.Ct);
        var mail = Assert.Single(world.Mail.Pending());
        Assert.Equal("jess@new.example", mail.To);
        await using (var db = world.NewContext())
            await world.EmailCodes(db).ConfirmAddressAsync("jess@new.example", CodePattern().Match(mail.Text).Value, TestWorld.Ct);

        var notice = Assert.Single(world.Mail.Pending());
        Assert.Equal("jess@example.com", notice.To);
        Assert.Contains("jess@new.example", notice.Text);
        await using var check = world.NewContext();
        Assert.Equal("jess@new.example", (await check.Users.SingleAsync(u => u.Id == jess.Id, TestWorld.Ct)).Email);
    }

    [Fact]
    public async Task Adding_the_first_address_sends_no_notice()
    {
        var world = new TestWorld();
        await world.SignInAsync("Jess");
        await KeepAccountAsync(world);

        Assert.Empty(world.Mail.Pending());
    }

    [Fact]
    public async Task The_same_address_again_is_refused_without_a_mail()
    {
        var world = new TestWorld();
        await world.SignInAsync("Jess");
        await KeepAccountAsync(world);

        await using var db = world.NewContext();
        await Assert.ThrowsAsync<RuleException>(() => world.EmailCodes(db).SendAddressCodeAsync("Jess@Example.com", TestWorld.Ct));
        Assert.Empty(world.Mail.Pending());
    }

    [Fact]
    public async Task A_guest_adds_an_address_before_setting_up_an_app()
    {
        var world = new TestWorld();
        await world.SignInAsync("Jess");

        await using var db = world.NewContext();
        await Assert.ThrowsAsync<ForbiddenException>(() => world.Authenticator(db).StartAsync(TestWorld.Ct));
    }

    [Fact]
    public async Task The_app_goes_on_only_with_a_right_code_and_the_address_hears_about_it()
    {
        var world = new TestWorld();
        var jess = await world.SignInAsync("Jess");
        await KeepAccountAsync(world);

        string secret;
        await using (var db = world.NewContext())
        {
            var setup = await world.Authenticator(db).StartAsync(TestWorld.Ct);
            secret = setup.Secret;
            Assert.StartsWith("otpauth://totp/Questpin:jess%40example.com?secret=", setup.SetupUri);
        }

        var wrong = AppCode(secret, world.Time.Now.AddMinutes(10));
        await using (var db = world.NewContext())
            await Assert.ThrowsAsync<RuleException>(() => world.Authenticator(db).ConfirmAsync(wrong, TestWorld.Ct));

        await using (var db = world.NewContext())
            Assert.True((await world.Authenticator(db).ConfirmAsync(AppCode(secret, world.Time.Now), TestWorld.Ct)).HasAuthenticator);

        Assert.Equal("jess@example.com", Assert.Single(world.Mail.Pending()).To);
        await using var check = world.NewContext();
        var stored = await check.Users.SingleAsync(u => u.Id == jess.Id, TestWorld.Ct);
        Assert.NotEqual(secret, stored.AuthenticatorSecret); // kept encrypted
    }

    [Fact]
    public async Task Signing_in_takes_a_code_from_the_app_without_a_mail_and_only_once()
    {
        var world = new TestWorld();
        var jess = await world.SignInAsync("Jess");
        await KeepAccountAsync(world);
        var secret = await SetUpAppAsync(world);
        world.CurrentUser.UserId = null;
        world.Mail.Pending();

        var code = AppCode(secret, world.Time.Now);
        await using (var db = world.NewContext())
            Assert.Equal(jess.Id, (await world.EmailCodes(db).SignInAsync("jess@example.com", code, TestWorld.Ct)).Me.Id);
        Assert.Empty(world.Mail.Pending());

        await using var again = world.NewContext();
        await Assert.ThrowsAsync<RuleException>(() => world.EmailCodes(again).SignInAsync("jess@example.com", code, TestWorld.Ct));
    }

    [Fact]
    public async Task A_mailed_code_still_works_with_the_app_on()
    {
        var world = new TestWorld();
        var jess = await world.SignInAsync("Jess");
        await KeepAccountAsync(world);
        await SetUpAppAsync(world);
        world.CurrentUser.UserId = null;

        await using (var db = world.NewContext()) await world.EmailCodes(db).SendSignInCodeAsync("jess@example.com", TestWorld.Ct);
        await using var signIn = world.NewContext();
        Assert.Equal(jess.Id, (await world.EmailCodes(signIn).SignInAsync("jess@example.com", LastCode(world), TestWorld.Ct)).Me.Id);
    }

    [Fact]
    public async Task Too_many_wrong_codes_close_the_app_for_the_day_but_not_the_mail()
    {
        var world = new TestWorld();
        await world.SignInAsync("Jess");
        await KeepAccountAsync(world);
        var secret = await SetUpAppAsync(world);
        world.CurrentUser.UserId = null;
        var right = AppCode(secret, world.Time.Now);
        var wrong = right == "000000" ? "111111" : "000000";

        for (var i = 0; i < User.MaxFailedCodes; i++)
        {
            await using var db = world.NewContext();
            await Assert.ThrowsAsync<RuleException>(() => world.EmailCodes(db).SignInAsync("jess@example.com", wrong, TestWorld.Ct));
        }

        await using (var db = world.NewContext())
            await Assert.ThrowsAsync<RuleException>(() => world.EmailCodes(db).SignInAsync("jess@example.com", right, TestWorld.Ct));

        await using (var db = world.NewContext()) await world.EmailCodes(db).SendSignInCodeAsync("jess@example.com", TestWorld.Ct);
        await using var mail = world.NewContext();
        await world.EmailCodes(mail).SignInAsync("jess@example.com", LastCode(world), TestWorld.Ct);
    }

    [Fact]
    public async Task An_unknown_address_gets_the_same_answer_as_a_wrong_code()
    {
        var world = new TestWorld();

        await using var db = world.NewContext();
        var error = await Assert.ThrowsAsync<RuleException>(() => world.EmailCodes(db).SignInAsync("nobody@example.com", "123456", TestWorld.Ct));
        Assert.Equal(Server.Helpers.Localization.Messages.WrongSignInCode.En, error.Message);
    }

    [Fact]
    public async Task Switching_the_app_off_stops_its_codes()
    {
        var world = new TestWorld();
        await world.SignInAsync("Jess");
        await KeepAccountAsync(world);
        var secret = await SetUpAppAsync(world);

        await using (var db = world.NewContext()) Assert.False((await world.Authenticator(db).DisableAsync(TestWorld.Ct)).HasAuthenticator);
        world.CurrentUser.UserId = null;

        await using var signIn = world.NewContext();
        await Assert.ThrowsAsync<RuleException>(() => world.EmailCodes(signIn).SignInAsync("jess@example.com", AppCode(secret, world.Time.Now), TestWorld.Ct));
    }

    [Fact]
    public void A_code_from_one_step_either_side_counts_once()
    {
        var secret = AuthenticatorCodes.NewSecret();
        var now = new DateTime(2026, 12, 16, 14, 0, 15, DateTimeKind.Utc);
        var earlier = AppCode(secret, now.AddSeconds(-30));

        var step = AuthenticatorCodes.Verify(secret, earlier, now, lastUsedStep: null);
        Assert.NotNull(step);
        Assert.Null(AuthenticatorCodes.Verify(secret, earlier, now, step));
        Assert.Null(AuthenticatorCodes.Verify(secret, AppCode(secret, now.AddMinutes(5)), now, null));
    }

    [GeneratedRegex(@"\b\d{6}\b")]
    private static partial Regex CodePattern();
}
