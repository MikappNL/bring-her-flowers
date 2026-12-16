using FirebaseAdmin;
using FirebaseAdmin.Messaging;
using Google.Apis.Auth.OAuth2;

namespace Quests.Server.Logic.Push;

/// <summary>Sends through Firebase Cloud Messaging with the service account in <c>Firebase:ServiceAccount</c>.</summary>
public sealed class FirebasePushClient : IPushClient
{
    // The Android channel the app creates (src/native/push.ts): notifications on it make a sound and show on top.
    public const string Channel = "quests";

    private readonly FirebaseMessaging _messaging;

    public FirebasePushClient(PushOptions options)
    {
        var credential = CredentialFactory.FromJson<ServiceAccountCredential>(options.ServiceAccount!).ToGoogleCredential();
        _messaging = FirebaseMessaging.GetMessaging(FirebaseApp.Create(new AppOptions { Credential = credential }, "questpin"));
    }

    public async Task<IReadOnlyList<string>> SendAsync(PushMessage message, CancellationToken ct)
    {
        var response = await _messaging.SendEachForMulticastAsync(new MulticastMessage
        {
            Tokens = message.Tokens,
            Notification = new Notification { Title = message.Title, Body = message.Body },
            Data = new Dictionary<string, string> { ["questId"] = message.QuestId.ToString() },
            Android = new AndroidConfig
            {
                Priority = Priority.High,
                Notification = new AndroidNotification
                {
                    ChannelId = Channel,
                    // A second notification about the same quest replaces the first instead of piling up.
                    Tag = message.QuestId.ToString(),
                },
            },
        }, ct);

        return response.Responses
            .Select((result, index) => (result, token: message.Tokens[index]))
            .Where(r => r.result.Exception?.MessagingErrorCode is MessagingErrorCode.Unregistered or MessagingErrorCode.InvalidArgument)
            .Select(r => r.token)
            .ToList();
    }
}
