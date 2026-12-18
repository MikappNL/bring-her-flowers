using System.Text.RegularExpressions;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging.Abstractions;
using Quests.Server.Helpers.Exceptions;
using Quests.Server.Helpers.Localization;
using Quests.Server.Logic.Accounts;
using Quests.Server.Logic.Email;
using Quests.Server.Models.Enums;
using Quests.Server.Tests.Support;

namespace Quests.Server.Tests.Accounts;

public sealed partial class EmailCodeTests
{
    /// <summary>The code in the newest mail waiting to go out; it takes every waiting mail along.</summary>
    private static string LastCode(TestWorld world) => CodePattern().Match(world.Mail.Pending()[^1].Text).Value;

    private static async Task KeepAccountAsync(TestWorld world, string email = "jess@example.com")
    {
        await using (var db = world.NewContext()) await world.EmailCodes(db).SendAddressCodeAsync(email, TestWorld.Ct);
        await using (var db = world.NewContext()) await world.EmailCodes(db).ConfirmAddressAsync(email, LastCode(world), TestWorld.Ct);
    }

    [Fact]
    public async Task A_guest_keeps_the_account_with_a_code_sent_to_the_address()
    {
        var world = new TestWorld();
        var jess = await world.SignInAsync("Jess");

        await using (var db = world.NewContext()) await world.EmailCodes(db).SendAddressCodeAsync("  Jess@Example.com ", TestWorld.Ct);
        var mail = Assert.Single(world.Mail.Pending());
        Assert.Equal("jess@example.com", mail.To);
        Assert.Matches(CodePattern(), mail.Text);

        await using (var db = world.NewContext())
        {
            var me = await world.EmailCodes(db).ConfirmAddressAsync("jess@example.com", CodePattern().Match(mail.Text).Value, TestWorld.Ct);
            Assert.Equal("jess@example.com", me.Email);
        }

        await using var check = world.NewContext();
        Assert.Equal("jess@example.com", (await check.Users.SingleAsync(u => u.Id == jess.Id, TestWorld.Ct)).Email);
        Assert.Empty(await check.LoginCodes.ToListAsync(TestWorld.Ct)); // a used code is gone
    }

    [Fact]
    public async Task Codes_go_out_after_the_request()
    {
        var world = new TestWorld();
        await world.SignInAsync("Jess");
        await KeepAccountAsync(world);
        world.CurrentUser.UserId = null;

        await using (var db = world.NewContext()) await world.EmailCodes(db).SendSignInCodeAsync("jess@example.com", TestWorld.Ct);

        Assert.Empty(world.Email.Sent);
        var mail = Assert.Single(world.Mail.Pending());
        Assert.Equal("jess@example.com", mail.To);
        Assert.Matches(CodePattern(), mail.Text);
    }

    [Fact]
    public async Task An_address_in_use_answers_like_a_free_one_and_its_owner_gets_a_note_instead_of_a_code()
    {
        var world = new TestWorld();
        var jess = await world.SignInAsync("Jess");
        await KeepAccountAsync(world);
        await using (var db = world.NewContext())
        {
            (await db.Users.SingleAsync(u => u.Id == jess.Id, TestWorld.Ct)).SetLanguage(Language.Nl);
            await db.SaveChangesAsync(TestWorld.Ct);
        }

        var sam = await world.SignInAsync("Sam");
        await using (var db = world.NewContext()) await world.EmailCodes(db).SendAddressCodeAsync("JESS@example.com", TestWorld.Ct);

        var note = Assert.Single(world.Mail.Pending());
        Assert.Equal("jess@example.com", note.To);
        Assert.Equal(Messages.AddressInUseSubject.Nl, note.Subject);
        Assert.DoesNotMatch(CodePattern(), note.Text);

        // No code went out, so whatever Sam types is just a wrong code, and both accounts stay as they were.
        await using (var db = world.NewContext())
        {
            var error = await Assert.ThrowsAsync<RuleException>(() => world.EmailCodes(db).ConfirmAddressAsync("jess@example.com", "123456", TestWorld.Ct));
            Assert.Equal(Messages.WrongCode.En, error.Message);
        }
        await using var check = world.NewContext();
        Assert.Equal("jess@example.com", (await check.Users.SingleAsync(u => u.Id == jess.Id, TestWorld.Ct)).Email);
        Assert.Null((await check.Users.SingleAsync(u => u.Id == sam.Id, TestWorld.Ct)).Email);
    }

