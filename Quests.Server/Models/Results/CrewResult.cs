using Quests.Server.Models.Enums;

namespace Quests.Server.Models.Results;

/// <summary>A crew someone is in, with everyone in it ranked by what they earned there.</summary>
public sealed record CrewResult(Guid Id, string Name, bool IsCaptain, string JoinCode, List<CrewMemberResult> Members, CrewColour Colour, CrewEmblem Emblem);

public sealed record CrewMemberResult(Guid Id, string Name, AvatarColour Colour, string? Emoji, int Points, bool IsCaptain);

/// <summary>What someone sees of a crew before they join it through its link.</summary>
public sealed record CrewInvitePreview(string Name, PersonResult Captain, int MemberCount);
