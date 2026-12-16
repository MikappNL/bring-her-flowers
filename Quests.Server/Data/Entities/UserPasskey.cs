using Microsoft.AspNetCore.Identity;

namespace Quests.Server.Data.Entities;

/// <summary>
/// A passkey someone signs in with: only the public half of the key is stored, never a fingerprint or face, which stay
/// on the device. Read by Identity's passkey handler through <c>PasskeyStore</c>; written by <c>PasskeyService</c>.
/// </summary>
public sealed class UserPasskey : BaseDbContent
{
    public const int NameMaxLength = 40;

    /// <summary>More than this is no longer about devices someone owns.</summary>
    public const int MaxPerUser = 10;

    private UserPasskey() { }

    public UserPasskey(Guid userId, UserPasskeyInfo passkey, string name)
    {
        UserId = userId;
        CredentialId = passkey.CredentialId;
        PublicKey = passkey.PublicKey;
        SignCount = passkey.SignCount;
        Transports = passkey.Transports is { Length: > 0 } transports ? string.Join(',', transports) : null;
        IsUserVerified = passkey.IsUserVerified;
        IsBackupEligible = passkey.IsBackupEligible;
        IsBackedUp = passkey.IsBackedUp;
        AttestationObject = passkey.AttestationObject;
        ClientDataJson = passkey.ClientDataJson;
        Name = name;
    }

    public Guid UserId { get; private set; }
    public User User { get; private set; } = null!;
    public byte[] CredentialId { get; private set; } = null!;
    public byte[] PublicKey { get; private set; } = null!;

    // A long, because Npgsql maps uint to PostgreSQL's xid type.
    public long SignCount { get; private set; }

    /// <summary>How the browser can reach the key (internal, hybrid, usb...), comma separated.</summary>
    public string? Transports { get; private set; }

    public bool IsUserVerified { get; private set; }
    public bool IsBackupEligible { get; private set; }
    public bool IsBackedUp { get; private set; }

    /// <summary>Kept as received, so a key model found to be unsafe can be recognised later.</summary>
    public byte[] AttestationObject { get; private set; } = null!;

    public byte[] ClientDataJson { get; private set; } = null!;

    /// <summary>What the device is called in the profile, such as "iPhone".</summary>
    public string Name { get; private set; } = null!;

    public DateTime? LastUsedOn { get; private set; }

    public UserPasskeyInfo ToInfo() =>
        new(CredentialId, PublicKey, CreatedOn, (uint)SignCount, Transports?.Split(','), IsUserVerified, IsBackupEligible, IsBackedUp,
            AttestationObject, ClientDataJson) { Name = Name };

    /// <summary>The counter is how a cloned key gets noticed: the handler refuses one that does not go up.</summary>
    public void MarkUsed(UserPasskeyInfo verified, DateTime now)
    {
        SignCount = verified.SignCount;
        IsBackedUp = verified.IsBackedUp;
        LastUsedOn = now;
        MarkUpdated();
    }
}
