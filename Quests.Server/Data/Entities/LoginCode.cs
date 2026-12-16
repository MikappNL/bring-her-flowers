using Quests.Server.Models.Enums;

namespace Quests.Server.Data.Entities;

/// <summary>A six-digit code mailed to an address; only its hash is kept, and it goes once used.</summary>
public sealed class LoginCode : BaseDbContent
{
    public const int EmailMaxLength = 254;

    public LoginCode(string email, LoginCodePurpose purpose, Guid? userId, string codeHash, DateTime expiresOn)
    {
        Email = email;
        Purpose = purpose;
        UserId = userId;
        CodeHash = codeHash;
        ExpiresOn = expiresOn;
    }

    public string Email { get; private set; }
    public LoginCodePurpose Purpose { get; private set; }

    /// <summary>For <see cref="LoginCodePurpose.AddEmail"/>: the account the address is being added to.</summary>
    public Guid? UserId { get; private set; }

    public string CodeHash { get; private set; }
    public DateTime ExpiresOn { get; private set; }
    public int Attempts { get; private set; }

    public void CountAttempt() => Attempts++;
}
