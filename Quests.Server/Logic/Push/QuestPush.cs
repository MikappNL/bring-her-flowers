using System.Globalization;
using Quests.Server.Data.Entities;
using Quests.Server.Helpers.Localization;
using Quests.Server.Models.Enums;

namespace Quests.Server.Logic.Push;

/// <summary>The notifications about quests, short enough for a lock screen, in the reader's own language.</summary>
public static class QuestPush
{
    public static PushMessage NewQuest(IReadOnlyList<string> tokens, Language language, string makerName, Quest quest)
    {
        var lang = Lang(language);
        return new PushMessage(
            tokens,
            Messages.QuestPushTitle.In(lang).Replace("{maker}", makerName),
            Messages.QuestPushBody.In(lang)
                .Replace("{title}", quest.Title)
                .Replace("{points}", quest.Points.ToString(CultureInfo.InvariantCulture)),
            quest.Id.ToString(),
            Open(quest));
    }

    public static PushMessage Completed(IReadOnlyList<string> tokens, Language language, string completerName, Quest quest) =>
        new(tokens, Messages.CompletedPushTitle.In(Lang(language)).Replace("{name}", completerName), quest.Title, quest.Id.ToString(), Open(quest));

    private static Dictionary<string, string> Open(Quest quest) => new() { ["questId"] = quest.Id.ToString() };

    internal static string Lang(Language language) => language == Language.Nl ? Text.Dutch : Text.English;
}
