using Microsoft.EntityFrameworkCore;
using Quests.Server.Data;
using Quests.Server.Helpers.Exceptions;
using Quests.Server.Helpers.Localization;
using Quests.Server.Logic.Accounts;
using Quests.Server.Logic.Interfaces;
using Quests.Server.Models.Results;

namespace Quests.Server.Logic.Admin;

/// <summary>
/// Counts for Mika, never who someone is. Only the account with <c>Admin:Email</c> gets them; anyone else finds
/// nothing there, so the page does not leak that it exists.
/// </summary>
public sealed class AdminService
{
    private static readonly TimeSpan Week = TimeSpan.FromDays(7);

    private readonly ApplicationDbContext _db;
    private readonly ICurrentUser _currentUser;
    private readonly TimeProvider _time;
    private readonly AdminOptions _options;

    public AdminService(ApplicationDbContext db, ICurrentUser currentUser, TimeProvider time, AdminOptions options)
    {
        _db = db;
        _currentUser = currentUser;
        _time = time;
        _options = options;
    }

    public async Task<bool> IsAdminAsync(CancellationToken ct)
    {
        var email = EmailCodeRules.CleanEmail(_options.Email);
        if (email is null) return false;
        var userId = _currentUser.RequireUserId();
        return await _db.Users.AnyAsync(u => u.Id == userId && u.Email == email, ct);
    }

    public async Task<AdminStats> StatsAsync(CancellationToken ct)
    {
        if (!await IsAdminAsync(ct)) throw new EntityNotFoundException(Messages.NotFound);

        var weekAgo = _time.GetUtcNow().UtcDateTime - Week;
        return new AdminStats(
            People: await _db.Users.CountAsync(ct),
            WithEmail: await _db.Users.CountAsync(u => u.Email != null, ct),
            NewThisWeek: await _db.Users.CountAsync(u => u.CreatedOn > weekAgo, ct),
            ActiveThisWeek: await _db.Sessions.Where(s => s.LastUsedOn > weekAgo).Select(s => s.UserId).Distinct().CountAsync(ct),
            Crews: await _db.Crews.CountAsync(ct),
            Quests: await _db.Quests.CountAsync(ct),
            QuestsDone: await _db.Quests.CountAsync(q => q.CompletedById != null, ct) + await _db.QuestCompletions.CountAsync(ct),
            // Two rows per friendship, one for each side.
            Friendships: await _db.Friendships.CountAsync(ct) / 2,
            SharedHomes: await _db.Homes.CountAsync(ct));
    }
}

/// <summary>The "Admin" section: the address of the one account that sees the counts.</summary>
public sealed class AdminOptions
{
    public string Email { get; set; } = "";
}
