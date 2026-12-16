using Microsoft.EntityFrameworkCore;
using Quests.Server.Data;
using Quests.Server.Data.Entities;
using Quests.Server.Logic.Interfaces;
using Quests.Server.Models.Requests;
using Quests.Server.Models.Results;

namespace Quests.Server.Logic.Accounts;

public sealed class AccountService
{
    private readonly ApplicationDbContext _db;
    private readonly ICurrentUser _currentUser;
    private readonly TimeProvider _time;

    public AccountService(ApplicationDbContext db, ICurrentUser currentUser, TimeProvider time)
    {
        _db = db;
        _currentUser = currentUser;
        _time = time;
    }

    /// <summary>Starts an account with only a name, so whoever opens a shared quest can join without a form.</summary>
    public async Task<SessionResult> StartAsGuestAsync(StartAsGuestRequest request, CancellationToken ct)
    {
        var user = new User(ProfileRules.CleanName(request.Name)!, request.Colour, request.Language);
        var key = SessionKeys.NewKey();
        var now = _time.GetUtcNow().UtcDateTime;

        _db.Users.Add(user);
        _db.Sessions.Add(new Session(user.Id, SessionKeys.Hash(key), now + SessionKeys.Lifetime));
        await _db.SaveChangesAsync(ct);

        return new SessionResult(key, MeResult.From(user));
    }

    /// <summary>Ends this device's session only; the account and its other devices stay.</summary>
    public async Task SignOutAsync(CancellationToken ct)
    {
        if (_currentUser.SessionId is not { } sessionId) return;
        var session = await _db.Sessions.SingleOrDefaultAsync(s => s.Id == sessionId, ct);
        if (session is null) return;
        _db.Sessions.Remove(session);
        await _db.SaveChangesAsync(ct);
    }
}
