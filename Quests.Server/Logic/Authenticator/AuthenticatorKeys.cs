using System.Security.Cryptography;
using System.Text;

namespace Quests.Server.Logic.Authenticator;

/// <summary>
/// Keeps a database leak from being enough on its own: app secrets are encrypted (AES-GCM) with a key derived from
/// <c>Authenticator:Key</c>, a setting that lives outside the database.
/// </summary>
public sealed class AuthenticatorKeys
{
    private const int NonceSize = 12;
    private const int TagSize = 16;

    private readonly byte[] _key;

    public AuthenticatorKeys(AuthenticatorOptions options)
    {
        _key = HKDF.DeriveKey(HashAlgorithmName.SHA256, Encoding.UTF8.GetBytes(options.Key), 32, info: "authenticator-secret"u8.ToArray());
    }

    public string Protect(string secret)
    {
        var plain = Encoding.UTF8.GetBytes(secret);
        var stored = new byte[NonceSize + plain.Length + TagSize];
        var nonce = stored.AsSpan(0, NonceSize);
        RandomNumberGenerator.Fill(nonce);

        using var aes = new AesGcm(_key, TagSize);
        aes.Encrypt(nonce, plain, stored.AsSpan(NonceSize, plain.Length), stored.AsSpan(NonceSize + plain.Length));
        return Convert.ToBase64String(stored);
    }

    /// <summary>Throws a <see cref="CryptographicException"/> when the value was changed or protected with another key.</summary>
    public string Unprotect(string protectedSecret)
    {
        var stored = Convert.FromBase64String(protectedSecret);
        var plain = new byte[stored.Length - NonceSize - TagSize];

        using var aes = new AesGcm(_key, TagSize);
        aes.Decrypt(stored.AsSpan(0, NonceSize), stored.AsSpan(NonceSize, plain.Length), stored.AsSpan(NonceSize + plain.Length), plain);
        return Encoding.UTF8.GetString(plain);
    }
}

/// <summary>The "Authenticator" section.</summary>
public sealed class AuthenticatorOptions
{
    /// <summary>Any long random text; changing it switches off every authenticator app, since no secret can be read.</summary>
    public string Key { get; set; } = "";
}
