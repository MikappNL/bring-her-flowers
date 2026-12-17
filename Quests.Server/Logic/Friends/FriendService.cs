using Microsoft.EntityFrameworkCore;
using Quests.Server.Data;
using Quests.Server.Data.Entities;
using Quests.Server.Helpers.Exceptions;
using Quests.Server.Helpers.Localization;
using Quests.Server.Logic.Homes;
using Quests.Server.Logic.Interfaces;
using Quests.Server.Logic.Push;
using Quests.Server.Logic.Quests;
using Quests.Server.Models.Requests;
using Quests.Server.Models.Results;

namespace Quests.Server.Logic.Friends;

/// <summary>
/// Friends: always both ways, through a one-time link or a yes to a request from a crew you share. Removing and
/// blocking are silent, so nobody learns of it at a moment that could be unsafe.
/// </summary>
public sealed class FriendService
{
    private readonly ApplicationDbContext _db;
    private readonly ICurrentUser _currentUser;
    private readonly TimeProvider _time;
    private readonly PushQueue _push;
    private readonly CrewService _crews;

    public FriendService(ApplicationDbContext db, ICurrentUser currentUser, TimeProvider time, PushQueue push, CrewService crews)
    {
        _db = db;
        _currentUser = currentUser;
        _time = time;
        _push = push;
        _crews = crews;
    }

    private DateTime Now => _time.GetUtcNow().UtcDateTime;

    public async Task<FriendsResult> ListAsync(CancellationToken ct)
    {
        var userId = _currentUser.RequireUserId();

        var friends = await _db.Friendships.AsNoTracking()
            .Where(f => f.UserId == userId)
            .OrderBy(f => f.Friend!.Name)
            .Select(f => new FriendResult(f.Friend!.Id, f.Friend.Name, f.Friend.Colour, f.Friend.Emoji, f.Friend.Points))
            .ToListAsync(ct);

        var requests = await _db.FriendRequests.AsNoTracking()
            .Where(r => r.ToId == userId && r.DeclinedOn == null)
            .OrderByDescending(r => r.AskedOn)
            .Select(r => new FriendRequestResult(
                r.Id,
                new PersonResult(r.From!.Id, r.From.Name, r.From.Colour, r.From.Emoji),
                _db.Crews
                    .Where(c => c.Members.Any(m => m.UserId == r.FromId) && c.Members.Any(m => m.UserId == userId))
                    .OrderBy(c => c.CreatedOn)
                    .Select(c => c.Name)
                    .FirstOrDefault()))
            .ToListAsync(ct);

        // A "no" is never shown to whoever asked: their request simply stays asked.
        var asked = await _db.FriendRequests.AsNoTracking()
            .Where(r => r.FromId == userId)
            .Select(r => r.ToId)
            .ToListAsync(ct);

        var blocked = await _db.UserBlocks.AsNoTracking()
            .Where(b => b.UserId == userId)
            .OrderBy(b => b.Blocked!.Name)
            .Select(b => new PersonResult(b.Blocked!.Id, b.Blocked.Name, b.Blocked.Colour, b.Blocked.Emoji))
            .ToListAsync(ct);

        return new FriendsResult(friends, requests, asked, blocked);
    }

    public async Task<FriendLinkResult> CreateLinkAsync(CancellationToken ct)
    {
        var userId = _currentUser.RequireUserId();
        var now = Now;
        // Links that ran out are no use to anyone, so making a new one tidies them away.
        _db.FriendLinks.RemoveRange(await _db.FriendLinks.Where(l => l.OwnerId == userId && l.ExpiresOn <= now).ToListAsync(ct));
        var link = new FriendLink(userId, now + FriendRules.LinkLifetime);
        _db.FriendLinks.Add(link);
        await _db.SaveChangesAsync(ct);
        return new FriendLinkResult(link.Code, link.ExpiresOn);
    }

    public async Task<FriendLinkPreview> PreviewLinkAsync(string code, CancellationToken ct)
    {
        var now = Now;
        return await _db.FriendLinks.AsNoTracking()
                   .Where(l => l.Code == code && l.ExpiresOn > now)
                   .Select(l => new FriendLinkPreview(_db.Users
                       .Where(u => u.Id == l.OwnerId)
                       .Select(u => new PersonResult(u.Id, u.Name, u.Colour, u.Emoji))
                       .Single()))
                   .SingleOrDefaultAsync(ct)
               ?? throw new EntityNotFoundException(Messages.FriendLinkNotFound);
    }

    public async Task<FriendResult> AcceptLinkAsync(string code, CancellationToken ct)
    {
        var userId = _currentUser.RequireUserId();
        var now = Now;
        var link = await _db.FriendLinks.SingleOrDefaultAsync(l => l.Code == code && l.ExpiresOn > now, ct)
                   ?? throw new EntityNotFoundException(Messages.FriendLinkNotFound);
        if (link.OwnerId == userId) throw new RuleException(Messages.OwnFriendLink);
        // A block either way looks like a link that stopped working, so nobody learns they were blocked.
        if (await BlockedAsync(userId, link.OwnerId, ct)) throw new EntityNotFoundException(Messages.FriendLinkNotFound);

        await BefriendAsync(userId, link.OwnerId, ct);
        _db.FriendLinks.Remove(link);
        await _db.SaveChangesAsync(ct);
        return await FriendAsync(link.OwnerId, ct);
    }

