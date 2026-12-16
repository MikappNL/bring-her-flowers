using System.Net;
using Microsoft.EntityFrameworkCore;
using Quests.Server.Data;
using Quests.Server.Data.Entities;
using Quests.Server.Helpers.Exceptions;
using Quests.Server.Helpers.Localization;
using Quests.Server.Logic.Authenticator;
using Quests.Server.Logic.Email;
using Quests.Server.Logic.Interfaces;
using Quests.Server.Models.Enums;
using Quests.Server.Models.Results;

namespace Quests.Server.Logic.Accounts;

/// <summary>
/// An address with a code: a guest keeps the account by adding one, and then signs in with it on another device.
/// The mail goes out during the request (no outbox), so someone waiting for a code hears at once when it failed.
/// Signing in also takes a code from an authenticator app, for whoever set one up, without waiting for a mail.
/// </summary>
public sealed class EmailCodeService
{
    private readonly ApplicationDbContext _db;
    private readonly ICurrentUser _currentUser;
    private readonly TimeProvider _time;
    private readonly IEmailClient _email;
    private readonly MailQueue _mail;
    private readonly AuthenticatorKeys _keys;

    public EmailCodeService(ApplicationDbContext db, ICurrentUser currentUser, TimeProvider time, IEmailClient email, MailQueue mail, AuthenticatorKeys keys)
    {
        _db = db;
        _currentUser = currentUser;
        _time = time;
        _email = email;
        _mail = mail;
        _keys = keys;
    }

    public async Task SendAddressCodeAsync(string email, CancellationToken ct)
    {
        var userId = _currentUser.RequireUserId();
        var clean = RequireEmail(email);
        if (await _db.Users.AnyAsync(u => u.Email == clean && u.Id == userId, ct)) throw new RuleException(Messages.SameAddress);
        if (await _db.Users.AnyAsync(u => u.Email == clean && u.Id != userId, ct)) throw new RuleException(Messages.AddressTaken);
        await SendCodeAsync(clean, LoginCodePurpose.AddEmail, userId, ct);
    }

    /// <summary>Adds the address, or changes it: the code proves the new one, and the old one hears about it.</summary>
    public async Task<MeResult> ConfirmAddressAsync(string email, string code, CancellationToken ct)
    {
        var userId = _currentUser.RequireUserId();
        var clean = RequireEmail(email);
        await UseCodeAsync(clean, code, LoginCodePurpose.AddEmail, userId, ct);

        if (await _db.Users.AnyAsync(u => u.Email == clean && u.Id != userId, ct)) throw new RuleException(Messages.AddressTaken);
        var user = await _db.Users.SingleAsync(u => u.Id == userId, ct);
        var old = user.Email;
        user.SetEmail(clean);
        await _db.SaveChangesAsync(ct);

        if (old is not null && old != clean)
            _mail.Add(AccountMail.For(old, user.Language, Messages.EmailChangedSubject, Messages.EmailChangedBody, clean));
        return MeResult.From(user);
    }

    /// <summary>Mails a code only to an address that has an account, and answers the same either way, so nobody learns who plays.</summary>
    public async Task SendSignInCodeAsync(string email, CancellationToken ct)
    {
        var clean = RequireEmail(email);
        var userId = await _db.Users.Where(u => u.Email == clean).Select(u => (Guid?)u.Id).SingleOrDefaultAsync(ct);
        if (userId is null) return;
        await SendCodeAsync(clean, LoginCodePurpose.SignIn, userId, ct);
    }

    /// <summary>
    /// Takes a mailed code, or one from the account's authenticator app. Every wrong code gets the same answer, also
    /// for an unknown address, so nobody learns who plays or who set up an app.
    /// </summary>
    public async Task<SessionResult> SignInAsync(string email, string code, CancellationToken ct)
    {
        var clean = RequireEmail(email);
        var now = _time.GetUtcNow().UtcDateTime;
        var user = await _db.Users.SingleOrDefaultAsync(u => u.Email == clean, ct);

        if (user is { HasAuthenticator: true } && !user.HasTooManyFailedCodes(now)
            && AuthenticatorCodes.Verify(_keys.Unprotect(user.AuthenticatorSecret!), code.Trim(), now, user.AuthenticatorLastStep) is { } step)
        {
            user.UseAuthenticatorStep(step);
            return await StartSessionAsync(user, ct);
        }

        Guid? userId;
        try
        {
            userId = await UseCodeAsync(clean, code, LoginCodePurpose.SignIn, null, ct);
        }
        catch (RuleException)
        {
            if (user is { HasAuthenticator: true })
            {
                user.RegisterFailedCode(now);
                await _db.SaveChangesAsync(ct);
            }
            throw new RuleException(Messages.WrongSignInCode);
        }

        if (user is null || user.Id != userId) throw new RuleException(Messages.WrongSignInCode);
        return await StartSessionAsync(user, ct);
    }

    private async Task<SessionResult> StartSessionAsync(User user, CancellationToken ct)
    {
        var session = SessionKeys.Start(_db, user, _time.GetUtcNow().UtcDateTime);
        await _db.SaveChangesAsync(ct);
        return session;
    }

    private static string RequireEmail(string email) => EmailCodeRules.CleanEmail(email) ?? throw new RuleException(Messages.EmailInvalid);

    private async Task SendCodeAsync(string email, LoginCodePurpose purpose, Guid? userId, CancellationToken ct)
    {
        var now = _time.GetUtcNow().UtcDateTime;
        var recent = await _db.LoginCodes.CountAsync(c => c.Email == email && c.CreatedOn > now - EmailCodeRules.Window, ct);
        if (recent >= EmailCodeRules.MaxCodesPerWindow) throw new RuleException(Messages.TooManyCodes);

        var code = EmailCodeRules.NewCode();
        _db.LoginCodes.Add(new LoginCode(email, purpose, userId, EmailCodeRules.Hash(email, code), now + EmailCodeRules.Lifetime));
        await _db.SaveChangesAsync(ct);

        string Fill(Text text) => text.ToString().Replace("{code}", code);
        var body = Fill(Messages.CodeMailBody);
        await _email.SendAsync(new EmailMessage(
            email,
            Fill(Messages.CodeMailSubject),
            $"<p style=\"font-family:sans-serif;font-size:16px\">{WebUtility.HtmlEncode(body)}</p>",
            body), ct);
    }

    /// <summary>
    /// Any open code for the address counts, since a slow mail may arrive after a newer one; a wrong guess counts
    /// against all of them, and a right one uses them all up.
    /// </summary>
    private async Task<Guid?> UseCodeAsync(string email, string code, LoginCodePurpose purpose, Guid? userId, CancellationToken ct)
    {
        var now = _time.GetUtcNow().UtcDateTime;
        var codes = await _db.LoginCodes.Where(c => c.Email == email && c.Purpose == purpose).ToListAsync(ct);
        var open = codes
            .Where(c => c.ExpiresOn > now && c.Attempts < EmailCodeRules.MaxAttempts && (userId == null || c.UserId == userId))
            .ToList();

        var hash = EmailCodeRules.Hash(email, code);
        var match = open.FirstOrDefault(c => c.CodeHash == hash);
        if (match is null)
        {
            foreach (var attempt in open) attempt.CountAttempt();
            await _db.SaveChangesAsync(ct);
            throw new RuleException(Messages.WrongCode);
        }

        _db.LoginCodes.RemoveRange(codes);
        return match.UserId;
    }
}
