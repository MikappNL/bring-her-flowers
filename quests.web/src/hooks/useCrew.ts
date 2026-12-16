import { useQuery } from '@tanstack/react-query';
import { getCrew } from '../api/crew';

export const crewKey = ['crew'] as const;

export function useCrew(enabled = true) {
  return useQuery({ queryKey: crewKey, queryFn: getCrew, enabled });
}
