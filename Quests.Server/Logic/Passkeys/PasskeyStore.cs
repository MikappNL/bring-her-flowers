using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Quests.Server.Data;
using Quests.Server.Data.Entities;

namespace Quests.Server.Logic.Passkeys;

/// <summary>
/// Lets Identity's passkey handler read Questpin's own users and passkeys, so its WebAuthn checks can be used without
/// Identity's tables. Only the reads the handler makes are here: <c>PasskeyService</c> saves passkeys itself.
/// </summary>
public sealed class PasskeyStore : IUserPasskeyStore<User>
{
    private const string WritesNotHere = "Questpin saves users and passkeys itself.";

    private readonly ApplicationDbContext _db;

    public PasskeyStore(ApplicationDbContext db)
    {
        _db = db;
    }

    public Task<string> GetUserIdAsync(User user, CancellationToken ct) => Task.FromResult(user.Id.ToString());

    public Task<string?> GetUserNameAsync(User user, CancellationToken ct) => Task.FromResult<string?>(user.Email);

    public Task<string?> GetNormalizedUserNameAsync(User user, CancellationToken ct) => Task.FromResult<string?>(user.Email);

    public async Task<User?> FindByIdAsync(string userId, CancellationToken ct) =>
        Guid.TryParse(userId, out var id) ? await _db.Users.AsNoTracking().FirstOrDefaultAsync(u => u.Id == id, ct) : null;

    public async Task<IList<UserPasskeyInfo>> GetPasskeysAsync(User user, CancellationToken ct)
    {
        var passkeys = await _db.UserPasskeys.AsNoTracking().Where(p => p.UserId == user.Id).OrderBy(p => p.CreatedOn).ToListAsync(ct);
        return passkeys.Select(p => p.ToInfo()).ToList();
    }

    public async Task<User?> FindByPasskeyIdAsync(byte[] credentialId, CancellationToken ct) =>
        await _db.UserPasskeys.AsNoTracking()
            .Where(p => p.CredentialId.SequenceEqual(credentialId))
            .Select(p => p.User)
            .FirstOrDefaultAsync(ct);

    public async Task<UserPasskeyInfo?> FindPasskeyAsync(User user, byte[] credentialId, CancellationToken ct)
    {
        var passkey = await _db.UserPasskeys.AsNoTracking()
            .FirstOrDefaultAsync(p => p.UserId == user.Id && p.CredentialId.SequenceEqual(credentialId), ct);
        return passkey?.ToInfo();
    }

    public Task<User?> FindByNameAsync(string normalizedUserName, CancellationToken ct) => throw new NotSupportedException(WritesNotHere);

    public Task SetUserNameAsync(User user, string? userName, CancellationToken ct) => throw new NotSupportedException(WritesNotHere);

    public Task SetNormalizedUserNameAsync(User user, string? normalizedName, CancellationToken ct) => throw new NotSupportedException(WritesNotHere);

    public Task<IdentityResult> CreateAsync(User user, CancellationToken ct) => throw new NotSupportedException(WritesNotHere);

    public Task<IdentityResult> UpdateAsync(User user, CancellationToken ct) => throw new NotSupportedException(WritesNotHere);

    public Task<IdentityResult> DeleteAsync(User user, CancellationToken ct) => throw new NotSupportedException(WritesNotHere);

    public Task AddOrUpdatePasskeyAsync(User user, UserPasskeyInfo passkey, CancellationToken ct) => throw new NotSupportedException(WritesNotHere);

    public Task RemovePasskeyAsync(User user, byte[] credentialId, CancellationToken ct) => throw new NotSupportedException(WritesNotHere);

    public void Dispose() { }
}
