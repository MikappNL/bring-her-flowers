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
    DateTime CreatedOn,
    /// <summary>Everyone does it on their own; <see cref="Completions"/> says who did, and <see cref="CompletedBy"/> stays empty.</summary>
    bool EveryoneCompletes,
    List<CompletionResult> Completions,
    /// <summary>The person asking did it: the first one for a quest for one, or they themselves for a quest for everyone.</summary>
    bool DoneByMe,
    /// <summary>Anyone with the link may do it; <see cref="Completions"/> then holds only the crew and the person asking.</summary>
    bool IsPublic,
    /// <summary>How many did it on their own, strangers included.</summary>
    int CompletionCount,
    /// <summary>Ticked off only near the pin, which the phone of whoever does it checks.</summary>
    bool OnlyAtSpot,
    /// <summary>Whose home the quest is at; its pin follows that home.</summary>
    PersonResult? AtHomeOf,
    /// <summary>From when it can be done, in UTC; null from the start.</summary>
    DateTime? StartsOn,
    /// <summary>Until when it can be done, in UTC; null when it never ends.</summary>
    DateTime? EndsOn,
    /// <summary>Who said they are coming to an event, first one first.</summary>
    List<PersonResult> Going,
    /// <summary>The person asking said they are coming.</summary>
    bool GoingByMe);

public sealed record CompletionResult(PersonResult Person, DateTime CompletedOn);

/// <summary>What someone sees of a quest before they join it through its link.</summary>
public sealed record InvitePreview(string Title, QuestKind Kind, int Points, PersonResult Maker, bool IsPublic, DateTime? StartsOn, DateTime? EndsOn);
