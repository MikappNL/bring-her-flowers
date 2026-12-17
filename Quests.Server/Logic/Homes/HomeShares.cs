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
        var homes = await db.Homes.Include(h => h.Shares).Where(h => homeIds.Contains(h.Id)).ToListAsync(ct);
        foreach (var home in homes)
        {
            var left = home.Shares.Where(s => !goneIds.Contains(s.Id)).ToList();
            if (left.Count == 0) db.Homes.Remove(home);
            var exact = left.Where(s => s.Exact && s.FriendId is not null).Select(s => s.FriendId!.Value).ToHashSet();
            await HomeQuests.FollowAsync(db, home.UserId, left.Count == 0 ? null : home, exact, ct);
        }
    }

    /// <summary>What a friendship let both sides see.</summary>
    public static Task BetweenAsync(ApplicationDbContext db, Guid one, Guid other, CancellationToken ct) =>
        UnshareAsync(db, db.HomeShares.Where(s =>
            (s.Home!.UserId == one && s.FriendId == other) || (s.Home!.UserId == other && s.FriendId == one)), ct);
}
