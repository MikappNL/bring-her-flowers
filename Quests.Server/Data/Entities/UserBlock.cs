namespace Quests.Server.Data.Entities;

/// <summary>Someone who may no longer become a friend of <see cref="UserId"/>, by any way; they are never told.</summary>
public sealed class UserBlock : BaseDbContent
{
    public UserBlock(Guid userId, Guid blockedId)
    {
        UserId = userId;
        BlockedId = blockedId;
    }

    public Guid UserId { get; private set; }
    public Guid BlockedId { get; private set; }
    public User? Blocked { get; private set; }
}
