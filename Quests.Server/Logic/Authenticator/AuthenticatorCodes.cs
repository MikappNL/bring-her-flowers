using OtpNet;

namespace Quests.Server.Logic.Authenticator;

/// <summary>
/// Codes from an authenticator app (TOTP, RFC 6238): six digits every 30 seconds, from a secret the app gets once
/// through a QR code or a setup link.
/// </summary>
public static class AuthenticatorCodes
{
    private const string Issuer = "Questpin";

    public static string NewSecret() => Base32Encoding.ToString(KeyGeneration.GenerateRandomKey(20));

    /// <summary>The link an authenticator app understands; the QR code holds the same.</summary>
    public static string SetupUri(string account, string secret) =>
        $"otpauth://totp/{Issuer}:{Uri.EscapeDataString(account)}?secret={secret}&issuer={Issuer}";

    /// <summary>
    /// The time step of a valid code, or null. A phone's clock may be one step off either way. A step at or before
    /// <paramref name="lastUsedStep"/> is refused, so every code works only once.
    /// </summary>
    public static long? Verify(string secret, string code, DateTime utcNow, long? lastUsedStep)
    {
        if (code.Length != 6 || !code.All(char.IsAsciiDigit)) return null;

        var totp = new Totp(Base32Encoding.ToBytes(secret));
        if (!totp.VerifyTotp(utcNow, code, out var step, VerificationWindow.RfcSpecifiedNetworkDelay)) return null;
        return lastUsedStep is null || step > lastUsedStep ? step : null;
    }
}
