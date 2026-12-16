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
    bool IsMine,
    DateTime CreatedOn);
