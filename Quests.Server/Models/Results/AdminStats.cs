namespace Quests.Server.Models.Results;

/// <summary>Counts only. <see cref="QuestsDone"/> counts every completion, so a quest everyone did counts per person.</summary>
public sealed record AdminStats(int People, int WithEmail, int NewThisWeek, int ActiveThisWeek, int Crews, int Quests, int QuestsDone);
