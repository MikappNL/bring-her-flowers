namespace Quests.Server.Data.Entities;

/// <summary>
/// One side of a friendship: a friendship is always two rows, one for each person, written and removed together, so
/// "my friends" is a plain lookup on <see cref="UserId"/>.
/// </summary>
public sealed class Friendship : BaseDbContent
{
    public Friendship(Guid userId, Guid friendId)
    {
        UserId = userId;
        FriendId = friendId;
    }

    public Guid UserId { get; private set; }
    public Guid FriendId { get; private set; }
    public User? Friend { get; private set; }
}
