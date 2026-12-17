import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LocaleContext } from '../../i18n/locale';
import type { Quest } from '../../types/api';
import { MakerActions } from './MakerActions';

const quest = {
  id: 'q1',
  title: 'Bring her flowers',
  points: 50,
  invitees: [],
  forWholeCrew: true,
  isPublic: false,
  shareCode: null,
  completedBy: null,
  completionCount: 0,
  onlyAtSpot: false,
  completions: [],
} as unknown as Quest;

describe('MakerActions', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('removes the quest in one tap, without asking first', async () => {
    const fetch = vi.fn();
    vi.stubGlobal('fetch', fetch);
    const onRemove = vi.fn();

    render(
      <QueryClientProvider client={new QueryClient()}>
        <LocaleContext value={{ locale: 'nl', setLocale: () => {} }}>
          <MakerActions quest={quest} crewName="Mika's crew" onEdit={() => {}} onRemove={onRemove} />
        </LocaleContext>
      </QueryClientProvider>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Weghalen' }));

    expect(onRemove).toHaveBeenCalledOnce();
    expect(fetch).not.toHaveBeenCalled();
  });
});
