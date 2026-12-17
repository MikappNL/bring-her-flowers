import { useEffect, useState } from 'react';

/**
 * The time, again every minute: a quest's ring creeps on and a quest opens or ends while the map is open, without
 * anyone touching it. A minute is as fine as the times people set.
 */
export function useNow(): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(timer);
  }, []);
  return now;
}