    /// <summary>
    /// Asks someone from a crew you share. Asking again after a recent "no", or someone who blocked you, looks the same
    /// to the asker, but nothing reaches the other side.
    /// </summary>
    public async Task AskAsync(FriendAskRequest request, CancellationToken ct)
    {
        var userId = _currentUser.RequireUserId();
        var otherId = request.UserId;
        if (otherId == userId || !await ShareCrewAsync(userId, otherId, ct)) throw new EntityNotFoundException(Messages.PersonNotFound);
        if (await AreFriendsAsync(userId, otherId, ct)) return;

        var now = Now;
        var theirs = await _db.FriendRequests.SingleOrDefaultAsync(r => r.FromId == otherId && r.ToId == userId && r.DeclinedOn == null, ct);
        if (theirs is not null)
        {
            await BefriendAsync(userId, otherId, ct);
            await _db.SaveChangesAsync(ct);
            return;
        }

        var dayAgo = now.AddDays(-1);
        if (await _db.FriendRequests.CountAsync(r => r.FromId == userId && r.AskedOn > dayAgo, ct) >= FriendRules.MaxAsksPerDay)
            throw new RuleException(Messages.TooManyAsks);
        if (await _db.UserBlocks.AnyAsync(b => b.UserId == otherId && b.BlockedId == userId, ct)) return;

        var mine = await _db.FriendRequests.SingleOrDefaultAsync(r => r.FromId == userId && r.ToId == otherId, ct);
        if (mine is null)
        {
            _db.FriendRequests.Add(new FriendRequest(userId, otherId, now));
        }
        else
        {
            if (mine.DeclinedOn is null || mine.DeclinedOn > now - FriendRules.AskAgainAfter) return;
            mine.AskAgain(now);
        }
        await _db.SaveChangesAsync(ct);

        var phones = await PushDevices.PhonesAsync(_db, [otherId], now, ct);
        if (phones.TryGetValue(otherId, out var other))
        {
            var name = await _db.Users.Where(u => u.Id == userId).Select(u => u.Name).SingleAsync(ct);
            _push.Add(FriendPush.Asked(other.Tokens, other.Language, name));
        }
    }

    public async Task<FriendResult> AcceptAsync(Guid requestId, CancellationToken ct)
    {
        var userId = _currentUser.RequireUserId();
        var request = await OpenRequestAsync(requestId, userId, ct);
        await BefriendAsync(userId, request.FromId, ct);
        await _db.SaveChangesAsync(ct);
        return await FriendAsync(request.FromId, ct);
    }

    public async Task DeclineAsync(Guid requestId, CancellationToken ct)
    {
        var userId = _currentUser.RequireUserId();
        var request = await OpenRequestAsync(requestId, userId, ct);
        request.Decline(Now);
        await _db.SaveChangesAsync(ct);
    }

    public async Task RemoveAsync(Guid friendId, CancellationToken ct)
    {
        var userId = _currentUser.RequireUserId();
        if (!await AreFriendsAsync(userId, friendId, ct)) throw new EntityNotFoundException(Messages.FriendNotFound);
        await UnfriendAsync(userId, friendId, ct);
        await _db.SaveChangesAsync(ct);
    }

    /// <summary>Only someone you met in the app (a friend, a crew mate, or who asked you) can be blocked.</summary>
    public async Task BlockAsync(Guid otherId, CancellationToken ct)
    {
        var userId = _currentUser.RequireUserId();
        var met = otherId != userId && (
            await AreFriendsAsync(userId, otherId, ct)
            || await ShareCrewAsync(userId, otherId, ct)
            || await _db.FriendRequests.AnyAsync(r => r.FromId == otherId && r.ToId == userId, ct));
        if (!met) throw new EntityNotFoundException(Messages.PersonNotFound);
        if (await _db.UserBlocks.AnyAsync(b => b.UserId == userId && b.BlockedId == otherId, ct)) return;

        await UnfriendAsync(userId, otherId, ct);
        _db.FriendRequests.RemoveRange(await _db.FriendRequests
            .Where(r => (r.FromId == userId && r.ToId == otherId) || (r.FromId == otherId && r.ToId == userId))
            .ToListAsync(ct));
        _db.UserBlocks.Add(new UserBlock(userId, otherId));
        await _db.SaveChangesAsync(ct);
    }

    public async Task UnblockAsync(Guid otherId, CancellationToken ct)
    {
        var userId = _currentUser.RequireUserId();
        _db.UserBlocks.RemoveRange(await _db.UserBlocks.Where(b => b.UserId == userId && b.BlockedId == otherId).ToListAsync(ct));
        await _db.SaveChangesAsync(ct);
    }

