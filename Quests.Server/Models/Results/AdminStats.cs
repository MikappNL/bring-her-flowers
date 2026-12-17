namespace Quests.Server.Models.Results;

/// <summary>
/// Counts only. <see cref="QuestsDone"/> counts every completion, so a quest everyone did counts per person;
/// <see cref="Friendships"/> counts pairs of friends; <see cref="SharedHomes"/> the homes someone shares, as the
/// server never holds the others.
/// </summary>
public sealed record AdminStats(int People, int WithEmail, int NewThisWeek, int ActiveThisWeek, int Crews, int Quests, int QuestsDone, int Friendships, int SharedHomes);
