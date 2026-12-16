using System.Globalization;
using System.Text.RegularExpressions;
using Quests.Server.Data.Entities;

namespace Quests.Server.Logic.Accounts;

public static partial class ProfileRules
{
    /// <summary>The name as others will see it: trimmed, inner spaces collapsed, no control characters; null when empty or too long.</summary>
    public static string? CleanName(string? name)
    {
        if (name is null) return null;
        var cleaned = Spaces().Replace(new string(name.Where(c => !char.IsControl(c)).ToArray()), " ").Trim();
        return cleaned.Length is > 0 and <= User.NameMaxLength ? cleaned : null;
    }

    /// <summary>
    /// One emoji (a single grapheme, which a family or a flag with skin tone still is), or null for "use my letter".
    /// Text that is not one grapheme is refused, so nobody hides a word in it.
    /// </summary>
    public static bool TryCleanEmoji(string? emoji, out string? cleaned)
    {
        cleaned = string.IsNullOrWhiteSpace(emoji) ? null : emoji.Trim();
        if (cleaned is null) return true;
        return cleaned.Length <= User.EmojiMaxLength
               && new StringInfo(cleaned).LengthInTextElements == 1
               && !char.IsLetterOrDigit(cleaned, 0)
               && !char.IsWhiteSpace(cleaned, 0);
    }

    [GeneratedRegex(@"\s+")]
    private static partial Regex Spaces();
}
