using Microsoft.EntityFrameworkCore;
using Quests.Server.Data;
using Quests.Server.Data.Entities;
using Quests.Server.Helpers.Exceptions;
using Quests.Server.Helpers.Localization;
using Quests.Server.Logic.Homes;
using Quests.Server.Logic.Interfaces;
using Quests.Server.Models.Results;

namespace Quests.Server.Logic.Quests;

/// <summary>
/// A quest's link: whoever opens it sees what it is, and joining adds them to the quest and its crew (a public quest's
/// only to the quest).
/// </summary>
public sealed class InviteService
{
    private readonly ApplicationDbContext _db;
    private readonly ICurrentUser _currentUser;
    private readonly QuestService _quests;
    private readonly TimeProvider _time;

    public InviteService(ApplicationDbContext db, ICurrentUser currentUser, QuestService quests, TimeProvider time)
    {
        _db = db;
        _currentUser = currentUser;
        _quests = quests;
        _time = time;
    }

    public async Task<InvitePreview> PreviewAsync(string code, CancellationToken ct) =>
        await _db.Quests.AsNoTracking()
            .Where(q => q.ShareCode == code)
            .Select(q => new InvitePreview(
                q.Title,
                q.Kind,
                q.Points,
                new PersonResult(q.Maker!.Id, q.Maker.Name, q.Maker.Colour, q.Maker.Emoji),
                q.IsPublic,
                q.StartsOn,
                q.EndsOn))
            .SingleOrDefaultAsync(ct)
        ?? throw new EntityNotFoundException(Messages.QuestNotFound);

    public async Task<QuestResult> JoinAsync(string code, CancellationToken ct)
    {
        var userId = _currentUser.RequireUserId();
        var quest = await _db.Quests.Include(q => q.Crew).SingleOrDefaultAsync(q => q.ShareCode == code, ct)
            ?? throw new EntityNotFoundException(Messages.QuestNotFound);
        if (await CrewMembers.WasTakenOutAsync(_db, quest.CrewId, userId, ct)) throw new EntityNotFoundException(Messages.QuestNotFound);

        // A poster still on a wall after the party: there is nothing left to join.
        if (quest.MakerId != userId && quest.HasEnded(_time.GetUtcNow().UtcDateTime)) throw new RuleException(Messages.QuestEnded);

        // A home stays with who sees it exactly, so the link of a quest there is no way in for anyone else.
        if (quest.AtHomeOfId is { } ownerId && userId != quest.MakerId && userId != ownerId
            && !(await HomeQuests.ExactViewersAsync(_db, ownerId, ct)).Contains(userId))
            throw new RuleException(Messages.HomeQuestOnlyForWhoSees);

        if (quest.IsPublic)
        {
            // A stranger from a poster gets the quest only: the crew and its people stay the maker's own.
            var sees = await _db.CrewMemberships.AnyAsync(m => m.CrewId == quest.CrewId && m.UserId == userId, ct)
                       || await _db.QuestInvitees.AnyAsync(i => i.QuestId == quest.Id && i.UserId == userId, ct);
            if (!sees)
            {
                _db.QuestInvitees.Add(new QuestInvitee(quest.Id, userId));
                await _db.SaveChangesAsync(ct);
            }
        }
        else if (quest.MakerId != userId)
        {
            await CrewMembers.JoinAsync(_db, quest.Crew!, userId, ct);
            if (!quest.ForWholeCrew && !await _db.QuestInvitees.AnyAsync(i => i.QuestId == quest.Id && i.UserId == userId, ct))
                _db.QuestInvitees.Add(new QuestInvitee(quest.Id, userId));
            await _db.SaveChangesAsync(ct);
        }

        return await _quests.GetAsync(quest.Id, userId, ct);
    }
}
