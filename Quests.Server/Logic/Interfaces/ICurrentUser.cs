namespace Quests.Server.Logic.Interfaces;

public interface ICurrentUser
{
    /// <summary>The signed-in user's id; throws <see cref="UnauthorizedAccessException"/> when there is none.</summary>
    Guid RequireUserId();

    /// <summary>The key of the session this request came with; null without one.</summary>
    Guid? SessionId { get; }
}
