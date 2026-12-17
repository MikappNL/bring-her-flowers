import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { WelcomeCard } from './WelcomeCard';
import { LocaleContext } from '../../i18n/locale';
import { sessionKey } from '../../lib/session';
import { meKey } from '../../hooks/useMe';
import type { FriendLinkPreview } from '../../types/api';

function renderCard(queryClient = new QueryClient(), friendInvite?: FriendLinkPreview) {
  render(
    <QueryClientProvider client={queryClient}>
      <LocaleContext value={{ locale: 'nl', setLocale: () => {} }}>
        <WelcomeCard friendInvite={friendInvite} />
      </LocaleContext>
    </QueryClientProvider>,
  );
  return queryClient;
}

describe('WelcomeCard', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    localStorage.clear();
  });

  it('says who sent a friend link before asking for a name', () => {
    renderCard(new QueryClient(), { from: { id: 'sam', name: 'Sam', colour: 'Teal', emoji: null } });

    expect(screen.getByText('Sam wil vrienden worden')).toBeInTheDocument();
    expect(screen.getByText(/Kies een naam en een kleur om ja te zeggen/)).toBeInTheDocument();
  });

  it('starts with the name, colour and language, and keeps the session', async () => {
    const me = { id: '1', name: 'Jess', colour: 'Teal', emoji: null, language: 'Nl', hideCompleted: false };
    const fetch = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ data: { key: 'secret', me }, isSuccess: true, errors: [] }), { status: 200 }),
    );
    vi.stubGlobal('fetch', fetch);
    const queryClient = renderCard();

    await userEvent.type(screen.getByLabelText('Je naam'), 'Jess');
    await userEvent.click(screen.getByLabelText('Turquoise'));
    await userEvent.click(screen.getByRole('button', { name: 'Begin met spelen' }));

    expect(JSON.parse(fetch.mock.calls[0][1].body)).toEqual({ name: 'Jess', colour: 'Teal', language: 'Nl' });
    expect(sessionKey()).toBe('secret');
    expect(queryClient.getQueryData(meKey)).toEqual(me);
  });

  it("shows the API's message when the name is refused", async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ data: null, isSuccess: false, errors: ['Kies een naam van hoogstens 30 tekens.'] }), { status: 400 }),
      ),
    );
    renderCard();

    await userEvent.type(screen.getByLabelText('Je naam'), '  ');
    await userEvent.click(screen.getByRole('button', { name: 'Begin met spelen' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Kies een naam van hoogstens 30 tekens.');
    expect(sessionKey()).toBeNull();
  });
});
