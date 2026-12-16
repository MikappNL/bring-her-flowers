namespace Quests.Server.Logic.Push;

public sealed class PushOptions
{
    /// <summary>The Firebase service account's JSON key; without it notifications go to the log.</summary>
    public string? ServiceAccount { get; init; }
}
