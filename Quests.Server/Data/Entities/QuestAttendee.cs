namespace Quests.Server.Data.Entities;

/// <summary>
/// Someone who said "Ik ben erbij" on an event: a quest with a start that everyone does on their own. It earns
/// nothing; it tells the maker and the others who is coming.
/// </summary>
public sealed class QuestAttendee : BaseDbContent
{
    public QuestAttendee(Guid questId, Guid userId)
    {
        QuestId = questId;
        UserId = userId;
    }

    public Guid QuestId { get; private set; }
    public Guid UserId { get; private set; }
    public User? User { get; private set; }
}
