using System.Threading.Channels;

namespace Quests.Server.Logic.Email;

/// <summary>
/// Every mail waits here a moment, codes included: the request that caused it does not wait for Resend, so its answer
/// and its time are the same whether a mail goes out or not, and a mail that fails never undoes what was saved. It
/// lives in memory, so a restart can lose a mail; someone waiting for a code then asks for a new one.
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
