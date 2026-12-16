import { useEffect, type ReactNode } from 'react';
import { useLiveUpdates } from '../hooks/useLiveUpdates';
import { handleBackButton } from '../native/backButton';
import { openExternalLinksInBrowser } from '../native/externalLinks';
import { UpdateScreen } from './UpdateScreen';

/** What only the Android app needs around the pages: the back button, outside links and live updates. Nothing on the website. */
export function AppShell({ children }: { children: ReactNode }) {
  const updating = useLiveUpdates();

  useEffect(() => handleBackButton(), []);
  useEffect(() => openExternalLinksInBrowser(), []);

  return (
    <>
      {children}
      {updating !== null && <UpdateScreen progress={updating} />}
    </>
  );
}
