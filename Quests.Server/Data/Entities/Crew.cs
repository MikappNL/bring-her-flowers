using Quests.Server.Logic.Quests;

namespace Quests.Server.Data.Entities;

/// <summary>
/// A group of people who send each other quests, with a name and a link to join. Someone can be in several crews;
/// every quest belongs to one of them.
/// </summary>
public sealed class Crew : BaseDbContent
{
    public const int NameMaxLength = 30;

    public Crew(string name, Guid captainId)
    {
        Name = name;
        CaptainId = captainId;
        JoinCode = ShareCodes.New();
    }

    public string Name { get; private set; }

    /// <summary>Who renames the crew and may take someone out of it; passes to the longest member when they leave.</summary>
    public Guid CaptainId { get; private set; }

    /// <summary>The secret in the crew's link (<c>/c/{code}</c>): whoever opens it may join.</summary>
    public string JoinCode { get; private set; }

    public List<CrewMembership> Members { get; private set; } = [];

    public void Rename(string name)
    {
        Name = name;
        MarkUpdated();
    }

    public void SetCaptain(Guid userId)
    {
        CaptainId = userId;
        MarkUpdated();
    }
}