    [Fact]
    public async Task A_mail_that_fails_does_not_change_the_answer_or_stop_the_mails_after_it()
    {
        var world = new TestWorld();
        await world.SignInAsync("Jess");
        await KeepAccountAsync(world);
        world.CurrentUser.UserId = null;
        world.Email.Fails = mail => mail.To == "jess@example.com";

        await using (var db = world.NewContext()) await world.EmailCodes(db).SendSignInCodeAsync("jess@example.com", TestWorld.Ct);
        world.Mail.Add(new EmailMessage("sam@example.com", "Hi", "<p>Hi</p>", "Hi"));

        var scopes = new ServiceCollection().AddSingleton<IEmailClient>(world.Email).BuildServiceProvider();
        var sender = new MailSender(world.Mail, scopes.GetRequiredService<IServiceScopeFactory>(), NullLogger<MailSender>.Instance);
        await sender.StartAsync(TestWorld.Ct);
        for (var i = 0; i < 100 && world.Email.Sent.Count == 0; i++) await Task.Delay(50, TestWorld.Ct);
        await sender.StopAsync(TestWorld.Ct);

        Assert.Equal("sam@example.com", Assert.Single(world.Email.Sent).To);
    }

    [Fact]
    public async Task Signing_in_on_another_device_gives_a_new_session_for_the_same_account()
    {
        var world = new TestWorld();
        var jess = await world.SignInAsync("Jess");
        await KeepAccountAsync(world);
        world.CurrentUser.UserId = null;

        await using (var db = world.NewContext()) await world.EmailCodes(db).SendSignInCodeAsync("jess@example.com", TestWorld.Ct);
        await using (var db = world.NewContext())
        {
            var session = await world.EmailCodes(db).SignInAsync("jess@example.com", LastCode(world), TestWorld.Ct);
            Assert.Equal(jess.Id, session.Me.Id);
            Assert.NotEmpty(session.Key);
        }

        await using var check = world.NewContext();
        Assert.Equal(jess.Id, (await check.Sessions.SingleAsync(TestWorld.Ct)).UserId);
    }

    [Fact]
    public async Task An_unknown_address_gets_no_mail_and_the_answer_does_not_tell()
    {
        var world = new TestWorld();

        await using var db = world.NewContext();
        await world.EmailCodes(db).SendSignInCodeAsync("nobody@example.com", TestWorld.Ct);

        Assert.Empty(world.Mail.Pending());
    }

    [Fact]
    public async Task A_wrong_code_fails_and_five_wrong_ones_end_the_code()
    {
        var world = new TestWorld();
        await world.SignInAsync("Jess");
        await using (var db = world.NewContext()) await world.EmailCodes(db).SendAddressCodeAsync("jess@example.com", TestWorld.Ct);
        var code = LastCode(world);
        var wrong = code == "000000" ? "111111" : "000000";

        for (var i = 0; i < EmailCodeRules.MaxAttempts; i++)
        {
            await using var db = world.NewContext();
            await Assert.ThrowsAsync<RuleException>(() => world.EmailCodes(db).ConfirmAddressAsync("jess@example.com", wrong, TestWorld.Ct));
        }

        await using var last = world.NewContext();
        await Assert.ThrowsAsync<RuleException>(() => world.EmailCodes(last).ConfirmAddressAsync("jess@example.com", code, TestWorld.Ct));
    }

    [Fact]
    public async Task A_code_lasts_a_quarter_of_an_hour()
    {
        var world = new TestWorld();
        await world.SignInAsync("Jess");
        await using (var db = world.NewContext()) await world.EmailCodes(db).SendAddressCodeAsync("jess@example.com", TestWorld.Ct);

        world.Time.Now += EmailCodeRules.Lifetime + TimeSpan.FromSeconds(1);

        await using var check = world.NewContext();
        await Assert.ThrowsAsync<RuleException>(() => world.EmailCodes(check).ConfirmAddressAsync("jess@example.com", LastCode(world), TestWorld.Ct));
    }

