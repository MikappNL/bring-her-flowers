using System.Net;
using Quests.Server.Helpers.Localization;
using Quests.Server.Logic.Email;
using Quests.Server.Models.Enums;

namespace Quests.Server.Logic.Accounts;

/// <summary>
/// A short note to the account's address after a change in how it signs in, so someone notices a change they did not
/// make. In the person's own language, whatever language the request came in.
/// </summary>
public static class AccountMail
{
    public static EmailMessage For(string to, Language language, Text subject, Text body, string? value = null, Text? footer = null)
    {
        var lang = language == Language.Nl ? Text.Dutch : Text.English;
        var text = body.In(lang).Replace("{email}", value).Replace("{name}", value);
        var closing = (footer ?? Messages.AccountMailFooter).In(lang);
        var html =
            $"<div style=\"font-family:sans-serif;font-size:16px;line-height:1.5\">" +
            $"<p>{WebUtility.HtmlEncode(text)}</p>" +
            $"<p style=\"color:#666;font-size:14px\">{WebUtility.HtmlEncode(closing)}</p></div>";
        return new EmailMessage(to, subject.In(lang), html, $"{text}\n\n{closing}");
    }
}
