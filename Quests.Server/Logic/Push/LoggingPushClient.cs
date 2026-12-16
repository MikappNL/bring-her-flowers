namespace Quests.Server.Logic.Push;

/// <summary>Without <c>Firebase:ServiceAccount</c> (development), notifications go to the log instead of to phones.</summary>
public sealed class LoggingPushClient : IPushClient
{
    private readonly ILogger<LoggingPushClient> _logger;

    public LoggingPushClient(ILogger<LoggingPushClient> logger)
    {
        _logger = logger;
    }

    public Task<IReadOnlyList<string>> SendAsync(PushMessage message, CancellationToken ct)
    {
        _logger.LogInformation("Push to {Count} device(s): {Title}: {Body}", message.Tokens.Count, message.Title, message.Body);
        return Task.FromResult<IReadOnlyList<string>>([]);
    }
}
