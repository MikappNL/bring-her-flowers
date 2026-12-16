import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LocaleContext } from '../../i18n/locale';
import { CompleteButton } from './CompleteButton';

describe('CompleteButton', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('ticks the quest off and hands back the done quest', async () => {
    const done = { id: 'q1', points: 50, completedBy: { id: 'sam', name: 'Sam' } };
    const fetch = vi.fn().mockResolvedValue(new Response(JSON.stringify({ data: done, isSuccess: true, errors: [] }), { status: 200 }));
    vi.stubGlobal('fetch', fetch);
    const onCompleted = vi.fn();

    render(
      <QueryClientProvider client={new QueryClient()}>
        <LocaleContext value={{ locale: 'nl', setLocale: () => {} }}>
          <CompleteButton questId="q1" onCompleted={onCompleted} />
        </LocaleContext>
      </QueryClientProvider>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Gedaan!' }));

    expect(fetch.mock.calls[0][0]).toMatch(/\/quests\/q1\/complete$/);
    expect(fetch.mock.calls[0][1].method).toBe('POST');
    expect(onCompleted).toHaveBeenCalledWith(done);
  });
});
