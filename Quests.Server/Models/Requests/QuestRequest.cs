using System.ComponentModel.DataAnnotations;
using Quests.Server.Helpers.Localization;
using Quests.Server.Logic.Quests;
using Quests.Server.Models.Enums;

namespace Quests.Server.Models.Requests;

/// <summary>
/// A new quest, or the whole of an existing one when its maker changes it. <see cref="InviteeIds"/> are people from
/// the maker's crew who see it; left out, a change keeps whoever sees it now.
/// </summary>
public sealed record QuestRequest(
    string Title,
    QuestKind Kind,
    string? Description,
    double Latitude,
    double Longitude,
    string? Address,
    int Points,
    IReadOnlyList<Guid>? InviteeIds = null) : IValidatableObject
{
    public IEnumerable<ValidationResult> Validate(ValidationContext validationContext)
    {
        if (!QuestRules.IsValid(this)) yield return new ValidationResult(Messages.QuestInvalid);
    }
}
