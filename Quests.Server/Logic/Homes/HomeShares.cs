using Microsoft.EntityFrameworkCore;
using Quests.Server.Data;
using Quests.Server.Data.Entities;

namespace Quests.Server.Logic.Homes;

/// <summary>Taking a home away from people, the same for unfriending, blocking, leaving a crew and deleting an account.</summary>
public static class HomeShares
{
    /// <summary>
    /// Removes these shares, and a home nobody sees any more with them: the server keeps a home only while it is
    /// shared. The caller saves.
    /// </summary>
    public static async Task UnshareAsync(ApplicationDbContext db, IQueryable<HomeShare> shares, CancellationToken ct)
    {
        var gone = await shares.ToListAsync(ct);
        if (gone.Count == 0) return;
        db.HomeShares.RemoveRange(gone);

        var goneIds = gone.Select(s => s.Id).ToList();
        var homeIds = gone.Select(s => s.HomeId).Distinct().ToList();
        db.Homes.RemoveRange(await db.Homes
            .Where(h => homeIds.Contains(h.Id) && !db.HomeShares.Any(s => s.HomeId == h.Id && !goneIds.Contains(s.Id)))
            .ToListAsync(ct));
    }

    /// <summary>What a friendship let both sides see.</summary>
    public static Task BetweenAsync(ApplicationDbContext db, Guid one, Guid other, CancellationToken ct) =>
        UnshareAsync(db, db.HomeShares.Where(s =>
            (s.Home!.UserId == one && s.FriendId == other) || (s.Home!.UserId == other && s.FriendId == one)), ct);
}
