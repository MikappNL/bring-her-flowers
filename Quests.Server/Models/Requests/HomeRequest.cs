using System.ComponentModel.DataAnnotations;
using Quests.Server.Helpers.Localization;

namespace Quests.Server.Models.Requests;

/// <summary>Your home and everyone who sees it, as a whole; no shares means nobody, and the server forgets it.</summary>
public sealed record HomeRequest(double Latitude, double Longitude, List<HomeShareRequest> Shares) : IValidatableObject
{
    public IEnumerable<ValidationResult> Validate(ValidationContext validationContext)
    {
        if (Latitude is < -90 or > 90 || Longitude is < -180 or > 180) yield return new ValidationResult(Messages.HomeInvalid);
        if (Shares.Any(s => (s.FriendId is null) == (s.CrewId is null))) yield return new ValidationResult(Messages.HomeInvalid);
    }
}

/// <summary>A friend or a crew; only a friend can see it exactly.</summary>
public sealed record HomeShareRequest(Guid? FriendId, Guid? CrewId, bool Exact);
