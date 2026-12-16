using System.ComponentModel.DataAnnotations;
using Quests.Server.Helpers.Localization;
using Quests.Server.Logic.Accounts;

namespace Quests.Server.Models.Requests;

public sealed record EmailRequest(string Email) : IValidatableObject
{
    public IEnumerable<ValidationResult> Validate(ValidationContext validationContext)
    {
        if (EmailCodeRules.CleanEmail(Email) is null) yield return new ValidationResult(Messages.EmailInvalid);
    }
}

public sealed record EmailCodeRequest(string Email, string Code) : IValidatableObject
{
    public IEnumerable<ValidationResult> Validate(ValidationContext validationContext)
    {
        if (EmailCodeRules.CleanEmail(Email) is null) yield return new ValidationResult(Messages.EmailInvalid);
        if (Code is null || Code.Trim().Length != 6 || !Code.Trim().All(char.IsAsciiDigit)) yield return new ValidationResult(Messages.WrongCode);
    }
}
