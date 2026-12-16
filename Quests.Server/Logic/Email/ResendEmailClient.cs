using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json.Serialization;
using Quests.Server.Helpers.Exceptions;
using Quests.Server.Helpers.Localization;

namespace Quests.Server.Logic.Email;

/// <summary>Sends e-mail through Resend's HTTP API: https://resend.com/docs/api-reference/emails/send-email</summary>
public sealed class ResendEmailClient : IEmailClient
{
    private const string SendUrl = "https://api.resend.com/emails";

    private readonly HttpClient _http;
    private readonly EmailOptions _options;
    private readonly ILogger<ResendEmailClient> _logger;

    public ResendEmailClient(HttpClient http, EmailOptions options, ILogger<ResendEmailClient> logger)
    {
        _http = http;
        _options = options;
        _logger = logger;
    }

    public async Task SendAsync(EmailMessage message, CancellationToken ct)
    {
        using var request = new HttpRequestMessage(HttpMethod.Post, SendUrl)
        {
            Content = JsonContent.Create(new ResendEmail(
                $"\"{_options.FromName}\" <{_options.FromEmail}>", [message.To], message.Subject, message.Html, message.Text)),
        };
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", _options.ApiKey);

        using var response = await _http.SendAsync(request, ct);
        if (response.IsSuccessStatusCode) return;

        // The person only needs to know it did not go; the reason is for the logs.
        _logger.LogError("Resend refused an e-mail ({Status}): {Body}", (int)response.StatusCode, await response.Content.ReadAsStringAsync(ct));
        throw new RuleException(Messages.MailFailed);
    }

    private sealed record ResendEmail(
        [property: JsonPropertyName("from")] string From,
        [property: JsonPropertyName("to")] string[] To,
        [property: JsonPropertyName("subject")] string Subject,
        [property: JsonPropertyName("html")] string Html,
        [property: JsonPropertyName("text")] string Text);
}
