using System.ComponentModel.DataAnnotations;
using Quests.Server.Helpers.Localization;
using Quests.Server.Logic.Quests;
using Quests.Server.Models.Enums;

namespace Quests.Server.Models.Requests;

/// <summary>A new quest, or the whole of an existing one when its maker changes it.</summary>
public sealed record QuestRequest(
    string Title,
    QuestKind Kind,
    string? Description,
    double Latitude,
    double Longitude,
    string? Address,
    int Points) : IValidatableObject
{
    public IEnumerable<ValidationResult> Validate(ValidationContext validationContext)
    {
        if (!QuestRules.IsValid(this)) yield return new ValidationResult(Messages.QuestInvalid);
    }
}
