namespace Quests.Server.Logic.Push;

public interface IPushClient
{
    /// <summary>Sends the notification and returns the tokens the push service no longer knows (an uninstalled app).</summary>
    Task<IReadOnlyList<string>> SendAsync(PushMessage message, CancellationToken ct);
}
