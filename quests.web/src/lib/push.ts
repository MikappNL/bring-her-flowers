const id = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** The quest a notification is about (`questId` in its data, set by the API's QuestPush), or null. */
export function questIdFrom(data: unknown): string | null {
  if (typeof data !== 'object' || data === null) return null;
  const questId = (data as Record<string, unknown>).questId;
  return typeof questId === 'string' && id.test(questId) ? questId : null;
}
