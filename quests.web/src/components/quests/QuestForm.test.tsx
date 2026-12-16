import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LocaleContext } from '../../i18n/locale';
import { QuestForm } from './QuestForm';

describe('QuestForm', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('drops a quest at the chosen place with its kind and reward', async () => {
    const saved = { id: 'q1' };
    const fetch = vi.fn().mockResolvedValue(new Response(JSON.stringify({ data: saved, isSuccess: true, errors: [] }), { status: 200 }));
    vi.stubGlobal('fetch', fetch);
    const onDone = vi.fn();

    render(
      <QueryClientProvider client={new QueryClient()}>
        <LocaleContext value={{ locale: 'en', setLocale: () => {} }}>
          <QuestForm crew={[]} place={{ latitude: 50.89, longitude: 6.02, address: 'Hoofdstraat 1, Landgraaf' }} onDone={onDone} onClose={() => {}} />
        </LocaleContext>
      </QueryClientProvider>,
    );

    await userEvent.type(screen.getByLabelText('What is the quest?'), 'Bring her coffee');
    await userEvent.click(screen.getByLabelText('Coffee'));
    await userEvent.click(screen.getByLabelText('+100 points'));
    await userEvent.click(screen.getByRole('button', { name: 'Drop the quest' }));

    const [url, init] = fetch.mock.calls[0];
    expect(url).toMatch(/\/api\/v1\/quests$/);
    expect(init.method).toBe('POST');
    expect(JSON.parse(init.body)).toEqual({
      title: 'Bring her coffee',
      kind: 'Coffee',
      description: null,
      latitude: 50.89,
      longitude: 6.02,
      address: 'Hoofdstraat 1, Landgraaf',
      points: 100,
      inviteeIds: [],
    });
    expect(onDone).toHaveBeenCalledWith(saved);
  });

  it('sends it to the people picked from the crew', async () => {
    const fetch = vi.fn().mockResolvedValue(new Response(JSON.stringify({ data: { id: 'q1' }, isSuccess: true, errors: [] }), { status: 200 }));
    vi.stubGlobal('fetch', fetch);
    const crew = [
      { id: 'sam', name: 'Sam', colour: 'Teal' as const, emoji: null },
      { id: 'alex', name: 'Alex', colour: 'Blue' as const, emoji: null },
    ];

    render(
      <QueryClientProvider client={new QueryClient()}>
        <LocaleContext value={{ locale: 'en', setLocale: () => {} }}>
          <QuestForm crew={crew} place={{ latitude: 50.89, longitude: 6.02, address: null }} onDone={() => {}} onClose={() => {}} />
        </LocaleContext>
      </QueryClientProvider>,
    );

    await userEvent.type(screen.getByLabelText('What is the quest?'), 'Walk the dog');
    await userEvent.click(screen.getByRole('checkbox', { name: 'Alex' }));
    await userEvent.click(screen.getByRole('button', { name: 'Drop the quest' }));

    expect(JSON.parse(fetch.mock.calls[0][1].body).inviteeIds).toEqual(['alex']);
  });
});
