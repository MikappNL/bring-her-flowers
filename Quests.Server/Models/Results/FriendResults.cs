using Quests.Server.Models.Enums;

namespace Quests.Server.Models.Results;

/// <summary>Everything on the Friends tab: friends by name, who asked you, whom you asked, and whom you blocked.</summary>
public sealed record FriendsResult(List<FriendResult> Friends, List<FriendRequestResult> Requests, List<Guid> Asked, List<PersonResult> Blocked);

public sealed record FriendResult(Guid Id, string Name, AvatarColour Colour, string? Emoji, int Points);

/// <summary>Someone who asked; <see cref="CrewName"/> is a crew you share, so you know where they come from.</summary>
public sealed record FriendRequestResult(Guid Id, PersonResult From, string? CrewName);

public sealed record FriendLinkResult(string Code, DateTime ExpiresOn);

/// <summary>What someone sees of a friend link before saying yes, also before they have a name in the app.</summary>
public sealed record FriendLinkPreview(PersonResult From);
