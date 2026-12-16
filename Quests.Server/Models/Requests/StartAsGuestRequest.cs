using System.ComponentModel.DataAnnotations;
using Quests.Server.Helpers.Localization;
using Quests.Server.Logic.Accounts;
using Quests.Server.Models.Enums;

namespace Quests.Server.Models.Requests;

public sealed record StartAsGuestRequest(string Name, AvatarColour Colour, Language Language) : IValidatableObject
{
    public IEnumerable<ValidationResult> Validate(ValidationContext validationContext)
    {
        if (ProfileRules.CleanName(Name) is null) yield return new ValidationResult(Messages.NameRequired);
    }
}
