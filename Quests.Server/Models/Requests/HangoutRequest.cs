using System.ComponentModel.DataAnnotations;
using Quests.Server.Helpers.Localization;

namespace Quests.Server.Models.Requests;

/// <summary>Where a crew's hangout stands; only its captain puts it there.</summary>
public sealed record HangoutRequest(double Latitude, double Longitude) : IValidatableObject
{
    public IEnumerable<ValidationResult> Validate(ValidationContext validationContext)
    {
        // Asked as "inside" rather than "outside", since NaN is neither and has to be refused too.
        if (Latitude is not (>= -90 and <= 90) || Longitude is not (>= -180 and <= 180)) yield return new ValidationResult(Messages.HangoutInvalid);
    }
}
