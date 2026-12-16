namespace Quests.Server.Data.Entities;

/// <summary>Someone in a crew, with what they earned there: the crew's leaderboard.</summary>
public sealed class CrewMembership : BaseDbContent
{
    public CrewMembership(Guid crewId, Guid userId)
    {
        CrewId = crewId;
        UserId = userId;
    }

    public Guid CrewId { get; private set; }
    public Guid UserId { get; private set; }
    public User? User { get; private set; }

    /// <summary>Earned on this crew's quests; like <see cref="User.Points"/> a sum, so removing a done quest keeps them.</summary>
    public int Points { get; private set; }

    public void AddPoints(int points)
    {
        Points += points;
        MarkUpdated();
    }
}
