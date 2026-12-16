using Microsoft.EntityFrameworkCore;
using Quests.Server.Data;
using Quests.Server.Logic.Interfaces;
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

        await _db.SaveChangesAsync(ct);
        return MeResult.From(user);
    }
}
