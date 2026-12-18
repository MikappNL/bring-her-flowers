using Microsoft.EntityFrameworkCore;
using Quests.Server.Data;
using Quests.Server.Data.Entities;
using Quests.Server.Logic.Homes;
using Quests.Server.Helpers;
using Quests.Server.Helpers.Exceptions;
using Quests.Server.Helpers.Localization;
using Quests.Server.Logic.Email;
using Quests.Server.Logic.Push;
using Quests.Server.Logic.Interfaces;
using Quests.Server.Models.Enums;
using Quests.Server.Models.Requests;
using Quests.Server.Models.Results;

namespace Quests.Server.Logic.Quests;

public sealed class QuestService
{
    private readonly ApplicationDbContext _db;
    private readonly ICurrentUser _currentUser;
    private readonly TimeProvider _time;
    private readonly MailQueue _mail;
    private readonly PushQueue _push;
    private readonly AppOptions _app;

    public QuestService(ApplicationDbContext db, ICurrentUser currentUser, TimeProvider time, MailQueue mail, PushQueue push, AppOptions app)
    {
        _db = db;
        _currentUser = currentUser;
        _time = time;
        _mail = mail;
        _push = push;
        _app = app;
    }

    /// <summary>Every quest the person may see, newest first.</summary>
    public async Task<List<QuestResult>> ListAsync(CancellationToken ct)
    {
        var userId = _currentUser.RequireUserId();
        var now = Now;
        // A quest that ran out stays with its maker and with whoever it is done for; for everyone else it is over.
        var visible = Visible(userId).AsNoTracking()
            .Where(q => q.MakerId == userId
                        || q.EndsOn == null
                        || q.EndsOn > now
                        || (q.EveryoneCompletes ? q.Completions.Any(c => c.UserId == userId) : q.CompletedById != null))
            .OrderByDescending(q => q.CreatedOn);
        return await Project(visible, userId).ToListAsync(ct);
    }

    public async Task<QuestResult> CreateAsync(QuestRequest request, CancellationToken ct)
    {
        var userId = _currentUser.RequireUserId();
        var now = Now;
        if (await _db.Quests.CountAsync(q => q.MakerId == userId && q.CompletedById == null && (q.EndsOn == null || q.EndsOn > now), ct) >= QuestRules.MaxOpenPerMaker)
            throw new RuleException(Messages.TooManyOpenQuests);

        var crewId = request.CrewId is { } chosen ? await RequireCrewAsync(chosen, userId, ct) : await OwnCrewAsync(userId, ct);
        var quest = new Quest(userId, crewId, request.ForWholeCrew ?? false, QuestRules.Clean(request), request.EveryoneCompletes, request.IsPublic, request.OnlyAtSpot ?? false);
        if (request.Times is { } times) SetTimes(quest, times);
        _db.Quests.Add(quest);
        if (!quest.ForWholeCrew && request.InviteeIds is not null) await SetInviteesAsync(quest, request.InviteeIds, userId, ct);
        var seeing = await SeeingAsync(quest, userId, ct);
        if (request.AtHomeOf is { } ownerId)
        {
            var home = await HomeQuests.RequireHomeAsync(_db, ownerId, userId, ct);
            quest.PutAtHome(ownerId, home.Latitude, home.Longitude);
            await HomeQuests.CheckWhoSeesAsync(_db, quest, seeing, ct);
        }
        await _db.SaveChangesAsync(ct);
        await MailAsync(quest, seeing, userId, ct);
        return await GetAsync(quest.Id, userId, ct);
    }

    public async Task<QuestResult> UpdateAsync(Guid questId, QuestRequest request, CancellationToken ct)
    {
        var userId = _currentUser.RequireUserId();
        var quest = await RequireOwnAsync(questId, userId, ct);
        var seeingBefore = await SeeingAsync(quest, userId, ct);

        quest.Update(QuestRules.Clean(request));
        if (request.OnlyAtSpot is { } onlyAtSpot) quest.SetOnlyAtSpot(onlyAtSpot);
        if (request.Times is { } times) SetTimes(quest, times);
        // A public quest stays for the whole crew, and its invitees are the strangers who scanned it.
        if (!quest.IsPublic) await SetWhoSeesAsync(quest, request, userId, ct);
        var seeingAfter = await SeeingAsync(quest, userId, ct);
        // Someone who no longer sees the quest is no longer coming to it either.
        _db.QuestAttendees.RemoveRange(await _db.QuestAttendees.Where(a => a.QuestId == quest.Id && !seeingAfter.Contains(a.UserId)).ToListAsync(ct));
        if (quest.AtHomeOfId is { } ownerId)
        {
            // Whatever place the app sends, the pin stays on the home.
            var home = await HomeQuests.RequireHomeAsync(_db, ownerId, userId, ct);
            quest.MoveTo(home.Latitude, home.Longitude);
            await HomeQuests.CheckWhoSeesAsync(_db, quest, seeingAfter, ct);
        }

        await _db.SaveChangesAsync(ct);
        await MailAsync(quest, seeingAfter.Except(seeingBefore).ToList(), userId, ct);
        return await GetAsync(quest.Id, userId, ct);
    }

