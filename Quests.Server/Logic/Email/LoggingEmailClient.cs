namespace Quests.Server.Logic.Email;

/// <summary>Without a Resend key (development), an e-mail and its code are written to the log instead.</summary>
public sealed class LoggingEmailClient : IEmailClient
{
    private readonly ILogger<LoggingEmailClient> _logger;

    public LoggingEmailClient(ILogger<LoggingEmailClient> logger)
    {
        _logger = logger;
    }

    public Task SendAsync(EmailMessage message, CancellationToken ct)
    {
        _logger.LogInformation("E-mail to {To}\nSubject: {Subject}\n{Text}", message.To, message.Subject, message.Text);
        return Task.CompletedTask;
    }
}
