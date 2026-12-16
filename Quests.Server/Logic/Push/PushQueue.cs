using System.Threading.Channels;

namespace Quests.Server.Logic.Push;

/// <summary>
/// Notifications wait here like quest mails in the MailQueue: the request does not wait for Firebase, and one that
/// fails never undoes what was saved. In memory, so a restart can lose one.
/// </summary>
public sealed class PushQueue
{
    private readonly Channel<PushMessage> _channel =
        Channel.CreateBounded<PushMessage>(new BoundedChannelOptions(1000) { FullMode = BoundedChannelFullMode.DropOldest });

    public void Add(PushMessage message) => _channel.Writer.TryWrite(message);

    public IAsyncEnumerable<PushMessage> ReadAllAsync(CancellationToken ct) => _channel.Reader.ReadAllAsync(ct);

    /// <summary>Takes what waits now, without waiting for more.</summary>
    public List<PushMessage> Pending()
    {
        var waiting = new List<PushMessage>();
        while (_channel.Reader.TryRead(out var message)) waiting.Add(message);
        return waiting;
    }
}
