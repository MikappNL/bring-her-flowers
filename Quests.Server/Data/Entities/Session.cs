namespace Quests.Server.Data.Entities;

/// <summary>
/// One signed-in device. Only a hash of its key is stored, so a copy of the database opens no account.
/// </summary>
public sealed class Session : BaseDbContent
{
    public Session(Guid userId, string keyHash, DateTime expiresOn)
    {
        UserId = userId;
        KeyHash = keyHash;
        ExpiresOn = expiresOn;
        LastUsedOn = CreatedOn;
    }

    public Guid UserId { get; private set; }
    public User? User { get; private set; }
    public string KeyHash { get; private set; }
    public DateTime ExpiresOn { get; private set; }
    public DateTime LastUsedOn { get; private set; }

    public void Extend(DateTime now, DateTime expiresOn)
    {
        LastUsedOn = now;
        ExpiresOn = expiresOn;
    }
}
