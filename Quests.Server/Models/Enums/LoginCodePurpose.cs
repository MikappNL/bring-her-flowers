namespace Quests.Server.Models.Enums;

public enum LoginCodePurpose
{
    /// <summary>A guest keeps the account by adding an address.</summary>
    AddEmail,

    /// <summary>Signing in to an account with an address, on another device.</summary>
    SignIn,
}
