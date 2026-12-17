namespace Quests.Server.Data.Entities;

/// <summary>
/// Someone asked someone from a shared crew to be friends. A "no" keeps the row for a while, so asking again stays
/// quiet instead of nagging (<see cref="Logic.Friends.FriendRules.AskAgainAfter"/>).
/// </summary>
public sealed class FriendRequest : BaseDbContent
{
    public FriendRequest(Guid fromId, Guid toId, DateTime askedOn)
    {
        FromId = fromId;
        ToId = toId;
        AskedOn = askedOn;
    }

    public Guid FromId { get; private set; }
    public User? From { get; private set; }
    public Guid ToId { get; private set; }

    /// <summary>From the app's clock rather than <see cref="BaseDbContent.CreatedOn"/>, so the daily cap can be tested.</summary>
    public DateTime AskedOn { get; private set; }

    public DateTime? DeclinedOn { get; private set; }

    public void Decline(DateTime now)
    {
        DeclinedOn = now;
        MarkUpdated();
    }

    public void AskAgain(DateTime now)
    {
        AskedOn = now;
        DeclinedOn = null;
        MarkUpdated();
    }
}
