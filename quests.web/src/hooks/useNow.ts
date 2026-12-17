import { useEffect, useState } from 'react';

/**
 * The time, again every minute and when the app comes back to the front: a quest's ring creeps on and a quest opens or
 * ends while the map is open, without anyone touching it. A minute is as fine as the times people set.
 */
export function useNow(): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60_000);
    const onChange = () => {
      if (document.visibilityState === 'visible') setNow(new Date());
    };
    document.addEventListener('visibilitychange', onChange);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', onChange);
    };
  }, []);
  return now;
}
