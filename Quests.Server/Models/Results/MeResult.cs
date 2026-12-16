using Quests.Server.Data.Entities;
using Quests.Server.Models.Enums;

namespace Quests.Server.Models.Results;

public sealed record MeResult(Guid Id, string Name, AvatarColour Colour, string? Emoji, Language Language, bool HideCompleted, int Points, string? Email, bool EmailOnNewQuest, bool HasAuthenticator)
{
    public static MeResult From(User user) =>
        new(user.Id, user.Name, user.Colour, user.Emoji, user.Language, user.HideCompleted, user.Points, user.Email, user.EmailOnNewQuest, user.HasAuthenticator);
}
