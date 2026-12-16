using System.ComponentModel.DataAnnotations;
using Quests.Server.Data.Entities;
using Quests.Server.Helpers.Localization;

namespace Quests.Server.Models.Requests;

public sealed record PushTokenRequest(string Token) : IValidatableObject
{
    public IEnumerable<ValidationResult> Validate(ValidationContext validationContext)
    {
        if (string.IsNullOrWhiteSpace(Token) || Token.Length > Session.PushTokenMaxLength)
            yield return new ValidationResult(Messages.CheckInput);
    }
}
