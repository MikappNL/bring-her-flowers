namespace Quests.Server.Logic.Push;

/// <summary>One notification for one person, to each of their phones; tapping it opens <see cref="QuestId"/>.</summary>
public sealed record PushMessage(IReadOnlyList<string> Tokens, string Title, string Body, Guid QuestId);