    /// <summary>
    /// An end that has passed is a slip, so it is refused; a quest that already ran out keeps its end while the maker
    /// changes something else.
    /// </summary>
    private void SetTimes(Quest quest, QuestTimes times)
    {
        var endsOn = QuestRules.Utc(times.EndsOn);
        if (endsOn is { } end && end != quest.EndsOn && end <= Now) throw new RuleException(Messages.QuestEndPassed);
        quest.SetTimes(QuestRules.Utc(times.StartsOn), endsOn);
    }

    private DateTime Now => _time.GetUtcNow().UtcDateTime;

    private async Task SetWhoSeesAsync(Quest quest, QuestRequest request, Guid userId, CancellationToken ct)
    {
        if (request.ForWholeCrew is { } wholeCrew) quest.SetForWholeCrew(wholeCrew);
        // For the whole crew nobody needs an invitation; kept ones would show again if it went back to a few people.
        if (quest.ForWholeCrew) _db.QuestInvitees.RemoveRange(quest.Invitees);
        else if (request.InviteeIds is not null) await SetInviteesAsync(quest, request.InviteeIds, userId, ct);
    }

    /// <summary>
    /// The first invitee to do it earns the points and it is done for everyone who sees it; a quest everyone does on
    /// their own gives each of them the points once.
    /// </summary>
    public async Task<QuestResult> CompleteAsync(Guid questId, CancellationToken ct)
    {
        var userId = _currentUser.RequireUserId();
        var quest = await Visible(userId).SingleOrDefaultAsync(q => q.Id == questId, ct)
            ?? throw new EntityNotFoundException(Messages.QuestNotFound);
        if (quest.MakerId == userId) throw new RuleException(Messages.OwnQuest);
        if (!quest.HasStarted(Now)) throw new RuleException(Messages.QuestNotStarted);
        if (quest.HasEnded(Now)) throw new RuleException(Messages.QuestEnded);

        int points;
        if (quest.EveryoneCompletes)
        {
            if (await _db.QuestCompletions.AnyAsync(c => c.QuestId == questId && c.UserId == userId, ct))
                throw new RuleException(Messages.AlreadyDoneByYou);
            _db.QuestCompletions.Add(new QuestCompletion(questId, userId, quest.Points));
            points = quest.Points;
        }
        else
        {
            if (quest.IsCompleted) throw new RuleException(Messages.AlreadyCompleted);
            quest.Complete(userId, Now);
            points = quest.AwardedPoints!.Value;
        }

        await AddPointsAsync(quest.CrewId, userId, points, ct);
        await _db.SaveChangesAsync(ct);
        await PushCompletedAsync(quest, userId, ct);
        return await GetAsync(quest.Id, userId, ct);
    }

    /// <summary>"Ik ben erbij": someone who sees an event says they are coming, until it starts.</summary>
    public async Task<QuestResult> GoAsync(Guid questId, CancellationToken ct)
    {
        var userId = _currentUser.RequireUserId();
        var quest = await Visible(userId).SingleOrDefaultAsync(q => q.Id == questId, ct)
            ?? throw new EntityNotFoundException(Messages.QuestNotFound);
        if (quest.MakerId == userId) throw new RuleException(Messages.OwnEvent);
        if (!quest.IsEvent) throw new RuleException(Messages.NotAnEvent);
        if (quest.HasStarted(Now)) throw new RuleException(Messages.EventStarted);

        if (!await _db.QuestAttendees.AnyAsync(a => a.QuestId == questId && a.UserId == userId, ct))
        {
            _db.QuestAttendees.Add(new QuestAttendee(questId, userId));
            await _db.SaveChangesAsync(ct);
        }
        return await GetAsync(questId, userId, ct);
    }

    /// <summary>"Toch niet": taking it back is always fine, and nobody is told.</summary>
    public async Task<QuestResult> NotGoingAsync(Guid questId, CancellationToken ct)
    {
        var userId = _currentUser.RequireUserId();
        if (!await Visible(userId).AnyAsync(q => q.Id == questId, ct)) throw new EntityNotFoundException(Messages.QuestNotFound);
        _db.QuestAttendees.RemoveRange(await _db.QuestAttendees.Where(a => a.QuestId == questId && a.UserId == userId).ToListAsync(ct));
        await _db.SaveChangesAsync(ct);
        return await GetAsync(questId, userId, ct);
    }

