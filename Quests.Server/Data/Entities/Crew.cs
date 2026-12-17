using Quests.Server.Logic.Quests;
using Quests.Server.Models.Enums;

namespace Quests.Server.Data.Entities;

/// <summary>
/// A group of people who send each other quests, with a name and a link to join. Someone can be in several crews;
/// every quest belongs to one of them.
/// </summary>
public sealed class Crew : BaseDbContent
{
    public const int NameMaxLength = 30;

    public Crew(string name, Guid captainId, CrewColour colour, CrewEmblem emblem)
    {
        Name = name;
        CaptainId = captainId;
        Colour = colour;
        Emblem = emblem;
        JoinCode = ShareCodes.New();
    }

    public string Name { get; private set; }

    /// <summary>Who renames the crew and may take someone out of it; passes to the longest member when they leave.</summary>
    public Guid CaptainId { get; private set; }

    /// <summary>The secret in the crew's link (<c>/c/{code}</c>): whoever opens it may join.</summary>
    public string JoinCode { get; private set; }

    /// <summary>Its colour on its quests and its card; chosen by the captain.</summary>
    public CrewColour Colour { get; private set; }

    /// <summary>Its sign next to its quests on the map; chosen by the captain.</summary>
    public CrewEmblem Emblem { get; private set; }

    public List<CrewMembership> Members { get; private set; } = [];

    public void Rename(string name)
    {
        Name = name;
        MarkUpdated();
    }

    public void SetLook(CrewColour colour, CrewEmblem emblem)
    {
        Colour = colour;
        Emblem = emblem;
        MarkUpdated();
    }

    public void SetCaptain(Guid userId)
    {
        CaptainId = userId;
        MarkUpdated();
    }
}
