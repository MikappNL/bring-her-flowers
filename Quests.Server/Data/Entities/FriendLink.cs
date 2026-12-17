using Quests.Server.Logic.Quests;

namespace Quests.Server.Data.Entities;

/// <summary>A link that makes whoever opens it a friend of its owner: once, and only for a while.</summary>
public sealed class FriendLink : BaseDbContent
{
    public FriendLink(Guid ownerId, DateTime expiresOn)
    {
        OwnerId = ownerId;
        ExpiresOn = expiresOn;
        Code = ShareCodes.New();
    }

    public Guid OwnerId { get; private set; }

    /// <summary>The secret in the link (<c>/f/{code}</c>).</summary>
    public string Code { get; private set; }

    public DateTime ExpiresOn { get; private set; }
}