    [Fact]
    public async Task Asking_for_codes_again_and_again_sends_nothing_more_for_a_while_and_answers_the_same()
    {
        var world = new TestWorld();
        await world.SignInAsync("Jess");
        for (var i = 0; i <= EmailCodeRules.MaxCodesPerWindow; i++)
        {
            await using var db = world.NewContext();
            await world.EmailCodes(db).SendAddressCodeAsync("jess@example.com", TestWorld.Ct);
        }

        Assert.Equal(EmailCodeRules.MaxCodesPerWindow, world.Mail.Pending().Count);
    }

    [Fact]
    public async Task Asking_for_sign_in_codes_answers_the_same_for_a_known_and_an_unknown_address()
    {
        var world = new TestWorld();
        await world.SignInAsync("Jess");
        await KeepAccountAsync(world);
        world.CurrentUser.UserId = null;

        for (var i = 0; i <= EmailCodeRules.MaxCodesPerWindow; i++)
        {
            await using var db = world.NewContext();
            await world.EmailCodes(db).SendSignInCodeAsync("jess@example.com", TestWorld.Ct);
            await world.EmailCodes(db).SendSignInCodeAsync("nobody@example.com", TestWorld.Ct);
        }

        var mails = world.Mail.Pending();
        Assert.Equal(EmailCodeRules.MaxCodesPerWindow, mails.Count);
        Assert.All(mails, mail => Assert.Equal("jess@example.com", mail.To));
    }

    [Fact]
    public async Task Notes_to_an_address_in_use_count_towards_its_limit()
    {
        var world = new TestWorld();
        await world.SignInAsync("Jess");
        await KeepAccountAsync(world);

        await world.SignInAsync("Sam");
        for (var i = 0; i <= EmailCodeRules.MaxCodesPerWindow; i++)
        {
            await using var db = world.NewContext();
            await world.EmailCodes(db).SendAddressCodeAsync("jess@example.com", TestWorld.Ct);
        }

        Assert.Equal(EmailCodeRules.MaxCodesPerWindow, world.Mail.Pending().Count);
    }

    [Fact]
    public async Task Deleting_the_account_removes_its_quests_and_keeps_others_points()
    {
        var world = new TestWorld();
        var jess = await world.SignInAsync("Jess");
        string code;
        Guid questId;
        await using (var db = world.NewContext())
        {
            var quest = await world.Quests(db).CreateAsync(TestWorld.AQuest(), TestWorld.Ct);
            (questId, code) = (quest.Id, quest.ShareCode!);
        }
        var sam = await world.SignInAsync("Sam");
        await using (var db = world.NewContext()) await world.Invites(db).JoinAsync(code, TestWorld.Ct);
        await using (var db = world.NewContext()) await world.Quests(db).CompleteAsync(questId, TestWorld.Ct);

        world.CurrentUser.UserId = jess.Id;
        await using (var db = world.NewContext()) await world.Me(db).DeleteAsync(TestWorld.Ct);

        await using var check = world.NewContext();
        Assert.Equal(sam.Id, (await check.Users.SingleAsync(TestWorld.Ct)).Id);
        Assert.Equal(50, (await check.Users.SingleAsync(TestWorld.Ct)).Points);
        Assert.Empty(await check.Quests.ToListAsync(TestWorld.Ct));
        // The crew goes on without Jess, with Sam as captain and what Sam earned there.
        Assert.Equal(sam.Id, (await check.Crews.SingleAsync(TestWorld.Ct)).CaptainId);
        var membership = await check.CrewMemberships.SingleAsync(TestWorld.Ct);
        Assert.Equal((sam.Id, 50), (membership.UserId, membership.Points));
    }

    [GeneratedRegex(@"\b\d{6}\b")]
    private static partial Regex CodePattern();
}
