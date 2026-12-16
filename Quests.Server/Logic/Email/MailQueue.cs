using System.Threading.Channels;

namespace Quests.Server.Logic.Email;

/// <summary>
/// Mail that may wait a moment, such as news of a quest: the request that caused it does not wait for Resend, and a
/// mail that fails never undoes what was saved. It lives in memory, so a restart can lose a mail; a code, which
/// someone waits for, goes out in the request instead.
/// </summary>
public sealed class MailQueue
{
    // Bounded, so a burst can never eat the server's memory; past it the oldest news is the least missed.
    private readonly Channel<EmailMessage> _channel =
        Channel.CreateBounded<EmailMessage>(new BoundedChannelOptions(1000) { FullMode = BoundedChannelFullMode.DropOldest });

    public void Add(EmailMessage message) => _channel.Writer.TryWrite(message);

    public IAsyncEnumerable<EmailMessage> ReadAllAsync(CancellationToken ct) => _channel.Reader.ReadAllAsync(ct);

    /// <summary>Takes what waits now, without waiting for more.</summary>
    public List<EmailMessage> Pending()
    {
        var waiting = new List<EmailMessage>();
        while (_channel.Reader.TryRead(out var message)) waiting.Add(message);
        return waiting;
    }
}
