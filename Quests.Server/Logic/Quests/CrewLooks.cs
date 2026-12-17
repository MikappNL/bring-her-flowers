using Microsoft.EntityFrameworkCore;
using Quests.Server.Data;
using Quests.Server.Models.Enums;

namespace Quests.Server.Logic.Quests;

public static class CrewLooks
{
    /// <summary>
    /// A colour and an emblem for someone's new crew that none of their other crews has yet, so their quests tell the
    /// crews apart on the map from the start; the captain can pick others.
    /// </summary>
    public static async Task<(CrewColour Colour, CrewEmblem Emblem)> FreshAsync(ApplicationDbContext db, Guid userId, CancellationToken ct)
    {
        var taken = await db.CrewMemberships
            .Where(m => m.UserId == userId)
            .Select(m => db.Crews.Where(c => c.Id == m.CrewId).Select(c => new { c.Colour, c.Emblem }).Single())
            .ToListAsync(ct);
        return (Fresh(taken.Select(t => t.Colour)), Fresh(taken.Select(t => t.Emblem)));
    }

    // The first one nobody has, or else the one used least: more crews than colours share them evenly.
    private static T Fresh<T>(IEnumerable<T> taken) where T : struct, Enum
    {
        var counts = taken.CountBy(value => value).ToDictionary();
        return Enum.GetValues<T>().MinBy(value => counts.GetValueOrDefault(value));
    }
}
