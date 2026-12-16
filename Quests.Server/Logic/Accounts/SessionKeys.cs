using System.Security.Cryptography;
using System.Text;

namespace Quests.Server.Logic.Accounts;

/// <summary>The secret a device keeps to stay signed in, and the hash the database keeps of it.</summary>
public static class SessionKeys
{
    /// <summary>A session lasts a year from its last use, so someone who plays now and then is never signed out.</summary>
    public static readonly TimeSpan Lifetime = TimeSpan.FromDays(365);

    /// <summary>Extending on every request would write on every request; once a day is enough for a year's lifetime.</summary>
    public static readonly TimeSpan ExtendAfter = TimeSpan.FromDays(1);

    // 32 random bytes: guessing one is out of the question, so a plain hash (no salt, no slow hash) is enough.
    public static string NewKey() => Convert.ToBase64String(RandomNumberGenerator.GetBytes(32))
        .TrimEnd('=').Replace('+', '-').Replace('/', '_');

    public static string Hash(string key) => Convert.ToHexStringLower(SHA256.HashData(Encoding.UTF8.GetBytes(key)));
}
