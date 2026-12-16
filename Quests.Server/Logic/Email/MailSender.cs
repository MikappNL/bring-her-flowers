namespace Quests.Server.Logic.Email;

/// <summary>Sends what waits in the <see cref="MailQueue"/>, one by one.</summary>
public sealed class MailSender : BackgroundService
{
    private readonly MailQueue _queue;
    private readonly IServiceScopeFactory _scopes;
    private readonly ILogger<MailSender> _logger;

    public MailSender(MailQueue queue, IServiceScopeFactory scopes, ILogger<MailSender> logger)
    {
        _queue = queue;
        _scopes = scopes;
        _logger = logger;
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        await foreach (var message in _queue.ReadAllAsync(stoppingToken))
        {
            try
            {
                // A fresh client per mail, so a long-running sender never holds on to one HTTP connection's DNS.
                using var scope = _scopes.CreateScope();
                await scope.ServiceProvider.GetRequiredService<IEmailClient>().SendAsync(message, stoppingToken);
            }
            catch (Exception exception) when (exception is not OperationCanceledException)
            {
                // Nobody is waiting for this mail, and one that fails must not stop the ones after it.
                _logger.LogError(exception, "A mail to someone could not be sent");
            }
        }
    }
}
