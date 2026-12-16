using System.ComponentModel.DataAnnotations;
using Quests.Server.Helpers.Localization;
using Quests.Server.Logic.Accounts;
using Quests.Server.Models.Enums;

namespace Quests.Server.Models.Requests;

/// <summary>Changes only what is sent: an app that does not know a newer field leaves it as it is.</summary>
public sealed record UpdateMeRequest : IValidatableObject
{
    public string? Name { get; init; }
    public AvatarColour? Colour { get; init; }

    /// <summary>With <see cref="SetEmoji"/>: an emoji, or empty to go back to the first letter of the name.</summary>
    public string? Emoji { get; init; }

    public bool SetEmoji { get; init; }
    public Language? Language { get; init; }
    public bool? HideCompleted { get; init; }
    public bool? EmailOnNewQuest { get; init; }

    public IEnumerable<ValidationResult> Validate(ValidationContext validationContext)
    {
        if (Name is not null && ProfileRules.CleanName(Name) is null) yield return new ValidationResult(Messages.NameRequired);
        if (SetEmoji && !ProfileRules.TryCleanEmoji(Emoji, out _)) yield return new ValidationResult(Messages.EmojiTooLong);
    }
}
