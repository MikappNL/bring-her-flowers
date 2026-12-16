using System.ComponentModel.DataAnnotations;
using Quests.Server.Data.Entities;
using Quests.Server.Helpers.Localization;

namespace Quests.Server.Models.Requests;

public sealed record AuthenticatorCodeRequest(string Code) : IValidatableObject
{
    public IEnumerable<ValidationResult> Validate(ValidationContext validationContext)
    {
        if (Code is null || Code.Trim().Length != 6 || !Code.Trim().All(char.IsAsciiDigit))
            yield return new ValidationResult(Messages.AuthenticatorWrongCode);
    }
}

/// <summary>The browser's answer (WebAuthn's JSON, passed on unread) with the state the options came with.</summary>
public sealed record PasskeySignInRequest(string State, string CredentialJson) : IValidatableObject
{
    public IEnumerable<ValidationResult> Validate(ValidationContext validationContext)
    {
        if (string.IsNullOrWhiteSpace(State) || string.IsNullOrWhiteSpace(CredentialJson))
            yield return new ValidationResult(Messages.PasskeySignInFailed);
    }
}

public sealed record AddPasskeyRequest(string State, string CredentialJson, string Name) : IValidatableObject
{
    public IEnumerable<ValidationResult> Validate(ValidationContext validationContext)
    {
        if (string.IsNullOrWhiteSpace(State) || string.IsNullOrWhiteSpace(CredentialJson))
            yield return new ValidationResult(Messages.PasskeyAddFailed);
        if (string.IsNullOrWhiteSpace(Name) || Name.Trim().Length > UserPasskey.NameMaxLength)
            yield return new ValidationResult(Messages.PasskeyNameRequired);
    }
}
