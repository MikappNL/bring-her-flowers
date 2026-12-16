using Microsoft.EntityFrameworkCore;
using Quests.Server.Data;
using Quests.Server.Data.Entities;
using Quests.Server.Helpers.Exceptions;
using Quests.Server.Helpers.Localization;
using Quests.Server.Logic.Interfaces;
using Quests.Server.Models.Requests;
using Quests.Server.Models.Results;

namespace Quests.Server.Logic.Quests;

public sealed class QuestService
{
    private readonly ApplicationDbContext _db;
    private readonly ICurrentUser _currentUser;

    public QuestService(ApplicationDbContext db, ICurrentUser currentUser)
    {
        _db = db;
        _currentUser = currentUser;
    }

    /// <summary>Every quest the person may see, newest first.</summary>
    public async Task<List<QuestResult>> ListAsync(CancellationToken ct)
    {
        var userId = _currentUser.RequireUserId();
        var visible = _db.Quests.AsNoTracking()
            .Where(q => q.MakerId == userId || q.Invitees.Any(i => i.UserId == userId))
            .OrderByDescending(q => q.CreatedOn);
        return await Project(visible, userId).ToListAsync(ct);
    }

    public async Task<QuestResult> CreateAsync(QuestRequest request, CancellationToken ct)
    {
        var userId = _currentUser.RequireUserId();
        if (await _db.Quests.CountAsync(q => q.MakerId == userId, ct) >= QuestRules.MaxOpenPerMaker)
            throw new RuleException(Messages.TooManyOpenQuests);

        var quest = new Quest(userId, QuestRules.Clean(request));
        _db.Quests.Add(quest);
        if (request.InviteeIds is not null) await SetInviteesAsync(quest, request.InviteeIds, userId, ct);
        await _db.SaveChangesAsync(ct);
        return await GetAsync(quest.Id, userId, ct);
    }

    public async Task<QuestResult> UpdateAsync(Guid questId, QuestRequest request, CancellationToken ct)
    {
        var userId = _currentUser.RequireUserId();
        var quest = await RequireOwnAsync(questId, userId, ct);
        quest.Update(QuestRules.Clean(request));
        if (request.InviteeIds is not null) await SetInviteesAsync(quest, request.InviteeIds, userId, ct);
        await _db.SaveChangesAsync(ct);
        return await GetAsync(quest.Id, userId, ct);
    }

    public async Task DeleteAsync(Guid questId, CancellationToken ct)
    {
        var userId = _currentUser.RequireUserId();
        var quest = await RequireOwnAsync(questId, userId, ct);
        _db.Quests.Remove(quest);
        await _db.SaveChangesAsync(ct);
    }

    private async Task<Quest> RequireOwnAsync(Guid questId, Guid userId, CancellationToken ct)
    {
        var quest = await _db.Quests.Include(q => q.Invitees).SingleOrDefaultAsync(q => q.Id == questId, ct);
        // Someone else's quest answers as missing, so its existence does not leak.
        if (quest is null || quest.MakerId != userId) throw new EntityNotFoundException(Messages.QuestNotFound);
        return quest;
    }

    private async Task SetInviteesAsync(Quest quest, IReadOnlyList<Guid> inviteeIds, Guid userId, CancellationToken ct)
    {
        var wanted = inviteeIds.Distinct().ToList();
        var inCrew = await _db.CrewMembers.CountAsync(m => m.UserId == userId && wanted.Contains(m.MemberId), ct);
        if (inCrew != wanted.Count) throw new RuleException(Messages.NotInCrew);

        _db.QuestInvitees.RemoveRange(quest.Invitees.Where(i => !wanted.Contains(i.UserId)));
        foreach (var id in wanted.Where(id => quest.Invitees.All(i => i.UserId != id)))
            _db.QuestInvitees.Add(new QuestInvitee(quest.Id, id));
    }

    internal async Task<QuestResult> GetAsync(Guid questId, Guid userId, CancellationToken ct) =>
        await Project(_db.Quests.AsNoTracking().Where(q => q.Id == questId), userId).SingleAsync(ct);

    private static IQueryable<QuestResult> Project(IQueryable<Quest> quests, Guid userId) =>
        quests.Select(q => new QuestResult(
            q.Id,
            q.Title,
            q.Kind,
            q.Description,
            q.Latitude,
            q.Longitude,
            q.Address,
            q.Points,
            new PersonResult(q.Maker!.Id, q.Maker.Name, q.Maker.Colour, q.Maker.Emoji),
            q.MakerId == userId,
            q.MakerId == userId ? q.ShareCode : null,
            q.Invitees
                .OrderBy(i => i.CreatedOn)
                .Select(i => new PersonResult(i.User!.Id, i.User.Name, i.User.Colour, i.User.Emoji))
                .ToList(),
            q.CreatedOn));
}
