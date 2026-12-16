using Microsoft.EntityFrameworkCore;
using Quests.Server.Data;
using Quests.Server.Logic.Interfaces;
using Quests.Server.Models.Results;

namespace Quests.Server.Logic.Quests;

public sealed class CrewService
{
    private readonly ApplicationDbContext _db;
    private readonly ICurrentUser _currentUser;

    public CrewService(ApplicationDbContext db, ICurrentUser currentUser)
    {
        _db = db;
        _currentUser = currentUser;
    }

    public async Task<List<PersonResult>> ListAsync(CancellationToken ct)
    {
        var userId = _currentUser.RequireUserId();
        return await _db.CrewMembers.AsNoTracking()
            .Where(m => m.UserId == userId)
            .OrderBy(m => m.Member!.Name)
            .Select(m => new PersonResult(m.Member!.Id, m.Member.Name, m.Member.Colour, m.Member.Emoji))
            .ToListAsync(ct);
    }

    /// <summary>Ends a crew both ways, and with it every quest the two sent each other.</summary>
    public async Task RemoveAsync(Guid memberId, CancellationToken ct)
    {
        var userId = _currentUser.RequireUserId();
        var rows = await _db.CrewMembers
            .Where(m => (m.UserId == userId && m.MemberId == memberId) || (m.UserId == memberId && m.MemberId == userId))
            .ToListAsync(ct);
        var shared = await _db.QuestInvitees
            .Where(i => _db.Quests.Any(q => q.Id == i.QuestId
                && ((q.MakerId == userId && i.UserId == memberId) || (q.MakerId == memberId && i.UserId == userId))))
            .ToListAsync(ct);

        _db.CrewMembers.RemoveRange(rows);
        _db.QuestInvitees.RemoveRange(shared);
        await _db.SaveChangesAsync(ct);
    }
}
