using Microsoft.EntityFrameworkCore;
using Quests.Server.Data;
using Quests.Server.Logic.Homes;
using Quests.Server.Logic.Interfaces;
using Quests.Server.Logic.Quests;
using Quests.Server.Models.Requests;
using Quests.Server.Models.Results;

namespace Quests.Server.Logic.Accounts;

public sealed class MeService
{
    private readonly ApplicationDbContext _db;
    private readonly ICurrentUser _currentUser;

    public MeService(ApplicationDbContext db, ICurrentUser currentUser)
    {
        _db = db;
        _currentUser = currentUser;
    }

    public async Task<MeResult> GetAsync(CancellationToken ct)
    {
        var userId = _currentUser.RequireUserId();
        var user = await _db.Users.AsNoTracking().SingleOrDefaultAsync(u => u.Id == userId, ct)
                   ?? throw new UnauthorizedAccessException(Helpers.Localization.Messages.SignedOut);
        return MeResult.From(user);
    }

    public async Task<MeResult> UpdateAsync(UpdateMeRequest request, CancellationToken ct)
    {
        var userId = _currentUser.RequireUserId();
        var user = await _db.Users.SingleOrDefaultAsync(u => u.Id == userId, ct)
                   ?? throw new UnauthorizedAccessException(Helpers.Localization.Messages.SignedOut);

        if (request.Name is not null) user.Rename(ProfileRules.CleanName(request.Name)!);
        if (request.Colour is not null || request.SetEmoji)
        {
            var emoji = user.Emoji;
            if (request.SetEmoji) ProfileRules.TryCleanEmoji(request.Emoji, out emoji);
            user.SetLook(request.Colour ?? user.Colour, emoji);
        }
        if (request.Language is { } language) user.SetLanguage(language);
        if (request.HideCompleted is { } hide) user.SetHideCompleted(hide);
        if (request.EmailOnNewQuest is { } mail) user.SetEmailOnNewQuest(mail);

        await _db.SaveChangesAsync(ct);
        return MeResult.From(user);
    }

    /// <summary>
    /// Removes the account and everything it made, and takes it out of every crew. Points others earned on its quests stay theirs; a quest of
    /// someone else that it completed opens again. Removed one by one rather than by the database's cascades, so the
    /// rules hold the same in tests.
    /// </summary>
    public async Task DeleteAsync(CancellationToken ct)
    {
        var userId = _currentUser.RequireUserId();
        var user = await _db.Users.SingleOrDefaultAsync(u => u.Id == userId, ct)
                   ?? throw new UnauthorizedAccessException(Helpers.Localization.Messages.SignedOut);

        _db.Sessions.RemoveRange(await _db.Sessions.Where(s => s.UserId == userId).ToListAsync(ct));
        _db.LoginCodes.RemoveRange(await _db.LoginCodes.Where(c => c.UserId == userId).ToListAsync(ct));
        _db.UserPasskeys.RemoveRange(await _db.UserPasskeys.Where(p => p.UserId == userId).ToListAsync(ct));
        _db.Friendships.RemoveRange(await _db.Friendships.Where(f => f.UserId == userId || f.FriendId == userId).ToListAsync(ct));
        _db.FriendRequests.RemoveRange(await _db.FriendRequests.Where(r => r.FromId == userId || r.ToId == userId).ToListAsync(ct));
        _db.FriendLinks.RemoveRange(await _db.FriendLinks.Where(l => l.OwnerId == userId).ToListAsync(ct));
        _db.UserBlocks.RemoveRange(await _db.UserBlocks.Where(b => b.UserId == userId || b.BlockedId == userId).ToListAsync(ct));
        await HomeShares.UnshareAsync(_db, _db.HomeShares.Where(h => h.FriendId == userId || h.Home!.UserId == userId), ct);
        foreach (var crew in await _db.Crews.Where(c => c.Members.Any(m => m.UserId == userId)).ToListAsync(ct))
            await CrewMembers.LeaveAsync(_db, crew, userId, ct);
        _db.CrewRemovals.RemoveRange(await _db.CrewRemovals.Where(r => r.UserId == userId).ToListAsync(ct));
        _db.QuestInvitees.RemoveRange(await _db.QuestInvitees
            .Where(i => i.UserId == userId || _db.Quests.Any(q => q.Id == i.QuestId && q.MakerId == userId))
            .ToListAsync(ct));
        _db.QuestCompletions.RemoveRange(await _db.QuestCompletions
            .Where(c => c.UserId == userId || _db.Quests.Any(q => q.Id == c.QuestId && q.MakerId == userId))
            .ToListAsync(ct));
        _db.QuestAttendees.RemoveRange(await _db.QuestAttendees
            .Where(a => a.UserId == userId || _db.Quests.Any(q => q.Id == a.QuestId && q.MakerId == userId))
            .ToListAsync(ct));
        _db.Quests.RemoveRange(await _db.Quests.Where(q => q.MakerId == userId).ToListAsync(ct));
        foreach (var done in await _db.Quests.Where(q => q.CompletedById == userId && q.MakerId != userId).ToListAsync(ct))
            done.Reopen();
        _db.Users.Remove(user);
        await _db.SaveChangesAsync(ct);
    }
}
