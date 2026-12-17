using Microsoft.EntityFrameworkCore;
using Quests.Server.Data;
using Quests.Server.Data.Entities;
using Quests.Server.Helpers.Exceptions;
using Quests.Server.Helpers.Localization;
using Quests.Server.Logic.Interfaces;
using Quests.Server.Models.Requests;
using Quests.Server.Models.Results;

namespace Quests.Server.Logic.Homes;

/// <summary>
/// Sharing your home with friends and crews. A home nobody sees stays on the phone, so the server only ever holds one
/// that is shared, and forgets it as soon as nobody sees it.
/// </summary>
public sealed class HomeService
{
    private readonly ApplicationDbContext _db;
    private readonly ICurrentUser _currentUser;
    private readonly TimeProvider _time;

    public HomeService(ApplicationDbContext db, ICurrentUser currentUser, TimeProvider time)
    {
        _db = db;
        _currentUser = currentUser;
        _time = time;
    }

    private DateTime Now => _time.GetUtcNow().UtcDateTime;

    public async Task<OwnHomeResult> GetAsync(CancellationToken ct)
    {
        var userId = _currentUser.RequireUserId();
        var home = await _db.Homes.AsNoTracking().Include(h => h.Shares).FirstOrDefaultAsync(h => h.UserId == userId, ct);
        return Own(home);
    }

    /// <summary>Puts the home and who sees it in place of what was there; nobody means the server forgets it.</summary>
    public async Task<OwnHomeResult> SetAsync(HomeRequest request, CancellationToken ct)
    {
        var userId = _currentUser.RequireUserId();
        var shares = request.Shares.DistinctBy(s => (s.FriendId, s.CrewId)).ToList();
        await CheckSharesAsync(userId, shares, ct);

        var home = await _db.Homes.Include(h => h.Shares).FirstOrDefaultAsync(h => h.UserId == userId, ct);
        if (shares.Count == 0)
        {
            if (home is not null) await ForgetAsync(home, ct);
            await _db.SaveChangesAsync(ct);
            return Own(null);
        }

        if (home is null)
        {
            home = new Home(userId);
            _db.Homes.Add(home);
        }
        // A new circle only for a new place: drawing one each time would let someone average the home out.
        if (home.Shares.Count == 0 || home.Latitude != request.Latitude || home.Longitude != request.Longitude)
            home.MoveTo(request.Latitude, request.Longitude, HomeRules.RoughPoint(request.Latitude, request.Longitude));
        home.Checked(Now);

        _db.HomeShares.RemoveRange(home.Shares);
        // Added through the set, not the home's list: a new row with its id already set would otherwise read as an update.
        _db.HomeShares.AddRange(shares.Select(share => new HomeShare(home.Id, share.FriendId, share.CrewId, share.FriendId is not null && share.Exact)));
        var exact = shares.Where(s => s.FriendId is not null && s.Exact).Select(s => s.FriendId!.Value).ToHashSet();
        await HomeQuests.FollowAsync(_db, userId, home, exact, ct);
        await _db.SaveChangesAsync(ct);
        return await GetAsync(ct);
    }

    /// <summary>"Hide from everyone": every share goes, and the server forgets the home; the phone keeps it.</summary>
    public async Task HideAsync(CancellationToken ct)
    {
        var userId = _currentUser.RequireUserId();
        var home = await _db.Homes.Include(h => h.Shares).FirstOrDefaultAsync(h => h.UserId == userId, ct);
        if (home is null) return;
        await ForgetAsync(home, ct);
        await _db.SaveChangesAsync(ct);
    }

    /// <summary>The owner looked and it is still right, so the question waits another while.</summary>
    public async Task CheckedAsync(CancellationToken ct)
    {
        var userId = _currentUser.RequireUserId();
        var home = await _db.Homes.FirstOrDefaultAsync(h => h.UserId == userId, ct);
        if (home is null) return;
        home.Checked(Now);
        await _db.SaveChangesAsync(ct);
    }

