using Quests.Server.Data.Entities;
using Quests.Server.Helpers.Localization;
using Quests.Server.Logic.Accounts;

namespace Quests.Server.Logic.Quests;

public static class CrewRules
{
    /// <summary>A crew is friends and family; the quest list loads every quest of a crew at once, so it stays bounded.</summary>
    public const int MaxMembers = 50;

    /// <summary>Family, friends, work and a few more; with <see cref="MaxMembers"/> it bounds what one person's map loads.</summary>
    public const int MaxCrewsPerPerson = 10;

    /// <summary>A crew's name follows the rules of a person's name: trimmed, one space between words, not empty.</summary>
    public static string? CleanName(string? name) => ProfileRules.CleanName(name) is { Length: <= Crew.NameMaxLength } clean ? clean : null;

    /// <summary>The name of the crew someone gets with their first quest, in the language they use.</summary>
    public static string DefaultName(string personName)
    {
        var name = Messages.DefaultCrewName.ToString().Replace("{name}", personName);
        return name.Length <= Crew.NameMaxLength ? name : name[..Crew.NameMaxLength].TrimEnd();
    }
}
