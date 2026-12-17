import { useEffect, useState } from 'react';

/**
 * When the app was opened, or last came back to the front: the quest rings count from that moment (Mika, 17 December
 * 2026). A phone keeps the app alive in the background, so coming back counts as opening it.
 */
export function useOpenedAt(): Date {
  const [openedAt, setOpenedAt] = useState(() => new Date());
  useEffect(() => {
    const onChange = () => {
      if (document.visibilityState === 'visible') setOpenedAt(new Date());
    };
    document.addEventListener('visibilitychange', onChange);
    return () => document.removeEventListener('visibilitychange', onChange);
  }, []);
  return openedAt;
}
