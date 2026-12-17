using Microsoft.EntityFrameworkCore;
using Quests.Server.Data;
using Quests.Server.Logic.Interfaces;
using Quests.Server.Models.Enums;

namespace Quests.Server.Logic.Push;

/// <summary>Which phones get notifications: the push token of each signed-in session of the app.</summary>
public sealed class PushDevices
{
    private readonly ApplicationDbContext _db;
    private readonly ICurrentUser _currentUser;

    public PushDevices(ApplicationDbContext db, ICurrentUser currentUser)
    {
        _db = db;
        _currentUser = currentUser;
    }

    /// <summary>
    /// Puts the token on this session. A phone keeps its token when someone signs out and another signs in, so it is
    /// taken off any other session first: notifications follow whoever is signed in now.
    /// </summary>
    public async Task RegisterAsync(string token, CancellationToken ct)
    {
        var sessionId = _currentUser.SessionId ?? throw new UnauthorizedAccessException();
        foreach (var session in await _db.Sessions.Where(s => s.PushToken == token || s.Id == sessionId).ToListAsync(ct))
            session.SetPushToken(session.Id == sessionId ? token : null);
        await _db.SaveChangesAsync(ct);
    }

    public async Task ForgetAsync(IReadOnlyCollection<string> tokens, CancellationToken ct)
    {
        foreach (var session in await _db.Sessions.Where(s => s.PushToken != null && tokens.Contains(s.PushToken)).ToListAsync(ct))
            session.SetPushToken(null);
        await _db.SaveChangesAsync(ct);
    }

    /// <summary>The push tokens of each person's phones that are still signed in, with their language.</summary>
    public static async Task<Dictionary<Guid, (Language Language, List<string> Tokens)>> PhonesAsync(
        ApplicationDbContext db, IReadOnlyCollection<Guid> userIds, DateTime now, CancellationToken ct)
    {
        var sessions = await db.Sessions.AsNoTracking()
            .Where(s => userIds.Contains(s.UserId) && s.PushToken != null && s.ExpiresOn > now)
            .Select(s => new { s.UserId, s.User!.Language, Token = s.PushToken! })
            .ToListAsync(ct);
        return sessions
            .GroupBy(s => s.UserId)
            .ToDictionary(g => g.Key, g => (g.First().Language, g.Select(s => s.Token).ToList()));
    }
}
