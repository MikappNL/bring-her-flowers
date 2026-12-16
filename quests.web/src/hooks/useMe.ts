import { useQuery } from '@tanstack/react-query';
import { getMe } from '../api/me';
import { sessionKey } from '../lib/session';

export const meKey = ['me'] as const;

/** The signed-in person, or nothing on a device that has not started yet. */
export function useMe() {
  return useQuery({ queryKey: meKey, queryFn: getMe, enabled: sessionKey() !== null, staleTime: Infinity, retry: false });
}
