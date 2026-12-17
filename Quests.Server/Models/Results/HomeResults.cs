namespace Quests.Server.Models.Results;

/// <summary>
/// Your own home as the server knows it: only while someone sees it, so without shares the place is empty.
/// <see cref="AskAgain"/> is true once it has been shared a long time without a look.
/// </summary>
public sealed record OwnHomeResult(double? Latitude, double? Longitude, List<HomeShareResult> Shares, bool AskAgain);

public sealed record HomeShareResult(Guid? FriendId, Guid? CrewId, bool Exact);

/// <summary>
/// Someone else's home you may see. Seen roughly, the place is the middle of a circle of <see cref="RadiusMetres"/>,
/// never the home itself.
/// </summary>
public sealed record SharedHomeResult(PersonResult Owner, bool Exact, double Latitude, double Longitude, int? RadiusMetres);
