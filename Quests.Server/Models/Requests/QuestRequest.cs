using System.ComponentModel.DataAnnotations;
using Quests.Server.Helpers.Localization;
using Quests.Server.Logic.Quests;
using Quests.Server.Models.Enums;

namespace Quests.Server.Models.Requests;

/// <summary>
/// A new quest, or the whole of an existing one when its maker changes it. <see cref="CrewId"/> is the crew it
/// belongs to, fixed once it is made; left out, it goes to the first crew the maker joined (a new one when they have none).
/// It is for the whole crew (<see cref="ForWholeCrew"/>) or for <see cref="InviteeIds"/> from it; left out, a change
/// keeps whoever sees it now. <see cref="EveryoneCompletes"/> and <see cref="IsPublic"/> count only for a new quest.
/// </summary>
public sealed record QuestRequest(
    string Title,
    QuestKind Kind,
    string? Description,
    double Latitude,
    double Longitude,
    string? Address,
    int Points,
    IReadOnlyList<Guid>? InviteeIds = null,
    Guid? CrewId = null,
    bool? ForWholeCrew = null,
    bool EveryoneCompletes = false,
    bool IsPublic = false,
    // Left out by an app from before the switch, which then keeps what the maker chose.
    bool? OnlyAtSpot = null,
    // A friend's home the maker sees exactly: the quest goes on it, for people who see it too. Counts only for a new quest.
    Guid? AtHomeOf = null,
    // Left out by an app from before the times, which then keeps the ones the quest has; both null for no times.
    QuestTimes? Times = null) : IValidatableObject
{
    public IEnumerable<ValidationResult> Validate(ValidationContext validationContext)
    {
        if (!QuestRules.IsValid(this)) yield return new ValidationResult(Messages.QuestInvalid);
    }
}

/// <summary>When a quest can be done: from <see cref="StartsOn"/>, until <see cref="EndsOn"/>; either may be left empty.</summary>
public sealed record QuestTimes(DateTime? StartsOn, DateTime? EndsOn);
