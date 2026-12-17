using System.ComponentModel.DataAnnotations;
using Quests.Server.Helpers.Localization;

namespace Quests.Server.Models.Requests;

/// <summary>Where a crew's hangout stands; only its captain puts it there.</summary>
public sealed record HangoutRequest(double Latitude, double Longitude) : IValidatableObject
{
    public IEnumerable<ValidationResult> Validate(ValidationContext validationContext)
    {
        if (Latitude is < -90 or > 90 || Longitude is < -180 or > 180) yield return new ValidationResult(Messages.HangoutInvalid);
    }
}
