namespace Quests.Server.Models.Enums;

public enum LoginCodePurpose
{
    /// <summary>A guest keeps the account by adding an address.</summary>
    AddEmail,

    /// <summary>Signing in to an account with an address, on another device.</summary>
    SignIn,

    /// <summary>
    /// No code: a note to an address's owner that someone tried to add it to another account. Its row, which never
    /// matches a code, only counts towards the address's limit.
    /// </summary>
    AddressInUseNote,
}
