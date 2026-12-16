import { App } from '@capacitor/app';
import { isApp } from './platform';

/**
 * Closes the sheet on top the way Escape does: its own cancel handler decides what closing means. False when no
 * sheet is open.
 */
export function closeTopSheet(): boolean {
  const open = document.querySelectorAll<HTMLDialogElement>('dialog[open]');
  const top = open[open.length - 1];
  if (!top) return false;
  top.dispatchEvent(new Event('cancel', { cancelable: true }));
  return true;
}

/**
 * Android's back button closes an open sheet first and otherwise puts the app away, as apps do on their first screen.
 * The app has a single screen, so there is no page history to go back through.
 */
export function handleBackButton(): () => void {
  if (!isApp()) return () => {};
  const listener = App.addListener('backButton', () => {
    if (!closeTopSheet()) void App.minimizeApp();
  });
  return () => void listener.then((handle) => handle.remove());
}
