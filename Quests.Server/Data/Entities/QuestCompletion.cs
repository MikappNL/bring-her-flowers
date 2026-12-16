namespace Quests.Server.Data.Entities;

/// <summary>
/// One person who did a quest that everyone does on their own (<see cref="Quest.EveryoneCompletes"/>). A quest for one
/// keeps its single <see cref="Quest.CompletedById"/> instead.
/// </summary>
public sealed class QuestCompletion : BaseDbContent
{
    public QuestCompletion(Guid questId, Guid userId, int awardedPoints)
    {
        QuestId = questId;
        UserId = userId;
        AwardedPoints = awardedPoints;
    }

    public Guid QuestId { get; private set; }
    public Guid UserId { get; private set; }
    public User? User { get; private set; }

    /// <summary>The reward when it was done, so a later change of reward never changes what was earned.</summary>
    public int AwardedPoints { get; private set; }
}
