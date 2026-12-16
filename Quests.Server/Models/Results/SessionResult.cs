namespace Quests.Server.Models.Results;

/// <summary>The key the device keeps to stay signed in; it is shown this once and never stored readable.</summary>
public sealed record SessionResult(string Key, MeResult Me);
