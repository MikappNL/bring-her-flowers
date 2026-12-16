using System.Security.Cryptography;
using System.Text.Json;
using Microsoft.AspNetCore.DataProtection;

namespace Quests.Server.Logic.Passkeys;

/// <summary>
/// The state of a WebAuthn ceremony, sealed for the browser to bring back: the API keeps no session for it. Valid for
/// five minutes, checked against the given clock so tests control it; the protector's purposes say what it is for and,
/// where it matters, for whom.
/// </summary>
public static class CeremonyState
{
    private static readonly TimeSpan Lifetime = TimeSpan.FromMinutes(5);

    private sealed record Sealed(string State, DateTime ExpiresOn);

    public static string Seal(IDataProtector protector, string state, DateTime now) =>
        protector.Protect(JsonSerializer.Serialize(new Sealed(state, now + Lifetime)));

    /// <summary>The state, or null when it was changed, sealed for another purpose, or is too old.</summary>
    public static string? Unseal(IDataProtector protector, string sealedState, DateTime now)
    {
        try
        {
            var unsealed = JsonSerializer.Deserialize<Sealed>(protector.Unprotect(sealedState));
            return unsealed is not null && unsealed.ExpiresOn > now ? unsealed.State : null;
        }
        catch (Exception ex) when (ex is CryptographicException or FormatException or JsonException)
        {
            return null;
        }
    }
}
