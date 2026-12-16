import { Share } from '@capacitor/share';
import { isApp } from './platform';

type Shared = { title: string; text: string; url: string };

/** Whether the phone or browser has a share sheet; Android's web view has none, so the app uses the native one. */
export function canShare(): boolean {
  return isApp() || typeof navigator.share === 'function';
}

/** Opens the share sheet. Closing it without sharing is a choice, not an error, so it resolves either way. */
export async function share({ title, text, url }: Shared): Promise<void> {
  if (isApp()) {
    await Share.share({ title, text, url, dialogTitle: title }).catch(() => {});
    return;
  }
  await navigator.share({ title, text, url }).catch(() => {});
}
