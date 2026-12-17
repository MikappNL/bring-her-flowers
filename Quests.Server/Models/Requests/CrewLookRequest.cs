using System.ComponentModel.DataAnnotations;
using Quests.Server.Helpers.Localization;
using Quests.Server.Models.Enums;

namespace Quests.Server.Models.Requests;

public sealed record CrewLookRequest(CrewColour Colour, CrewEmblem Emblem) : IValidatableObject
{
    public IEnumerable<ValidationResult> Validate(ValidationContext validationContext)
    {
        // JSON may carry an enum as a number, which binds to values that do not exist.
        if (!Enum.IsDefined(Colour) || !Enum.IsDefined(Emblem)) yield return new ValidationResult(Messages.CrewLookUnknown);
    }
}
