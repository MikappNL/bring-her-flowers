import { clearSessionKey, sessionKey } from '../lib/session';

type Envelope<T> = { data: T | null; isSuccess: boolean; errors: string[] };

/** An answer the API gave with its own message, already in the person's language. */
export class ApiError extends Error {
  readonly status: number;
  readonly messages: string[];

  constructor(status: number, messages: string[]) {
    super(messages[0] ?? `Request failed with ${status}`);
    this.status = status;
    this.messages = messages;
  }
}

const baseUrl = import.meta.env.VITE_API_URL ?? 'http://localhost:8080';

// The API answers in the language the person chose; LocaleProvider keeps this in step.
let language = 'en';
export function setApiLanguage(next: string): void {
  language = next;
}

/** TanStack Query's own three retries, but none after a 401: api() forgot the session then, so asking again cannot help. */
export function retryUnlessSignedOut(failureCount: number, error: Error): boolean {
  return failureCount < 3 && !(error instanceof ApiError && error.status === 401);
}

/** Calls `/api/v1{path}` and returns the envelope's data, or throws an ApiError with its messages. */
export async function api<T>(method: string, path: string, body?: unknown): Promise<T> {
  const headers: Record<string, string> = { 'Accept-Language': language };
  const key = sessionKey();
  if (key) headers.Authorization = `Bearer ${key}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  const response = await fetch(`${baseUrl}/api/v1${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
    // A removal can be sent as the page closes (its undo window ends then); keepalive lets it arrive anyway.
    keepalive: method === 'DELETE',
  });

  // A session the API no longer knows cannot come back; forget it, so the app starts fresh.
  if (response.status === 401) clearSessionKey();
  if (response.status === 204) return undefined as T;

  const envelope = (await response.json().catch(() => null)) as Envelope<T> | null;
  if (!response.ok || !envelope?.isSuccess) throw new ApiError(response.status, envelope?.errors ?? []);
  return envelope.data as T;
}
