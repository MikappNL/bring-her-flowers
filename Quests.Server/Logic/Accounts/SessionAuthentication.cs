using System.Security.Claims;
using System.Text.Encodings.Web;
using Microsoft.AspNetCore.Authentication;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using Quests.Server.Data;
using Quests.Server.Helpers.Localization;
using Quests.Server.Models.Shared;

namespace Quests.Server.Logic.Accounts;

/// <summary>
/// Signs a request in from its <c>Authorization: Bearer &lt;key&gt;</c> header by looking the key's hash up in the
/// sessions. A key, not a signed token: ending a session (signing out, deleting the account) ends it at once.
/// </summary>
public sealed class SessionAuthentication : AuthenticationHandler<AuthenticationSchemeOptions>
{
    public const string SchemeName = "Session";
    public const string SessionClaim = "sid";

    private readonly ApplicationDbContext _db;
    private readonly TimeProvider _time;

    public SessionAuthentication(
        IOptionsMonitor<AuthenticationSchemeOptions> options,
        ILoggerFactory logger,
        UrlEncoder encoder,
        ApplicationDbContext db,
        TimeProvider time)
        : base(options, logger, encoder)
    {
        _db = db;
        _time = time;
    }

    protected override async Task<AuthenticateResult> HandleAuthenticateAsync()
    {
        var header = Request.Headers.Authorization.ToString();
        if (!header.StartsWith("Bearer ", StringComparison.OrdinalIgnoreCase))
            return AuthenticateResult.NoResult();

        var key = header["Bearer ".Length..].Trim();
        if (key.Length == 0)
            return AuthenticateResult.NoResult();

        var now = _time.GetUtcNow().UtcDateTime;
        var hash = SessionKeys.Hash(key);
        var session = await _db.Sessions.SingleOrDefaultAsync(s => s.KeyHash == hash, Context.RequestAborted);
        if (session is null || session.ExpiresOn <= now)
            return AuthenticateResult.Fail("Unknown or expired session.");

        if (now - session.LastUsedOn >= SessionKeys.ExtendAfter)
        {
            session.Extend(now, now + SessionKeys.Lifetime);
            await _db.SaveChangesAsync(Context.RequestAborted);
        }

        var identity = new ClaimsIdentity(
            [new Claim(ClaimTypes.NameIdentifier, session.UserId.ToString()), new Claim(SessionClaim, session.Id.ToString())],
            SchemeName);
        return AuthenticateResult.Success(new AuthenticationTicket(new ClaimsPrincipal(identity), SchemeName));
    }

    // Answer in the same envelope as every other error.
    protected override async Task HandleChallengeAsync(AuthenticationProperties properties)
    {
        Response.StatusCode = StatusCodes.Status401Unauthorized;
        await Response.WriteAsJsonAsync(ApiResponse<object>.Fail(Messages.SignedOut));
    }
}
