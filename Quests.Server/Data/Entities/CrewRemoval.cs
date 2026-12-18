namespace Quests.Server.Data.Entities;

/// <summary>
/// Someone a crew's captain took out: the crew's links, and the links of its quests, no longer let them back in.
/// They are never told; leaving on your own leaves no such row.
/// </summary>
public sealed class CrewRemoval : BaseDbContent
{
    public CrewRemoval(Guid crewId, Guid userId)
    {
        CrewId = crewId;
        UserId = userId;
    }

    public Guid CrewId { get; private set; }
    public Guid UserId { get; private set; }
}
