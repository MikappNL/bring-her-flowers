using Microsoft.AspNetCore.Identity;
using Quests.Server.Helpers;

namespace Quests.Server.Logic.Passkeys;

public static class PasskeySetup
{
    /// <summary>
    /// The website is the relying party, not the API on its own host, so passkeys are made for the address people see;
    /// the default would take the API's host. User verification (fingerprint, face or PIN) is required because a
    /// passkey signs in on its own, and resident keys let the device offer the passkey without typing an address first.
    /// </summary>
    public static void Configure(IdentityPasskeyOptions options, AppOptions app)
    {
        var website = new Uri(app.FrontendUrl);
        var origin = website.GetLeftPart(UriPartial.Authority);

        options.ServerDomain = website.Host;
        options.UserVerificationRequirement = "required";
        options.ResidentKeyRequirement = "required";
        options.ValidateOrigin = context => ValueTask.FromResult(!context.CrossOrigin && context.Origin == origin);
    }
}
