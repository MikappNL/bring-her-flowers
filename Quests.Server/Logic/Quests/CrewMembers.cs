using Microsoft.EntityFrameworkCore;
using Quests.Server.Data;
using Quests.Server.Data.Entities;
using Quests.Server.Helpers.Exceptions;
using Quests.Server.Helpers.Localization;
using Quests.Server.Logic.Homes;

namespace Quests.Server.Logic.Quests;

/// <summary>Joining and leaving a crew, the same through a crew's link, a quest's link or deleting an account.</summary>
public static class CrewMembers
{
    /// <summary>Adds someone to a crew unless they are in it already; the caller saves.</summary>
    public static async Task JoinAsync(ApplicationDbContext db, Crew crew, Guid userId, CancellationToken ct)
    {
        if (await db.CrewMemberships.AnyAsync(m => m.CrewId == crew.Id && m.UserId == userId, ct)) return;
        if (await db.CrewMemberships.CountAsync(m => m.CrewId == crew.Id, ct) >= CrewRules.MaxMembers)
            throw new RuleException(Messages.CrewFull);
        if (await db.CrewMemberships.CountAsync(m => m.UserId == userId, ct) >= CrewRules.MaxCrewsPerPerson)
            throw new RuleException(Messages.TooManyCrews);
        db.CrewMemberships.Add(new CrewMembership(crew.Id, userId));
    }

    /// <summary>
    /// Whether the captain took someone out of a crew. Every link into it then answers as if it no longer works, so
    /// they are never told and cannot come back on their own.
    /// </summary>
    public static Task<bool> WasTakenOutAsync(ApplicationDbContext db, Guid crewId, Guid userId, CancellationToken ct) =>
        db.CrewRemovals.AnyAsync(r => r.CrewId == crewId && r.UserId == userId, ct);

    /// <summary>
    /// Takes someone out of a crew, with the quests they made there and their invitations to the others' quests; a
    /// quest belongs to one crew, so it cannot stay without them. Points they earned stay theirs. The longest member
    /// becomes captain, and a crew nobody is left in goes. The caller saves.
    /// </summary>
    public static async Task LeaveAsync(ApplicationDbContext db, Crew crew, Guid userId, CancellationToken ct)
    {
        var questIds = db.Quests.Where(q => q.CrewId == crew.Id).Select(q => q.Id);
        var ownQuests = await db.Quests.Where(q => q.CrewId == crew.Id && q.MakerId == userId).ToListAsync(ct);
        var ownIds = ownQuests.Select(q => q.Id).ToList();

        db.QuestInvitees.RemoveRange(await db.QuestInvitees
            .Where(i => questIds.Contains(i.QuestId) && (i.UserId == userId || ownIds.Contains(i.QuestId)))
            .ToListAsync(ct));
        db.QuestCompletions.RemoveRange(await db.QuestCompletions.Where(c => ownIds.Contains(c.QuestId)).ToListAsync(ct));
        db.QuestAttendees.RemoveRange(await db.QuestAttendees
            .Where(a => questIds.Contains(a.QuestId) && (a.UserId == userId || ownIds.Contains(a.QuestId)))
            .ToListAsync(ct));
        db.Quests.RemoveRange(ownQuests);
        db.CrewMemberships.RemoveRange(await db.CrewMemberships.Where(m => m.CrewId == crew.Id && m.UserId == userId).ToListAsync(ct));
        // What this crew saw of their home ends with them leaving it.
        await HomeShares.UnshareAsync(db, db.HomeShares.Where(h => h.CrewId == crew.Id && h.Home!.UserId == userId), ct);

        var next = await db.CrewMemberships
            .Where(m => m.CrewId == crew.Id && m.UserId != userId)
            .OrderBy(m => m.CreatedOn)
            .Select(m => (Guid?)m.UserId)
            .FirstOrDefaultAsync(ct);
        if (next is null)
        {
            db.QuestCompletions.RemoveRange(await db.QuestCompletions.Where(c => questIds.Contains(c.QuestId)).ToListAsync(ct));
            db.QuestAttendees.RemoveRange(await db.QuestAttendees.Where(a => questIds.Contains(a.QuestId)).ToListAsync(ct));
            db.Quests.RemoveRange(await db.Quests.Where(q => q.CrewId == crew.Id).ToListAsync(ct));
            db.CrewRemovals.RemoveRange(await db.CrewRemovals.Where(r => r.CrewId == crew.Id).ToListAsync(ct));
            db.Crews.Remove(crew);
        }
        else if (crew.CaptainId == userId)
        {
            crew.SetCaptain(next.Value);
        }
    }
}
