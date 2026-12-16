using System.Text.RegularExpressions;
using Microsoft.EntityFrameworkCore;
using Quests.Server.Helpers.Exceptions;
using Quests.Server.Logic.Accounts;
using Quests.Server.Tests.Support;

namespace Quests.Server.Tests.Accounts;

public sealed partial class EmailCodeTests
{
    private static string LastCode(TestWorld world) => CodePattern().Match(world.Email.Sent[^1].Text).Value;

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
        var mail = Assert.Single(world.Email.Sent);
        Assert.Equal("jess@example.com", mail.To);
        Assert.Matches(CodePattern(), mail.Text);

        await using (var db = world.NewContext())
        {
            var me = await world.EmailCodes(db).ConfirmAddressAsync("jess@example.com", LastCode(world), TestWorld.Ct);
            Assert.Equal("jess@example.com", me.Email);
        }

        await using var check = world.NewContext();
        Assert.Equal("jess@example.com", (await check.Users.SingleAsync(u => u.Id == jess.Id, TestWorld.Ct)).Email);
        Assert.Empty(await check.LoginCodes.ToListAsync(TestWorld.Ct)); // a used code is gone
    }

    [Fact]
    public async Task An_address_belongs_to_one_account()
    {
        var world = new TestWorld();
        await world.SignInAsync("Jess");
        await KeepAccountAsync(world);

        await world.SignInAsync("Sam");
        await using var db = world.NewContext();
        await Assert.ThrowsAsync<RuleException>(() => world.EmailCodes(db).SendAddressCodeAsync("JESS@example.com", TestWorld.Ct));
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

        Assert.Empty(world.Email.Sent);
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
    public async Task Asking_for_codes_again_and_again_stops_for_a_while()
    {
        var world = new TestWorld();
        await world.SignInAsync("Jess");
        for (var i = 0; i < EmailCodeRules.MaxCodesPerWindow; i++)
        {
            await using var db = world.NewContext();
            await world.EmailCodes(db).SendAddressCodeAsync("jess@example.com", TestWorld.Ct);
        }

        await using var more = world.NewContext();
        await Assert.ThrowsAsync<RuleException>(() => world.EmailCodes(more).SendAddressCodeAsync("jess@example.com", TestWorld.Ct));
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