    /// <summary>
    /// The crew a quest for a friend goes in: the smallest one you share, or else a new crew for the two of you. Being
    /// friends is the yes to that crew, so the friend needs no link.
    /// </summary>
    public async Task<CrewResult> CrewForAsync(Guid friendId, CancellationToken ct)
    {
        var userId = _currentUser.RequireUserId();
        if (!await AreFriendsAsync(userId, friendId, ct)) throw new EntityNotFoundException(Messages.FriendNotFound);

        var shared = await _db.Crews
            .Where(c => c.Members.Any(m => m.UserId == userId) && c.Members.Any(m => m.UserId == friendId))
            .OrderBy(c => c.Members.Count)
            .ThenBy(c => c.CreatedOn)
            .Select(c => (Guid?)c.Id)
            .FirstOrDefaultAsync(ct);
        if (shared is not null) return await _crews.GetAsync(shared.Value, userId, ct);

        if (await _db.CrewMemberships.CountAsync(m => m.UserId == userId, ct) >= CrewRules.MaxCrewsPerPerson
            || await _db.CrewMemberships.CountAsync(m => m.UserId == friendId, ct) >= CrewRules.MaxCrewsPerPerson)
            throw new RuleException(Messages.FriendCrewFull);

        var names = await _db.Users.Where(u => u.Id == userId || u.Id == friendId).ToDictionaryAsync(u => u.Id, u => u.Name, ct);
        var (colour, emblem) = await CrewLooks.FreshAsync(_db, userId, ct);
        var crew = new Crew(DuoName(names[userId], names[friendId]), userId, colour, emblem);
        _db.Crews.Add(crew);
        _db.CrewMemberships.AddRange(new CrewMembership(crew.Id, userId), new CrewMembership(crew.Id, friendId));
        await _db.SaveChangesAsync(ct);
        return await _crews.GetAsync(crew.Id, userId, ct);
    }

    /// <summary>Mirrors <c>duoCrewName</c> in the web app, which names the crew "Invite someone" makes.</summary>
    private static string DuoName(string me, string other)
    {
        var name = $"{me.Trim()} & {other.Trim()}";
        return name.Length <= Crew.NameMaxLength ? name : name[..Crew.NameMaxLength].TrimEnd();
    }

    /// <summary>Makes two people friends, with any requests between them done; the caller saves.</summary>
    private async Task BefriendAsync(Guid userId, Guid otherId, CancellationToken ct)
    {
        _db.FriendRequests.RemoveRange(await _db.FriendRequests
            .Where(r => (r.FromId == userId && r.ToId == otherId) || (r.FromId == otherId && r.ToId == userId))
            .ToListAsync(ct));
        if (await AreFriendsAsync(userId, otherId, ct)) return;
        if (await _db.Friendships.CountAsync(f => f.UserId == userId, ct) >= FriendRules.MaxFriends
            || await _db.Friendships.CountAsync(f => f.UserId == otherId, ct) >= FriendRules.MaxFriends)
            throw new RuleException(Messages.TooManyFriends);
        _db.Friendships.AddRange(new Friendship(userId, otherId), new Friendship(otherId, userId));
    }

    /// <summary>Also takes each other's home away at once, as a friend was who saw it.</summary>
    private async Task UnfriendAsync(Guid userId, Guid otherId, CancellationToken ct)
    {
        _db.Friendships.RemoveRange(await _db.Friendships
            .Where(f => (f.UserId == userId && f.FriendId == otherId) || (f.UserId == otherId && f.FriendId == userId))
            .ToListAsync(ct));
        await HomeShares.BetweenAsync(_db, userId, otherId, ct);
    }

    private Task<bool> AreFriendsAsync(Guid userId, Guid otherId, CancellationToken ct) =>
        _db.Friendships.AnyAsync(f => f.UserId == userId && f.FriendId == otherId, ct);

    private Task<bool> ShareCrewAsync(Guid userId, Guid otherId, CancellationToken ct) =>
        _db.CrewMemberships.AnyAsync(m => m.UserId == userId
            && _db.CrewMemberships.Any(o => o.CrewId == m.CrewId && o.UserId == otherId), ct);

    private Task<bool> BlockedAsync(Guid userId, Guid otherId, CancellationToken ct) =>
        _db.UserBlocks.AnyAsync(b => (b.UserId == userId && b.BlockedId == otherId) || (b.UserId == otherId && b.BlockedId == userId), ct);

    private async Task<FriendRequest> OpenRequestAsync(Guid requestId, Guid userId, CancellationToken ct) =>
        await _db.FriendRequests.SingleOrDefaultAsync(r => r.Id == requestId && r.ToId == userId && r.DeclinedOn == null, ct)
        ?? throw new EntityNotFoundException(Messages.FriendRequestNotFound);

    private async Task<FriendResult> FriendAsync(Guid friendId, CancellationToken ct) =>
        await _db.Users.AsNoTracking()
            .Where(u => u.Id == friendId)
            .Select(u => new FriendResult(u.Id, u.Name, u.Colour, u.Emoji, u.Points))
            .SingleAsync(ct);
}
