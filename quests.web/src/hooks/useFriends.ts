import { useQuery } from '@tanstack/react-query';
import { getFriends } from '../api/friends';

export const friendsKey = ['friends'] as const;

export function useFriends(enabled = true) {
  return useQuery({ queryKey: friendsKey, queryFn: getFriends, enabled });
}