    /// <summary>
    /// The homes others share with you: as a friend while you still are one, through a crew while you are both in it,
    /// never from someone who blocked you. Exactly wins over roughly; roughly never carries the home itself.
    /// </summary>
    public async Task<List<SharedHomeResult>> SeenAsync(CancellationToken ct)
    {
        var userId = _currentUser.RequireUserId();
        var friends = _db.Friendships.Where(f => f.UserId == userId).Select(f => f.FriendId);
        var crews = _db.CrewMemberships.Where(m => m.UserId == userId).Select(m => m.CrewId);
        var blockedMe = _db.UserBlocks.Where(b => b.BlockedId == userId).Select(b => b.UserId);

        var seen = await _db.HomeShares.AsNoTracking()
            .Where(s => s.Home!.UserId != userId && !blockedMe.Contains(s.Home.UserId))
            .Where(s => (s.FriendId == userId && friends.Contains(s.Home!.UserId))
                        || (s.CrewId != null && crews.Contains(s.CrewId.Value)
                            && _db.CrewMemberships.Any(m => m.CrewId == s.CrewId && m.UserId == s.Home!.UserId)))
            .Select(s => new { s.HomeId, s.Exact })
            .ToListAsync(ct);
        if (seen.Count == 0) return [];

        var exact = seen.Where(s => s.Exact).Select(s => s.HomeId).ToHashSet();
        var homeIds = seen.Select(s => s.HomeId).Distinct().ToList();
        var homes = await _db.Homes.AsNoTracking()
            .Where(h => homeIds.Contains(h.Id))
            .Join(_db.Users, h => h.UserId, u => u.Id, (h, u) => new { Home = h, Owner = new PersonResult(u.Id, u.Name, u.Colour, u.Emoji) })
            .ToListAsync(ct);

        return homes
            .Select(h => exact.Contains(h.Home.Id)
                ? new SharedHomeResult(h.Owner, true, h.Home.Latitude, h.Home.Longitude, null)
                : new SharedHomeResult(h.Owner, false, h.Home.RoughLatitude, h.Home.RoughLongitude, HomeRules.RoughRadiusMetres))
            .OrderBy(h => h.Owner.Name, StringComparer.Ordinal)
            .ToList();
    }

    private async Task CheckSharesAsync(Guid userId, List<HomeShareRequest> shares, CancellationToken ct)
    {
        // Later joiners see what a crew sees, so a crew only ever gets the circle.
        if (shares.Any(s => s.CrewId is not null && s.Exact)) throw new RuleException(Messages.HomeCrewOnlyRough);

        var friendIds = shares.Where(s => s.FriendId is not null).Select(s => s.FriendId!.Value).ToList();
        var crewIds = shares.Where(s => s.CrewId is not null).Select(s => s.CrewId!.Value).ToList();
        if (await _db.Friendships.CountAsync(f => f.UserId == userId && friendIds.Contains(f.FriendId), ct) != friendIds.Count)
            throw new EntityNotFoundException(Messages.FriendNotFound);
        if (await _db.CrewMemberships.CountAsync(m => m.UserId == userId && crewIds.Contains(m.CrewId), ct) != crewIds.Count)
            throw new EntityNotFoundException(Messages.CrewNotFound);
    }

    private async Task ForgetAsync(Home home, CancellationToken ct)
    {
        _db.HomeShares.RemoveRange(home.Shares);
        _db.Homes.Remove(home);
        await HomeQuests.FollowAsync(_db, home.UserId, null, new HashSet<Guid>(), ct);
    }

    private OwnHomeResult Own(Home? home) =>
        home is null || home.Shares.Count == 0
            ? new OwnHomeResult(null, null, [], false)
            : new OwnHomeResult(
                home.Latitude,
                home.Longitude,
                home.Shares.Select(s => new HomeShareResult(s.FriendId, s.CrewId, s.Exact)).ToList(),
                Now - home.CheckedOn >= HomeRules.AskAgainAfter);
}
