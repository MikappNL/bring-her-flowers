using Quests.Server.Models.Enums;

namespace Quests.Server.Data.Entities;

/// <summary>
/// Someone who plays. It starts as a guest with only a name, on one device; an e-mail address to take the account to
/// another device comes later.
/// </summary>
public sealed class User : BaseDbContent
{
    public const int NameMaxLength = 30;
    public const int EmojiMaxLength = 16;

    public User(string name, AvatarColour colour, Language language)
    {
        Name = name;
        Colour = colour;
        Language = language;
    }

    public string Name { get; private set; }
    public AvatarColour Colour { get; private set; }

    /// <summary>Shown instead of the first letter of the name, when chosen.</summary>
    public string? Emoji { get; private set; }

    public Language Language { get; private set; }

    /// <summary>Whether the map leaves out quests that are done; kept here so every device of theirs agrees.</summary>
    public bool HideCompleted { get; private set; }

    /// <summary>Everything earned by completing quests; kept as a sum, so removing a done quest never takes it back.</summary>
    public int Points { get; private set; }

    /// <summary>Added with a code once someone wants to keep the account or use it on another device.</summary>
    public string? Email { get; private set; }

    /// <summary>Whether a quest made for them sends a mail to <see cref="Email"/>; on until they turn it off.</summary>
    public bool EmailOnNewQuest { get; private set; } = true;

    public void SetEmailOnNewQuest(bool on)
    {
        EmailOnNewQuest = on;
        MarkUpdated();
    }

    public void SetEmail(string email)
    {
        Email = email;
        MarkUpdated();
    }

    public void Rename(string name)
    {
        Name = name;
        MarkUpdated();
    }

    public void SetLook(AvatarColour colour, string? emoji)
    {
        Colour = colour;
        Emoji = emoji;
        MarkUpdated();
    }

    public void SetLanguage(Language language)
    {
        Language = language;
        MarkUpdated();
    }

    public void AddPoints(int points)
    {
        Points += points;
        MarkUpdated();
    }

    public void SetHideCompleted(bool hide)
    {
        HideCompleted = hide;
        MarkUpdated();
    }
}
