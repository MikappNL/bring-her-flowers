import { useCallback, useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { deleteQuest } from '../api/quests';
import type { Quest } from '../types/api';
import { questsKey } from './useQuests';

/** How long "Undo" stays after removing a quest. Long enough to read the bar and reach the button. */
export const undoWindowMs = 8000;

/**
 * Removing a quest without asking first: it leaves the map at once, and only goes to the API once the undo window is
 * over. A removal still waiting goes at once when another starts or the page goes away, so it is never lost.
 */
export function useQuestRemoval() {
  const queryClient = useQueryClient();
  const [pending, setPending] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const pendingRef = useRef<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const commit = useCallback(() => {
    const id = pendingRef.current;
    clearTimeout(timer.current);
    pendingRef.current = null;
    setPending(null);
    if (!id) return;
    // Out of the cache first, so the quest does not flash back while the map waits for the new list.
    queryClient.setQueryData<Quest[]>(questsKey, (quests) => quests?.filter((quest) => quest.id !== id));
    deleteQuest(id)
      .catch(() => setFailed(true))
      .finally(() => void queryClient.invalidateQueries({ queryKey: questsKey }));
  }, [queryClient]);

  const wait = useCallback(() => {
    clearTimeout(timer.current);
    timer.current = setTimeout(commit, undoWindowMs);
  }, [commit]);

  const start = useCallback(
    (id: string) => {
      commit();
      setFailed(false);
      pendingRef.current = id;
      setPending(id);
      wait();
    },
    [commit, wait],
  );

  const undo = useCallback(() => {
    clearTimeout(timer.current);
    pendingRef.current = null;
    setPending(null);
  }, []);

  // While a finger or the focus is on the bar the time stands still, so nobody misses "Undo" by reading slowly.
  const hold = useCallback(() => clearTimeout(timer.current), []);
  const release = useCallback(() => {
    if (pendingRef.current) wait();
  }, [wait]);

  useEffect(() => {
    const leave = () => {
      if (document.visibilityState === 'hidden') commit();
    };
    window.addEventListener('pagehide', commit);
    document.addEventListener('visibilitychange', leave);
    return () => {
      window.removeEventListener('pagehide', commit);
      document.removeEventListener('visibilitychange', leave);
      commit();
    };
  }, [commit]);

  return { pending, failed, start, undo, hold, release, dismiss: () => setFailed(false) };
}
