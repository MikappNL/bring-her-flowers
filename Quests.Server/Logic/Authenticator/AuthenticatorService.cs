using Microsoft.EntityFrameworkCore;
using Quests.Server.Data;
using Quests.Server.Data.Entities;
using Quests.Server.Helpers.Exceptions;
using Quests.Server.Helpers.Localization;
using Quests.Server.Logic.Accounts;
using Quests.Server.Logic.Email;
using Quests.Server.Logic.Interfaces;
using Quests.Server.Models.Results;

namespace Quests.Server.Logic.Authenticator;

/// <summary>
/// Switching sign-in with an authenticator app on and off. Its codes are one more way in next to the mailed code, never
/// a second step, so switching off needs no code: someone who lost the app still signs in by mail. It only goes on once
/// a code from the app proves the app works, and the address hears about it.
/// </summary>
public sealed class AuthenticatorService
{
    private readonly ApplicationDbContext _db;
    private readonly ICurrentUser _currentUser;
    private readonly AuthenticatorKeys _keys;
    private readonly MailQueue _mail;
    private readonly TimeProvider _time;

    public AuthenticatorService(ApplicationDbContext db, ICurrentUser currentUser, AuthenticatorKeys keys, MailQueue mail, TimeProvider time)
    {
        _db = db;
        _currentUser = currentUser;
        _keys = keys;
        _mail = mail;
        _time = time;
    }

    public async Task<AuthenticatorSetupResult> StartAsync(CancellationToken ct)
    {
        var user = await GetUserAsync(ct);
        // Signing in starts with the address, so without one there is nothing to sign in to.
        var email = user.Email ?? throw new ForbiddenException(Messages.NeedsEmail);
        if (user.HasAuthenticator) throw new RuleException(Messages.AuthenticatorAlreadyOn);

        var secret = AuthenticatorCodes.NewSecret();
        user.StartAuthenticatorSetup(_keys.Protect(secret));
        await _db.SaveChangesAsync(ct);
        return new AuthenticatorSetupResult(secret, AuthenticatorCodes.SetupUri(email, secret));
    }

    public async Task<MeResult> ConfirmAsync(string code, CancellationToken ct)
    {
        var user = await GetUserAsync(ct);
        var email = user.Email ?? throw new ForbiddenException(Messages.NeedsEmail);
        if (user.HasAuthenticator) throw new RuleException(Messages.AuthenticatorAlreadyOn);
        if (user.AuthenticatorSecret is null) throw new RuleException(Messages.AuthenticatorStartAgain);

        var now = _time.GetUtcNow().UtcDateTime;
        var step = AuthenticatorCodes.Verify(_keys.Unprotect(user.AuthenticatorSecret), code.Trim(), now, lastUsedStep: null)
                   ?? throw new RuleException(Messages.AuthenticatorWrongCode);

        user.EnableAuthenticator(now, step);
        await _db.SaveChangesAsync(ct);
        _mail.Add(AccountMail.For(email, user.Language, Messages.AuthenticatorOnSubject, Messages.AuthenticatorOnBody));
        return MeResult.From(user);
    }

    public async Task<MeResult> DisableAsync(CancellationToken ct)
    {
        var user = await GetUserAsync(ct);
        user.DisableAuthenticator();
        await _db.SaveChangesAsync(ct);
        return MeResult.From(user);
    }

    private async Task<User> GetUserAsync(CancellationToken ct)
    {
        var userId = _currentUser.RequireUserId();
        return await _db.Users.SingleOrDefaultAsync(u => u.Id == userId, ct)
               ?? throw new UnauthorizedAccessException(Messages.SignedOut);
    }
}