    /// <summary>The maker opens a done quest again, for a quest that was not really done; the points go back.</summary>
    public async Task<QuestResult> ReopenAsync(Guid questId, CancellationToken ct)
    {
        var userId = _currentUser.RequireUserId();
        var quest = await RequireOwnAsync(questId, userId, ct);
        if (quest.CompletedById is { } completerId)
        {
            await AddPointsAsync(quest.CrewId, completerId, -quest.AwardedPoints!.Value, ct);
            quest.Reopen();
        }
        foreach (var completion in await _db.QuestCompletions.Where(c => c.QuestId == questId).ToListAsync(ct))
        {
            await AddPointsAsync(quest.CrewId, completion.UserId, -completion.AwardedPoints, ct);
            _db.QuestCompletions.Remove(completion);
        }
        await _db.SaveChangesAsync(ct);
        return await GetAsync(quest.Id, userId, ct);
    }

    private async Task AddPointsAsync(Guid crewId, Guid userId, int points, CancellationToken ct)
    {
        var user = await _db.Users.SingleAsync(u => u.Id == userId, ct);
        user.AddPoints(points);
        // Someone who left the crew since took nothing with them there, so there is nothing to take back.
        var membership = await _db.CrewMemberships.SingleOrDefaultAsync(m => m.CrewId == crewId && m.UserId == userId, ct);
        membership?.AddPoints(points);
    }

