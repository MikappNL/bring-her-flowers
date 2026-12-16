using Microsoft.EntityFrameworkCore;
using Quests.Server.Data;
using Quests.Server.Data.Entities;
using Quests.Server.Helpers.Exceptions;
using Quests.Server.Helpers.Localization;
using Quests.Server.Logic.Interfaces;
using Quests.Server.Models.Results;

namespace Quests.Server.Logic.Quests;

/// <summary>A quest's link: whoever opens it sees what it is, and joining adds them to the quest and the maker's crew.</summary>
public sealed class InviteService
{
    private readonly ApplicationDbContext _db;
    private readonly ICurrentUser _currentUser;
    private readonly QuestService _quests;

    public InviteService(ApplicationDbContext db, ICurrentUser currentUser, QuestService quests)
    {
        _db = db;
        _currentUser = currentUser;
        _quests = quests;
    }

    public async Task<InvitePreview> PreviewAsync(string code, CancellationToken ct) =>
        await _db.Quests.AsNoTracking()
            .Where(q => q.ShareCode == code)
            .Select(q => new InvitePreview(
                q.Title,
                q.Kind,
                q.Points,
                new PersonResult(q.Maker!.Id, q.Maker.Name, q.Maker.Colour, q.Maker.Emoji)))
            .SingleOrDefaultAsync(ct)
        ?? throw new EntityNotFoundException(Messages.QuestNotFound);

    public async Task<QuestResult> JoinAsync(string code, CancellationToken ct)
    {
        var userId = _currentUser.RequireUserId();
        var quest = await _db.Quests.SingleOrDefaultAsync(q => q.ShareCode == code, ct)
            ?? throw new EntityNotFoundException(Messages.QuestNotFound);

        if (quest.MakerId != userId)
        {
            await JoinCrewAsync(quest.MakerId, userId, ct);
            if (!await _db.QuestInvitees.AnyAsync(i => i.QuestId == quest.Id && i.UserId == userId, ct))
                _db.QuestInvitees.Add(new QuestInvitee(quest.Id, userId));
            await _db.SaveChangesAsync(ct);
        }

        return await _quests.GetAsync(quest.Id, userId, ct);
    }

    private async Task JoinCrewAsync(Guid makerId, Guid userId, CancellationToken ct)
    {
        if (await _db.CrewMembers.AnyAsync(m => m.UserId == makerId && m.MemberId == userId, ct)) return;

        var full = await _db.CrewMembers
            .Where(m => m.UserId == makerId || m.UserId == userId)
            .GroupBy(m => m.UserId)
            .AnyAsync(g => g.Count() >= CrewRules.MaxMembers, ct);
        if (full) throw new RuleException(Messages.CrewFull);

        _db.CrewMembers.Add(new CrewMember(makerId, userId));
        _db.CrewMembers.Add(new CrewMember(userId, makerId));
    }
}
