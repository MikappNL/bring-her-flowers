using System.Net;
using Quests.Server.Data.Entities;
using Quests.Server.Helpers.Localization;
using Quests.Server.Logic.Email;
using Quests.Server.Models.Enums;

namespace Quests.Server.Logic.Quests;

/// <summary>The mail someone gets when a quest is made for them, in their own language.</summary>
public static class QuestMail
{
    public static EmailMessage For(string to, Language language, string makerName, Quest quest, string appUrl)
    {
        var lang = language == Language.Nl ? Text.Dutch : Text.English;
        string Fill(Text text) => text.In(lang)
            .Replace("{maker}", makerName)
            .Replace("{title}", quest.Title)
            .Replace("{points}", quest.Points.ToString(System.Globalization.CultureInfo.InvariantCulture));

        var subject = Fill(Messages.QuestMailSubject);
        var body = Fill(Messages.QuestMailBody);
        var open = Messages.QuestMailOpen.In(lang);
        var footer = Messages.QuestMailFooter.In(lang);

        var html =
            $"<div style=\"font-family:sans-serif;font-size:16px;line-height:1.5\">" +
            $"<p>{WebUtility.HtmlEncode(body)}</p>" +
            $"<p><a href=\"{WebUtility.HtmlEncode(appUrl)}\">{WebUtility.HtmlEncode(open)}</a></p>" +
            $"<p style=\"color:#666;font-size:14px\">{WebUtility.HtmlEncode(footer)}</p></div>";
        var text = $"{body}\n\n{open}: {appUrl}\n\n{footer}";
        return new EmailMessage(to, subject, html, text);
    }
}
