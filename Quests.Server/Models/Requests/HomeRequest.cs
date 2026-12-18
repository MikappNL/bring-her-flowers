using System.ComponentModel.DataAnnotations;
using Quests.Server.Helpers.Localization;

namespace Quests.Server.Models.Requests;

/// <summary>Your home and everyone who sees it, as a whole; no shares means nobody, and the server forgets it.</summary>
public sealed record HomeRequest(double Latitude, double Longitude, List<HomeShareRequest> Shares) : IValidatableObject
{
    public IEnumerable<ValidationResult> Validate(ValidationContext validationContext)
    {
        // Asked as "inside" rather than "outside", since NaN is neither and has to be refused too.
        if (Latitude is not (>= -90 and <= 90) || Longitude is not (>= -180 and <= 180)) yield return new ValidationResult(Messages.HomeInvalid);
        // A body without the list, or with an empty entry, reads as null whatever the type says; nobody seeing it is an empty list.
        if (Shares is null || Shares.Any(s => s is null || (s.FriendId is null) == (s.CrewId is null)))
            yield return new ValidationResult(Messages.HomeInvalid);
    }
}

/// <summary>A friend or a crew; only a friend can see it exactly.</summary>
public sealed record HomeShareRequest(Guid? FriendId, Guid? CrewId, bool Exact);
