using Quests.Server.Models.Enums;

namespace Quests.Server.Models.Results;

public sealed record PersonResult(Guid Id, string Name, AvatarColour Colour, string? Emoji);

public sealed record QuestResult(
    Guid Id,
    string Title,
    QuestKind Kind,
    string? Description,
    double Latitude,
    double Longitude,
    string? Address,
    int Points,
    PersonResult Maker,
    Guid CrewId,
    /// <summary>Everyone in the crew sees it; <see cref="Invitees"/> is then empty.</summary>
    bool ForWholeCrew,
    bool IsMine,
    /// <summary>Only for the maker: the code in the quest's link.</summary>
    string? ShareCode,
    List<PersonResult> Invitees,
    PersonResult? CompletedBy,
    DateTime? CompletedOn,
    DateTime CreatedOn);

/// <summary>What someone sees of a quest before they join it through its link.</summary>
public sealed record InvitePreview(string Title, QuestKind Kind, int Points, PersonResult Maker);
