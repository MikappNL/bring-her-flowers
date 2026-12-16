namespace Quests.Server.Models.Results;

/// <summary>WebAuthn's options for the browser, and the sealed state to bring back with its answer.</summary>
public sealed record PasskeyOptionsResult(string OptionsJson, string State);

public sealed record PasskeyResult(Guid Id, string Name, DateTime CreatedOn, DateTime? LastUsedOn);
