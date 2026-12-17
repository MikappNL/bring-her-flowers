using Quests.Server.Helpers.Localization;
using Quests.Server.Models.Enums;

namespace Quests.Server.Logic.Push;

/// <summary>The notification about a friend request; a tap opens the Friends tab, where the yes or no is.</summary>
public static class FriendPush
{
    public static PushMessage Asked(IReadOnlyList<string> tokens, Language language, string askerName)
    {
        var lang = QuestPush.Lang(language);
        return new PushMessage(
            tokens,
            Messages.FriendPushTitle.In(lang).Replace("{name}", askerName),
            Messages.FriendPushBody.In(lang),
            "friends",
            new Dictionary<string, string> { ["open"] = "friends" });
    }
}
