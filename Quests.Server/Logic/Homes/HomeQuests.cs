using Microsoft.EntityFrameworkCore;
using Quests.Server.Data;
using Quests.Server.Data.Entities;
using Quests.Server.Helpers.Exceptions;
using Quests.Server.Helpers.Localization;

namespace Quests.Server.Logic.Homes;

/// <summary>
/// Quests at a friend's home. Such a quest shows where someone lives, so it is only for people who see that home
/// exactly, moves when the home moves and goes as soon as anyone on it no longer sees the home that way.
/// </summary>
public static class HomeQuests
{
    /// <summary>The friends who see this person's home exactly.</summary>
    public static async Task<HashSet<Guid>> ExactViewersAsync(ApplicationDbContext db, Guid ownerId, CancellationToken ct) =>
        (await db.HomeShares
            .Where(s => s.Home!.UserId == ownerId && s.Exact && s.FriendId != null)
            .Select(s => s.FriendId!.Value)
            .ToListAsync(ct))
        .ToHashSet();

    /// <summary>The home, as long as its owner shows it to this person exactly; otherwise it answers as missing.</summary>
    public static async Task<Home> RequireHomeAsync(ApplicationDbContext db, Guid ownerId, Guid viewerId, CancellationToken ct) =>
        await db.Homes.FirstOrDefaultAsync(h => h.UserId == ownerId && h.Shares.Any(s => s.FriendId == viewerId && s.Exact), ct)
        ?? throw new EntityNotFoundException(Messages.HomeNotFound);

    /// <summary>A crew or a poster would reach people who do not see the home; invitees must see it, or live there.</summary>
    public static async Task CheckWhoSeesAsync(ApplicationDbContext db, Quest quest, IReadOnlyCollection<Guid> invitees, CancellationToken ct)
    {
        if (quest.ForWholeCrew || quest.IsPublic) throw new RuleException(Messages.HomeQuestOnlyForWhoSees);
        var ownerId = quest.AtHomeOfId!.Value;
        var viewers = await ExactViewersAsync(db, ownerId, ct);
        if (invitees.Any(id => id != ownerId && !viewers.Contains(id))) throw new RuleException(Messages.HomeQuestOnlyForWhoSees);
    }

    /// <summary>
    /// After a home moved, or who sees it changed: its quests follow it, and those with someone who no longer sees it
    /// exactly go. Without a home (forgotten) they all go. The caller saves.
    /// </summary>
    public static async Task FollowAsync(ApplicationDbContext db, Guid ownerId, Home? home, IReadOnlySet<Guid> exactViewers, CancellationToken ct)
    {
        var quests = await db.Quests.Include(q => q.Invitees).Where(q => q.AtHomeOfId == ownerId).ToListAsync(ct);
        foreach (var quest in quests)
        {
            var stillSeen = home is not null
                            && exactViewers.Contains(quest.MakerId)
                            && quest.Invitees.All(i => i.UserId == ownerId || exactViewers.Contains(i.UserId));
            if (!stillSeen)
            {
                db.QuestCompletions.RemoveRange(await db.QuestCompletions.Where(c => c.QuestId == quest.Id).ToListAsync(ct));
                db.QuestAttendees.RemoveRange(await db.QuestAttendees.Where(a => a.QuestId == quest.Id).ToListAsync(ct));
                db.Quests.Remove(quest);
            }
            else if (quest.Latitude != home!.Latitude || quest.Longitude != home.Longitude)
            {
                quest.MoveTo(home.Latitude, home.Longitude);
            }
        }
    }
}
