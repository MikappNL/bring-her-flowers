namespace Quests.Server.Data.Entities;

/// <summary>
/// Someone in a person's crew: the people they can send quests to. A crew is mutual, so joining stores a row each
/// way, and each person reads their crew with one simple query.
/// </summary>
public sealed class CrewMember : BaseDbContent
{
    public CrewMember(Guid userId, Guid memberId)
    {
        UserId = userId;
        MemberId = memberId;
    }

    public Guid UserId { get; private set; }
    public Guid MemberId { get; private set; }
    public User? Member { get; private set; }
}
