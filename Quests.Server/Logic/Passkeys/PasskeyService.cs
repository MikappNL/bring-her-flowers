using Microsoft.AspNetCore.DataProtection;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Quests.Server.Data;
using Quests.Server.Data.Entities;
using Quests.Server.Helpers.Exceptions;
using Quests.Server.Helpers.Localization;
using Quests.Server.Logic.Accounts;
using Quests.Server.Logic.Email;
using Quests.Server.Logic.Interfaces;
using Quests.Server.Models.Requests;
using Quests.Server.Models.Results;

namespace Quests.Server.Logic.Passkeys;

/// <summary>
/// Passkeys as a way in next to the mailed code, for an account with an address. Identity's passkey handler does the
/// WebAuthn checks; it is driven directly instead of through SignInManager, which keeps the challenge in a cookie, while
/// Questpin signs in with a key from another host than the website. The challenge travels to the browser and back
/// instead, sealed and valid for five minutes; a registration's is bound to the user who started it.
/// </summary>
public sealed class PasskeyService
{
    private readonly ApplicationDbContext _db;
    private readonly ICurrentUser _currentUser;
    private readonly IPasskeyHandler<User> _handler;
    private readonly IDataProtectionProvider _dataProtection;
    private readonly MailQueue _mail;
    private readonly TimeProvider _time;

    public PasskeyService(
        ApplicationDbContext db,
        ICurrentUser currentUser,
        IPasskeyHandler<User> handler,
        IDataProtectionProvider dataProtection,
        MailQueue mail,
        TimeProvider time)
    {
        _db = db;
        _currentUser = currentUser;
        _handler = handler;
        _dataProtection = dataProtection;
        _mail = mail;
        _time = time;
    }

    private DateTime Now => _time.GetUtcNow().UtcDateTime;

    public async Task<IReadOnlyList<PasskeyResult>> GetAsync(CancellationToken ct)
    {
        var userId = _currentUser.RequireUserId();
        return await _db.UserPasskeys.AsNoTracking()
            .Where(p => p.UserId == userId)
            .OrderBy(p => p.CreatedOn)
            .Select(p => new PasskeyResult(p.Id, p.Name, p.CreatedOn, p.LastUsedOn))
            .ToListAsync(ct);
    }

    public async Task<PasskeyOptionsResult> StartAddingAsync(HttpContext http, CancellationToken ct)
    {
        var user = await GetUserAsync(ct);
        // A passkey is another way into an account that can always be reached by mail; a guest adds the address first.
        var email = user.Email ?? throw new ForbiddenException(Messages.NeedsEmail);
        if (await _db.UserPasskeys.CountAsync(p => p.UserId == user.Id, ct) >= UserPasskey.MaxPerUser)
            throw new RuleException(Messages.PasskeyLimit);

        var entity = new PasskeyUserEntity { Id = user.Id.ToString(), Name = email, DisplayName = user.Name };
        var options = await _handler.MakeCreationOptionsAsync(entity, http);
        return new PasskeyOptionsResult(options.CreationOptionsJson, CeremonyState.Seal(AddingProtector(user.Id), options.AttestationState!, Now));
    }

    public async Task<PasskeyResult> AddAsync(AddPasskeyRequest request, HttpContext http, CancellationToken ct)
    {
        var user = await GetUserAsync(ct);
        var email = user.Email ?? throw new ForbiddenException(Messages.NeedsEmail);
        var state = CeremonyState.Unseal(AddingProtector(user.Id), request.State, Now) ?? throw new RuleException(Messages.PasskeyAddFailed);

        var result = await _handler.PerformAttestationAsync(new PasskeyAttestationContext
        {
            HttpContext = http,
            CredentialJson = request.CredentialJson,
            AttestationState = state,
        });
        if (!result.Succeeded || result.UserEntity.Id != user.Id.ToString()) throw new RuleException(Messages.PasskeyAddFailed);

        var passkey = new UserPasskey(user.Id, result.Passkey, request.Name.Trim());
        _db.UserPasskeys.Add(passkey);
        await _db.SaveChangesAsync(ct);
        _mail.Add(AccountMail.For(email, user.Language, Messages.PasskeyAddedSubject, Messages.PasskeyAddedBody, passkey.Name));
        return new PasskeyResult(passkey.Id, passkey.Name, passkey.CreatedOn, passkey.LastUsedOn);
    }

    public async Task RemoveAsync(Guid id, CancellationToken ct)
    {
        var userId = _currentUser.RequireUserId();
        var passkey = await _db.UserPasskeys.FirstOrDefaultAsync(p => p.Id == id && p.UserId == userId, ct)
                      ?? throw new EntityNotFoundException(Messages.PasskeyNotFound);
        _db.UserPasskeys.Remove(passkey);
        await _db.SaveChangesAsync(ct);
    }

    public async Task<PasskeyOptionsResult> StartSignInAsync(HttpContext http)
    {
        var options = await _handler.MakeRequestOptionsAsync(null, http);
        return new PasskeyOptionsResult(options.RequestOptionsJson, CeremonyState.Seal(SignInProtector(), options.AssertionState!, Now));
    }

    public async Task<SessionResult> SignInAsync(PasskeySignInRequest request, HttpContext http, CancellationToken ct)
    {
        var state = CeremonyState.Unseal(SignInProtector(), request.State, Now) ?? throw new RuleException(Messages.PasskeySignInFailed);

        var result = await _handler.PerformAssertionAsync(new PasskeyAssertionContext
        {
            HttpContext = http,
            CredentialJson = request.CredentialJson,
            AssertionState = state,
        });
        if (!result.Succeeded) throw new RuleException(Messages.PasskeySignInFailed);

        var passkey = await _db.UserPasskeys.Include(p => p.User)
            .FirstAsync(p => p.CredentialId.SequenceEqual(result.Passkey.CredentialId), ct);
        passkey.MarkUsed(result.Passkey, Now);

        var session = SessionKeys.Start(_db, passkey.User, Now);
        await _db.SaveChangesAsync(ct);
        return session;
    }

    private async Task<User> GetUserAsync(CancellationToken ct)
    {
        var userId = _currentUser.RequireUserId();
        return await _db.Users.AsNoTracking().SingleOrDefaultAsync(u => u.Id == userId, ct)
               ?? throw new UnauthorizedAccessException(Messages.SignedOut);
    }

    private IDataProtector AddingProtector(Guid userId) => _dataProtection.CreateProtector("Passkeys", "Adding", userId.ToString());

    private IDataProtector SignInProtector() => _dataProtection.CreateProtector("Passkeys", "SignIn");
}
