using System.Net.Mail;
using System.Security.Cryptography;
using System.Text;
using Quests.Server.Data.Entities;

namespace Quests.Server.Logic.Accounts;

public static class EmailCodeRules
{
    /// <summary>Long enough to switch to the mail app and back, short enough that a code in an old mail is useless.</summary>
    public static readonly TimeSpan Lifetime = TimeSpan.FromMinutes(15);

    /// <summary>Six digits are a million guesses; five tries per code leave a chance of one in 200,000.</summary>
    public const int MaxAttempts = 5;

    /// <summary>Codes per address within <see cref="Window"/>: enough for a mail that is slow to arrive, not for flooding an inbox.</summary>
    public const int MaxCodesPerWindow = 3;

    public static readonly TimeSpan Window = TimeSpan.FromMinutes(15);

    public static string NewCode() => RandomNumberGenerator.GetInt32(0, 1_000_000).ToString("D6");

    // The address is part of the hash, so the same code for two addresses never shares a hash.
    public static string Hash(string email, string code) =>
        Convert.ToHexStringLower(SHA256.HashData(Encoding.UTF8.GetBytes($"{email}:{code.Trim()}")));

    /// <summary>The address in one form (trimmed, lower case), or null when it is no address.</summary>
    public static string? CleanEmail(string? email)
    {
        var clean = email?.Trim().ToLowerInvariant();
        if (string.IsNullOrEmpty(clean) || clean.Length > LoginCode.EmailMaxLength) return null;
        return MailAddress.TryCreate(clean, out var address) && address.Address == clean && clean.Contains('.') ? clean : null;
    }
}
