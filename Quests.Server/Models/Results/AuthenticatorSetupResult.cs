namespace Quests.Server.Models.Results;

/// <summary>The secret for the app, as text to type over and as the link a QR code holds.</summary>
public sealed record AuthenticatorSetupResult(string Secret, string SetupUri);
