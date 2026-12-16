using System.ComponentModel.DataAnnotations;
using Quests.Server.Helpers.Localization;
using Quests.Server.Logic.Quests;

namespace Quests.Server.Models.Requests;

public sealed record CrewRequest(string Name) : IValidatableObject
{
    public IEnumerable<ValidationResult> Validate(ValidationContext validationContext)
    {
        if (CrewRules.CleanName(Name) is null) yield return new ValidationResult(Messages.CrewNameRequired);
    }
}
