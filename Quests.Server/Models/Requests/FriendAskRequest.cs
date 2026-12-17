using System.ComponentModel.DataAnnotations;
using Quests.Server.Helpers.Localization;

namespace Quests.Server.Models.Requests;

/// <summary>Someone from a crew you share, asked to be friends.</summary>
public sealed record FriendAskRequest(Guid UserId) : IValidatableObject
{
    public IEnumerable<ValidationResult> Validate(ValidationContext validationContext)
    {
        if (UserId == Guid.Empty) yield return new ValidationResult(Messages.PersonNotFound);
    }
}
