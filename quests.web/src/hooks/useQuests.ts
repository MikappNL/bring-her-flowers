import { useQuery } from '@tanstack/react-query';
import { getQuests } from '../api/quests';

export const questsKey = ['quests'] as const;

export function useQuests(enabled: boolean) {
  return useQuery({ queryKey: questsKey, queryFn: getQuests, enabled });
}
