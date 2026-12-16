using Microsoft.EntityFrameworkCore;
using Quests.Server.Data;
using Quests.Server.Data.Entities;
using Quests.Server.Logic.Accounts;
using Quests.Server.Logic.Authenticator;
using Quests.Server.Logic.Email;
using Quests.Server.Helpers;
using Quests.Server.Logic.Quests;
using Quests.Server.Models.Requests;
using Quests.Server.Models.Enums;

namespace Quests.Server.Tests.Support;

/// <summary>
/// One in-memory database per test plus the fakes the services need. Seed with one context, act with another and
/// assert with a third, so nothing passes just because the change tracker still has it.
/// </summary>
internal sealed class TestWorld
{
    private readonly string _databaseName = Guid.NewGuid().ToString();

    public FakeCurrentUser CurrentUser { get; } = new();
    public FakeTimeProvider Time { get; } = new();
    public FakeEmailClient Email { get; } = new();
    public MailQueue Mail { get; } = new();
    public AppOptions App { get; } = new() { FrontendUrl = "https://questpin.example" };
    public AuthenticatorKeys Keys { get; } = new(new AuthenticatorOptions { Key = "test-key" });

    public static CancellationToken Ct => TestContext.Current.CancellationToken;

    public ApplicationDbContext NewContext() =>
        new(new DbContextOptionsBuilder<ApplicationDbContext>().UseInMemoryDatabase(_databaseName).Options);

    public AccountService Accounts(ApplicationDbContext db) => new(db, CurrentUser, Time);

    public MeService Me(ApplicationDbContext db) => new(db, CurrentUser);

    public QuestService Quests(ApplicationDbContext db) => new(db, CurrentUser, Time, Mail, App);

    public InviteService Invites(ApplicationDbContext db) => new(db, CurrentUser, Quests(db));

    public CrewService Crew(ApplicationDbContext db) => new(db, CurrentUser);

    public EmailCodeService EmailCodes(ApplicationDbContext db) => new(db, CurrentUser, Time, Email, Mail, Keys);

    public AuthenticatorService Authenticator(ApplicationDbContext db) => new(db, CurrentUser, Keys, Mail, Time);

    public static QuestRequest AQuest(string title = "Bring her flowers", int points = 50) =>
        new(title, QuestKind.Flowers, "Tulips, any colour.", 52.3731, 4.8927, "Dam, Amsterdam", points);

    /// <summary>Adds someone and signs them in as the current user.</summary>
    public async Task<User> SignInAsync(string name = "Jess", AvatarColour colour = AvatarColour.Pink)
    {
        var user = new User(name, colour, Language.En);
        await using var db = NewContext();
        db.Users.Add(user);
        await db.SaveChangesAsync(Ct);
        CurrentUser.UserId = user.Id;
        return user;
    }
}

internal sealed class FakeCurrentUser : Logic.Interfaces.ICurrentUser
{
    public Guid? UserId { get; set; }
    public Guid? SessionId { get; set; }

    public Guid RequireUserId() => UserId ?? throw new UnauthorizedAccessException("Not signed in.");
}

internal sealed class FakeTimeProvider : TimeProvider
{
    public DateTimeOffset Now { get; set; } = new(2026, 12, 16, 14, 0, 0, TimeSpan.Zero);

    public override DateTimeOffset GetUtcNow() => Now;
}

internal sealed class FakeEmailClient : Logic.Email.IEmailClient
{
    public List<Logic.Email.EmailMessage> Sent { get; } = [];

    public Task SendAsync(Logic.Email.EmailMessage message, CancellationToken ct)
    {
        Sent.Add(message);
        return Task.CompletedTask;
    }
}
