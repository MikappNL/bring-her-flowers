import { act, renderHook } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { questsKey } from './useQuests';
import { undoWindowMs, useQuestRemoval } from './useQuestRemoval';

function setup() {
  const client = new QueryClient();
  client.setQueryData(questsKey, [{ id: 'q1' }, { id: 'q2' }]);
  const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  return { client, ...renderHook(() => useQuestRemoval(), { wrapper }) };
}

const deletes = (fetch: ReturnType<typeof vi.fn>) =>
  fetch.mock.calls.filter(([, init]) => init.method === 'DELETE').map(([url]) => String(url).split('/').pop());

describe('useQuestRemoval', () => {
  let fetch: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    vi.useFakeTimers();
    fetch = vi.fn().mockResolvedValue(new Response(null, { status: 204 }));
    vi.stubGlobal('fetch', fetch);
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('hides the quest at once and removes it once the undo window is over', async () => {
    const { result, client } = setup();

    act(() => result.current.start('q1'));
    expect(result.current.pending).toBe('q1');
    expect(deletes(fetch)).toEqual([]);

    await act(() => vi.advanceTimersByTimeAsync(undoWindowMs));
    expect(deletes(fetch)).toEqual(['q1']);
    expect(result.current.pending).toBeNull();
    expect(client.getQueryData<{ id: string }[]>(questsKey)?.map((q) => q.id)).toEqual(['q2']);
  });

  it('removes nothing after an undo', async () => {
    const { result } = setup();

    act(() => result.current.start('q1'));
    act(() => result.current.undo());
    await act(() => vi.advanceTimersByTimeAsync(undoWindowMs * 2));

    expect(result.current.pending).toBeNull();
    expect(deletes(fetch)).toEqual([]);
  });

  it('waits while the person holds the bar, and gives a full window after', async () => {
    const { result } = setup();

    act(() => result.current.start('q1'));
    act(() => result.current.hold());
    await act(() => vi.advanceTimersByTimeAsync(undoWindowMs * 2));
    expect(deletes(fetch)).toEqual([]);

    act(() => result.current.release());
    await act(() => vi.advanceTimersByTimeAsync(undoWindowMs - 1));
    expect(deletes(fetch)).toEqual([]);
    await act(() => vi.advanceTimersByTimeAsync(1));
    expect(deletes(fetch)).toEqual(['q1']);
  });

  it('removes the waiting quest at once when another one is removed', async () => {
    const { result } = setup();

    act(() => result.current.start('q1'));
    await act(async () => result.current.start('q2'));

    expect(deletes(fetch)).toEqual(['q1']);
    expect(result.current.pending).toBe('q2');
  });

  it('removes the waiting quest at once when the page goes away', async () => {
    const { result } = setup();

    act(() => result.current.start('q1'));
    await act(async () => window.dispatchEvent(new Event('pagehide')));

    expect(deletes(fetch)).toEqual(['q1']);
    expect(fetch.mock.calls[0][1].keepalive).toBe(true);
  });

  it('brings the quest back and says so when removing fails', async () => {
    fetch.mockRejectedValue(new TypeError('offline'));
    const { result } = setup();

    act(() => result.current.start('q1'));
    await act(() => vi.advanceTimersByTimeAsync(undoWindowMs));

    expect(result.current.failed).toBe(true);
    expect(result.current.pending).toBeNull();
  });
});
