namespace Quests.Server.Data.Entities;

/// <summary>Someone the maker lets see a quest.</summary>
public sealed class QuestInvitee : BaseDbContent
{
    public QuestInvitee(Guid questId, Guid userId)
    {
        QuestId = questId;
        UserId = userId;
    }

    public Guid QuestId { get; private set; }
    public Guid UserId { get; private set; }
    public User? User { get; private set; }
}