    public async Task DeleteAsync(Guid questId, CancellationToken ct)
    {
        var userId = _currentUser.RequireUserId();
        var quest = await RequireOwnAsync(questId, userId, ct);
        _db.QuestCompletions.RemoveRange(await _db.QuestCompletions.Where(c => c.QuestId == questId).ToListAsync(ct));
        _db.QuestAttendees.RemoveRange(await _db.QuestAttendees.Where(a => a.QuestId == questId).ToListAsync(ct));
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

    /// <summary>The maker, everyone invited, and for a quest for the whole crew everyone in it.</summary>
    private IQueryable<Quest> Visible(Guid userId) =>
        _db.Quests.Where(q => q.MakerId == userId
                              || q.Invitees.Any(i => i.UserId == userId)
                              || (q.ForWholeCrew && _db.CrewMemberships.Any(m => m.CrewId == q.CrewId && m.UserId == userId)));

    private async Task<Guid> RequireCrewAsync(Guid crewId, Guid userId, CancellationToken ct) =>
        await _db.CrewMemberships.AnyAsync(m => m.CrewId == crewId && m.UserId == userId, ct)
            ? crewId
            : throw new EntityNotFoundException(Messages.CrewNotFound);

    /// <summary>
    /// The first crew someone joined, which is where their people were before there were several crews, or a new one
    /// named after them: whoever makes their first quest gets a crew to invite people into.
    /// </summary>
    private async Task<Guid> OwnCrewAsync(Guid userId, CancellationToken ct)
    {
        var own = await _db.CrewMemberships
            .Where(m => m.UserId == userId)
            .OrderBy(m => m.CreatedOn)
            .Select(m => (Guid?)m.CrewId)
            .FirstOrDefaultAsync(ct);
        if (own is { } id) return id;

        var name = await _db.Users.Where(u => u.Id == userId).Select(u => u.Name).SingleAsync(ct);
        var (colour, emblem) = await CrewLooks.FreshAsync(_db, userId, ct);
        var crew = new Crew(CrewRules.DefaultName(name), userId, colour, emblem);
        _db.Crews.Add(crew);
        _db.CrewMemberships.Add(new CrewMembership(crew.Id, userId));
        return crew.Id;
    }

    private async Task SetInviteesAsync(Quest quest, IReadOnlyList<Guid> inviteeIds, Guid userId, CancellationToken ct)
    {
        var wanted = inviteeIds.Distinct().Where(id => id != userId).ToList();
        var inCrew = await _db.CrewMemberships.CountAsync(m => m.CrewId == quest.CrewId && wanted.Contains(m.UserId), ct);
        if (inCrew != wanted.Count) throw new RuleException(Messages.NotInCrew);

        _db.QuestInvitees.RemoveRange(quest.Invitees.Where(i => !wanted.Contains(i.UserId)));
        foreach (var id in wanted.Where(id => quest.Invitees.All(i => i.UserId != id)))
            _db.QuestInvitees.Add(new QuestInvitee(quest.Id, id));
    }

    /// <summary>Who besides the maker sees the quest as it is about to be saved.</summary>
    private async Task<List<Guid>> SeeingAsync(Quest quest, Guid makerId, CancellationToken ct)
    {
        if (!quest.ForWholeCrew)
        {
            // The invitations as they will be saved: the loaded ones are tracked too, so the tracker has them all.
            return _db.ChangeTracker.Entries<QuestInvitee>()
                .Where(e => e.Entity.QuestId == quest.Id && e.State != EntityState.Deleted)
                .Select(e => e.Entity.UserId)
                .ToList();
        }
        return await _db.CrewMemberships
            .Where(m => m.CrewId == quest.CrewId && m.UserId != makerId)
            .Select(m => m.UserId)
            .ToListAsync(ct);
    }

    /// <summary>A mail to each new viewer with an address who has not turned it off; it goes after the save.</summary>
    private async Task MailAsync(Quest quest, List<Guid> userIds, Guid makerId, CancellationToken ct)
    {
        if (userIds.Count == 0) return;
        var makerName = await _db.Users.Where(u => u.Id == makerId).Select(u => u.Name).SingleAsync(ct);
        var recipients = await _db.Users.AsNoTracking()
            .Where(u => userIds.Contains(u.Id) && u.Email != null && u.EmailOnNewQuest)
            .Select(u => new { u.Email, u.Language })
            .ToListAsync(ct);
        foreach (var recipient in recipients)
            _mail.Add(QuestMail.For(recipient.Email!, recipient.Language, makerName, quest, _app.FrontendUrl));

        // Notifications need no address: whoever has the app gets one on each phone they are signed in on.
        var phones = await PhonesAsync(userIds, ct);
        foreach (var (language, tokens) in phones.Values)
            _push.Add(QuestPush.NewQuest(tokens, language, makerName, quest));
    }

    /// <summary>The maker hears it on their phones when someone does their quest.</summary>
    private async Task PushCompletedAsync(Quest quest, Guid completerId, CancellationToken ct)
    {
        var phones = await PhonesAsync([quest.MakerId], ct);
        if (!phones.TryGetValue(quest.MakerId, out var maker)) return;
        var completerName = await _db.Users.Where(u => u.Id == completerId).Select(u => u.Name).SingleAsync(ct);
        _push.Add(QuestPush.Completed(maker.Tokens, maker.Language, completerName, quest));
    }

    private Task<Dictionary<Guid, (Language Language, List<string> Tokens)>> PhonesAsync(List<Guid> userIds, CancellationToken ct) =>
        PushDevices.PhonesAsync(_db, userIds, _time.GetUtcNow().UtcDateTime, ct);

    internal async Task<QuestResult> GetAsync(Guid questId, Guid userId, CancellationToken ct) =>
        await Project(_db.Quests.AsNoTracking().Where(q => q.Id == questId), userId).SingleAsync(ct);

    // Split, because invitees, completions and attendees in one query come back as their product per quest: one quest
    // for a crew of 50 that all went and all did it took GET /quests 3.2 s and the API to 500 MB; split, 12 ms and 193 MB.
    private static IQueryable<QuestResult> Project(IQueryable<Quest> quests, Guid userId) =>
        quests.AsSplitQuery().Select(q => new QuestResult(
            q.Id,
            q.Title,
            q.Kind,
            q.Description,
            q.Latitude,
            q.Longitude,
            q.Address,
            q.Points,
            new PersonResult(q.Maker!.Id, q.Maker.Name, q.Maker.Colour, q.Maker.Emoji),
            q.CrewId,
            q.ForWholeCrew,
            q.MakerId == userId,
            q.MakerId == userId ? q.ShareCode : null,
            q.Invitees
                .Where(_ => !q.IsPublic)
                .OrderBy(i => i.CreatedOn)
                .Select(i => new PersonResult(i.User!.Id, i.User.Name, i.User.Colour, i.User.Emoji))
                .ToList(),
            q.CompletedBy == null ? null : new PersonResult(q.CompletedBy.Id, q.CompletedBy.Name, q.CompletedBy.Colour, q.CompletedBy.Emoji),
            q.CompletedOn,
            q.CreatedOn,
            q.EveryoneCompletes,
            q.Completions
                .Where(c => !q.IsPublic || c.UserId == userId || q.Crew!.Members.Any(m => m.UserId == c.UserId))
                .OrderBy(c => c.CreatedOn)
                .Select(c => new CompletionResult(new PersonResult(c.User!.Id, c.User.Name, c.User.Colour, c.User.Emoji), c.CreatedOn))
                .ToList(),
            q.CompletedById == userId || q.Completions.Any(c => c.UserId == userId),
            q.IsPublic,
            q.Completions.Count,
            q.OnlyAtSpot,
            q.AtHomeOf == null ? null : new PersonResult(q.AtHomeOf.Id, q.AtHomeOf.Name, q.AtHomeOf.Colour, q.AtHomeOf.Emoji),
            q.StartsOn,
            q.EndsOn,
            q.Attendees
                .OrderBy(a => a.CreatedOn)
                .Select(a => new PersonResult(a.User!.Id, a.User.Name, a.User.Colour, a.User.Emoji))
                .ToList(),
            q.Attendees.Any(a => a.UserId == userId)));
}
