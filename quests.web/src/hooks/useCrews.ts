import { useQuery } from '@tanstack/react-query';
import { getCrews } from '../api/crews';

export const crewsKey = ['crews'] as const;

export function useCrews(enabled = true) {
  return useQuery({ queryKey: crewsKey, queryFn: getCrews, enabled });
}
