namespace Quests.Server.Logic.Quests;

public static class CrewRules
{
    /// <summary>A crew is friends and family; the quest list loads every quest of a crew at once, so it stays bounded.</summary>
    public const int MaxMembers = 50;
}
