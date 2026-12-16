namespace Quests.Server.Helpers.Exceptions;

/// <summary>Answered with 404, also for something that exists but is not the caller's to see, so it does not leak.</summary>
public sealed class EntityNotFoundException(string message) : Exception(message);
