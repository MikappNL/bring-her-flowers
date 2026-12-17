import { App } from '@capacitor/app';
import { PushNotifications } from '@capacitor/push-notifications';
import { opensFriends, questIdFrom } from '../lib/push';
import { isApp } from './platform';

// The API sends on this channel (FirebasePushClient.Channel): high importance, so a notification makes the phone's
// own sound and shows on top. The website has no notifications.
const channel = { id: 'quests', name: 'Quests', description: 'New quests for you, quests of yours that are done, and friend requests', importance: 4 } as const;

type Handlers = {
  /** Where this phone's notifications go; called again whenever Firebase gives a new token. */
  onToken: (token: string) => void;
  /** Someone tapped a notification about this quest. */
  onOpen: (questId: string) => void | Promise<void>;
  /** Someone tapped a notification about a friend request. */
  onOpenFriends: () => void;
  /** A notification arrived while the app was open: the map should show what changed. */
  onReceived: () => void;
};

/** Notifications that were already seen in the app stay out of the way: opening it clears them. */
function clearDelivered() {
  void PushNotifications.removeAllDeliveredNotifications();
}

/**
 * Asks once for permission (Android 13 and later show the question) and registers the phone. Does nothing on the
 * website, or when someone said no: the app works the same without notifications.
 */
export function startPush({ onToken, onOpen, onOpenFriends, onReceived }: Handlers): () => void {
  if (!isApp()) return () => {};
  let stopped = false;
  const listeners = [
    PushNotifications.addListener('registration', ({ value }) => onToken(value)),
    PushNotifications.addListener('pushNotificationActionPerformed', ({ notification }) => {
      const questId = questIdFrom(notification.data);
      if (questId) void onOpen(questId);
      else if (opensFriends(notification.data)) onOpenFriends();
    }),
    PushNotifications.addListener('pushNotificationReceived', () => onReceived()),
    App.addListener('resume', clearDelivered),
  ];

  void (async () => {
    await PushNotifications.createChannel(channel);
    let { receive } = await PushNotifications.checkPermissions();
    if (receive === 'prompt' || receive === 'prompt-with-rationale') ({ receive } = await PushNotifications.requestPermissions());
    if (receive !== 'granted' || stopped) return;
    clearDelivered();
    await PushNotifications.register();
  })();

  return () => {
    stopped = true;
    for (const listener of listeners) void listener.then((handle) => handle.remove());
  };
}
