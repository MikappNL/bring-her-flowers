import { useQuery } from '@tanstack/react-query';
import { retryUnlessSignedOut } from '../api/client';
import { getOwnHome, getSharedHomes } from '../api/home';

export const ownHomeKey = ['home'] as const;
export const sharedHomesKey = ['homes'] as const;

export function useOwnHome(enabled = true) {
  return useQuery({ queryKey: ownHomeKey, queryFn: getOwnHome, enabled, retry: retryUnlessSignedOut });
}

/** Others' homes; asked again every minute, so one that is no longer shared leaves the map soon. */
export function useSharedHomes(enabled = true) {
  return useQuery({ queryKey: sharedHomesKey, queryFn: getSharedHomes, enabled, refetchInterval: 60_000, retry: retryUnlessSignedOut });
}
