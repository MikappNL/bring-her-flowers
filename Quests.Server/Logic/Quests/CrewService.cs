using Microsoft.EntityFrameworkCore;
using Quests.Server.Data;
using Quests.Server.Data.Entities;
using Quests.Server.Helpers.Exceptions;
using Quests.Server.Helpers.Localization;
using Quests.Server.Logic.Interfaces;
using Quests.Server.Models.Requests;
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

    /// <summary>Every crew the person is in, oldest first, each with its members by points.</summary>
    public async Task<List<CrewResult>> ListAsync(CancellationToken ct)
    {
        var userId = _currentUser.RequireUserId();
        return await Project(_db.Crews.AsNoTracking().Where(c => c.Members.Any(m => m.UserId == userId)), userId)
            .ToListAsync(ct);
    }

    public async Task<CrewResult> CreateAsync(CrewRequest request, CancellationToken ct)
    {
        var userId = _currentUser.RequireUserId();
        if (await _db.CrewMemberships.CountAsync(m => m.UserId == userId, ct) >= CrewRules.MaxCrewsPerPerson)
            throw new RuleException(Messages.TooManyCrews);

        var (colour, emblem) = await CrewLooks.FreshAsync(_db, userId, ct);
        var crew = new Crew(CrewRules.CleanName(request.Name)!, userId, colour, emblem);
        _db.Crews.Add(crew);
        _db.CrewMemberships.Add(new CrewMembership(crew.Id, userId));
        await _db.SaveChangesAsync(ct);
        return await GetAsync(crew.Id, userId, ct);
    }

    public async Task<CrewResult> RenameAsync(Guid crewId, CrewRequest request, CancellationToken ct)
    {
        var userId = _currentUser.RequireUserId();
        var crew = await RequireMemberAsync(crewId, userId, ct);
        if (crew.CaptainId != userId) throw new ForbiddenException(Messages.OnlyCaptain);

        crew.Rename(CrewRules.CleanName(request.Name)!);
        await _db.SaveChangesAsync(ct);
        return await GetAsync(crew.Id, userId, ct);
    }

    public async Task<CrewResult> SetLookAsync(Guid crewId, CrewLookRequest request, CancellationToken ct)
    {
        var userId = _currentUser.RequireUserId();
        var crew = await RequireMemberAsync(crewId, userId, ct);
        if (crew.CaptainId != userId) throw new ForbiddenException(Messages.OnlyCaptain);

        crew.SetLook(request.Colour, request.Emblem);
        await _db.SaveChangesAsync(ct);
        return await GetAsync(crew.Id, userId, ct);
    }

    public async Task<CrewResult> SetHangoutAsync(Guid crewId, HangoutRequest request, CancellationToken ct)
    {
        var userId = _currentUser.RequireUserId();
        var crew = await RequireCaptainAsync(crewId, userId, ct);
        crew.SetHangout(request.Latitude, request.Longitude);
        await _db.SaveChangesAsync(ct);
        return await GetAsync(crew.Id, userId, ct);
    }

    public async Task RemoveHangoutAsync(Guid crewId, CancellationToken ct)
    {
        var userId = _currentUser.RequireUserId();
        var crew = await RequireCaptainAsync(crewId, userId, ct);
        crew.RemoveHangout();
        await _db.SaveChangesAsync(ct);
    }

    /// <summary>Anyone leaves a crew; only its captain takes someone else out.</summary>
    public async Task RemoveMemberAsync(Guid crewId, Guid memberId, CancellationToken ct)
    {
        var userId = _currentUser.RequireUserId();
        var crew = await RequireMemberAsync(crewId, userId, ct);
        if (memberId != userId && crew.CaptainId != userId) throw new ForbiddenException(Messages.OnlyCaptain);
        if (!await _db.CrewMemberships.AnyAsync(m => m.CrewId == crewId && m.UserId == memberId, ct))
            throw new EntityNotFoundException(Messages.CrewNotFound);

        await CrewMembers.LeaveAsync(_db, crew, memberId, ct);
        if (memberId != userId) _db.CrewRemovals.Add(new CrewRemoval(crewId, memberId));
        await _db.SaveChangesAsync(ct);
    }

    public async Task<CrewInvitePreview> PreviewAsync(string code, CancellationToken ct) =>
        await _db.Crews.AsNoTracking()
            .Where(c => c.JoinCode == code)
            .Select(c => new CrewInvitePreview(
                c.Name,
                _db.Users.Where(u => u.Id == c.CaptainId).Select(u => new PersonResult(u.Id, u.Name, u.Colour, u.Emoji)).Single(),
                c.Members.Count))
            .SingleOrDefaultAsync(ct)
        ?? throw new EntityNotFoundException(Messages.CrewNotFound);

    public async Task<CrewResult> JoinAsync(string code, CancellationToken ct)
    {
        var userId = _currentUser.RequireUserId();
        var crew = await _db.Crews.SingleOrDefaultAsync(c => c.JoinCode == code, ct)
                   ?? throw new EntityNotFoundException(Messages.CrewNotFound);
        if (await CrewMembers.WasTakenOutAsync(_db, crew.Id, userId, ct)) throw new EntityNotFoundException(Messages.CrewNotFound);
        await CrewMembers.JoinAsync(_db, crew, userId, ct);
        await _db.SaveChangesAsync(ct);
        return await GetAsync(crew.Id, userId, ct);
    }

    private async Task<Crew> RequireMemberAsync(Guid crewId, Guid userId, CancellationToken ct) =>
        await _db.Crews.SingleOrDefaultAsync(c => c.Id == crewId && c.Members.Any(m => m.UserId == userId), ct)
        ?? throw new EntityNotFoundException(Messages.CrewNotFound);

    private async Task<Crew> RequireCaptainAsync(Guid crewId, Guid userId, CancellationToken ct)
    {
        var crew = await RequireMemberAsync(crewId, userId, ct);
        return crew.CaptainId == userId ? crew : throw new ForbiddenException(Messages.OnlyCaptain);
    }

    internal async Task<CrewResult> GetAsync(Guid crewId, Guid userId, CancellationToken ct) =>
        await Project(_db.Crews.AsNoTracking().Where(c => c.Id == crewId), userId).SingleAsync(ct);

    private static IQueryable<CrewResult> Project(IQueryable<Crew> crews, Guid userId) =>
        crews
            .OrderBy(c => c.CreatedOn)
            .Select(c => new CrewResult(
                c.Id,
                c.Name,
                c.CaptainId == userId,
                c.JoinCode,
                c.Members
                    .OrderByDescending(m => m.Points)
                    .ThenBy(m => m.User!.Name)
                    .Select(m => new CrewMemberResult(m.User!.Id, m.User.Name, m.User.Colour, m.User.Emoji, m.Points, m.UserId == c.CaptainId))
                    .ToList(),
                c.Colour,
                c.Emblem,
                c.HangoutLatitude == null ? null : new HangoutResult(c.HangoutLatitude.Value, c.HangoutLongitude!.Value)));
}
