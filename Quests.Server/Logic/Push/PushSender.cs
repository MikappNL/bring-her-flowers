namespace Quests.Server.Logic.Push;

/// <summary>Sends what waits in the <see cref="PushQueue"/>, and forgets phones the push service no longer knows.</summary>
public sealed class PushSender : BackgroundService
{
    private readonly PushQueue _queue;
    private readonly IPushClient _client;
    private readonly IServiceScopeFactory _scopes;
    private readonly ILogger<PushSender> _logger;

    public PushSender(PushQueue queue, IPushClient client, IServiceScopeFactory scopes, ILogger<PushSender> logger)
    {
        _queue = queue;
        _client = client;
        _scopes = scopes;
        _logger = logger;
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        await foreach (var message in _queue.ReadAllAsync(stoppingToken))
        {
            try
            {
                var gone = await _client.SendAsync(message, stoppingToken);
                if (gone.Count == 0) continue;
                using var scope = _scopes.CreateScope();
                await scope.ServiceProvider.GetRequiredService<PushDevices>().ForgetAsync(gone, stoppingToken);
            }
            catch (Exception exception) when (exception is not OperationCanceledException)
            {
                // Nobody waits for a notification, and one that fails must not stop the ones after it.
                _logger.LogError(exception, "A notification could not be sent");
            }
        }
    }
}
