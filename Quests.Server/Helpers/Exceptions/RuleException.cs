namespace Quests.Server.Helpers.Exceptions;

/// <summary>
/// A rule of the app says no ("this quest is already done"); answered with 400 and this message. Not
/// InvalidOperationException: EF Core throws that one too, with internals in its message.
/// </summary>
public sealed class RuleException(string message) : Exception(message);
