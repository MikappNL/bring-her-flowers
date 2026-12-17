namespace Quests.Server.Logic.Push;

/// <summary>
/// One notification for one person, to each of their phones. <see cref="Data"/> tells the app what to open on a tap
/// (<c>questId</c>, or <c>open: friends</c>); a second one with the same <see cref="Tag"/> replaces the first.
/// </summary>
public sealed record PushMessage(IReadOnlyList<string> Tokens, string Title, string Body, string Tag, IReadOnlyDictionary<string, string> Data);
