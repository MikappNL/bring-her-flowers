const id = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** The quest a notification is about (`questId` in its data, set by the API's QuestPush), or null. */
export function questIdFrom(data: unknown): string | null {
  if (typeof data !== 'object' || data === null) return null;
  const questId = (data as Record<string, unknown>).questId;
  return typeof questId === 'string' && id.test(questId) ? questId : null;
}

/** Whether a notification is about a friend request (`open: friends`, set by the API's FriendPush). */
export function opensFriends(data: unknown): boolean {
  return typeof data === 'object' && data !== null && (data as Record<string, unknown>).open === 'friends';
}
