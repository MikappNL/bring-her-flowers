using System.Security.Cryptography;

namespace Quests.Server.Logic.Quests;

public static class ShareCodes
{
    public const int Length = 12;

    // 9 random bytes (72 bits) in base64url: short enough for a link in a chat, far too many to guess.
    public static string New() => Convert.ToBase64String(RandomNumberGenerator.GetBytes(9)).Replace('+', '-').Replace('/', '_');
}
