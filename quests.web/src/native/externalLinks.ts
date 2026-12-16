import { Browser } from '@capacitor/browser';
import { isApp } from './platform';

/**
 * In the app, links to other sites (the map's credits, mikapp.nl) open in the phone's browser on top of the app
 * instead of replacing it. One listener for the whole document, so links added later behave the same.
 */
export function openExternalLinksInBrowser(): () => void {
  if (!isApp()) return () => {};

  const onClick = (event: MouseEvent) => {
    const anchor = event.target instanceof Element ? event.target.closest('a[href]') : null;
    if (!(anchor instanceof HTMLAnchorElement)) return;
    // Own pages stay in the app; mailto: and tel: are left to the phone.
    if (anchor.origin === window.location.origin || !/^https?:$/.test(anchor.protocol)) return;

    event.preventDefault();
    void Browser.open({ url: anchor.href });
  };

  document.addEventListener('click', onClick);
  return () => document.removeEventListener('click', onClick);
}
