import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useOpenedAt } from './useOpenedAt';

function showPage(state: 'visible' | 'hidden') {
  Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => state });
  document.dispatchEvent(new Event('visibilitychange'));
}

describe('useOpenedAt', () => {
  afterEach(() => vi.useRealTimers());

  it('starts at the moment the app opens and moves when it comes back to the front', () => {
    vi.useFakeTimers({ now: new Date(2026, 11, 17, 15, 0) });
    const { result } = renderHook(() => useOpenedAt());
    expect(result.current).toEqual(new Date(2026, 11, 17, 15, 0));

    vi.setSystemTime(new Date(2026, 11, 17, 15, 30));
    act(() => showPage('hidden'));
    expect(result.current).toEqual(new Date(2026, 11, 17, 15, 0));

    vi.setSystemTime(new Date(2026, 11, 17, 18, 0));
    act(() => showPage('visible'));
    expect(result.current).toEqual(new Date(2026, 11, 17, 18, 0));
  });
});
