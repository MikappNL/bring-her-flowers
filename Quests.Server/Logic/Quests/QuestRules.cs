using Quests.Server.Data.Entities;
using Quests.Server.Models.Requests;

namespace Quests.Server.Logic.Quests;

public static class QuestRules
{
    /// <summary>The rewards a maker picks from: fixed steps keep a point worth something, and nobody has to think of a number.</summary>
    public static readonly int[] Points = [10, 25, 50, 100];

    /// <summary>Well above anyone's real use; a runaway script stops here.</summary>
    public const int MaxOpenPerMaker = 100;

    public static QuestDetails Clean(QuestRequest request) => new(
        request.Title.Trim(),
        request.Kind,
        string.IsNullOrWhiteSpace(request.Description) ? null : request.Description.Trim(),
        request.Latitude,
        request.Longitude,
        string.IsNullOrWhiteSpace(request.Address) ? null : request.Address.Trim(),
        request.Points);

    // A body without a title reads as null, whatever the type says.
    public static bool IsValid(QuestRequest request) =>
        request.Title?.Trim().Length is > 0 and <= Quest.TitleMaxLength
        && (request.Description?.Trim().Length ?? 0) <= Quest.DescriptionMaxLength
        && (request.Address?.Trim().Length ?? 0) <= Quest.AddressMaxLength
        && request.Latitude is >= -90 and <= 90
        && request.Longitude is >= -180 and <= 180
        && Points.Contains(request.Points)
        && Enum.IsDefined(request.Kind)
        && (request.InviteeIds?.Count ?? 0) <= CrewRules.MaxMembers
        && (request.Times is not { StartsOn: { } start, EndsOn: { } end } || Utc(end) > Utc(start));

    /// <summary>
    /// A moment from the app in UTC. JSON with a zone already is; one without is taken as UTC, since the app always
    /// sends the zone and the database only stores UTC.
    /// </summary>
    public static DateTime Utc(DateTime moment) => moment.Kind switch
    {
        DateTimeKind.Utc => moment,
        DateTimeKind.Local => moment.ToUniversalTime(),
        _ => DateTime.SpecifyKind(moment, DateTimeKind.Utc),
    };

    public static DateTime? Utc(DateTime? moment) => moment is { } value ? Utc(value) : null;
}
