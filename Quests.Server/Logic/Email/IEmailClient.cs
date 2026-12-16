namespace Quests.Server.Logic.Email;

public interface IEmailClient
{
    Task SendAsync(EmailMessage message, CancellationToken ct);
}
