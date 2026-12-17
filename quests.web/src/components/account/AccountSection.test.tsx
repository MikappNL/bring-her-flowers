import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { readHome, saveHome } from '../../lib/home';
import { LocaleContext } from '../../i18n/locale';
import type { Me } from '../../types/api';
import { AccountSection } from './AccountSection';

const me: Me = {
  id: '1', name: 'Jess', colour: 'Pink', emoji: null, language: 'En', hideCompleted: false, points: 0,
  email: 'jess@example.com', emailOnNewQuest: true, hasAuthenticator: false,
};

function renderSection(person: Me) {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <LocaleContext value={{ locale: 'en', setLocale: () => {} }}>
        <AccountSection me={person} />
      </LocaleContext>
    </QueryClientProvider>,
  );
}

describe('AccountSection', () => {
  it('keeps the ways to sign in behind one row that opens their own window', async () => {
    renderSection(me);
    expect(screen.queryByText('Authenticator app')).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Ways to sign in' }));

    expect(screen.getByRole('dialog', { name: 'Ways to sign in' })).toBeInTheDocument();
    expect(screen.getByText('Authenticator app')).toBeInTheDocument();
  });

  it('offers no ways to sign in to a guest, who adds an address first', () => {
    renderSection({ ...me, email: null });
    expect(screen.queryByRole('button', { name: 'Ways to sign in' })).not.toBeInTheDocument();
  });

  it('forgets the home on this device when the account goes', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 204 })));
    vi.stubGlobal('location', { ...location, assign: vi.fn() });
    saveHome(me.id, { latitude: 50.89, longitude: 6.02, address: null });
    renderSection(me);

    await userEvent.click(screen.getByRole('button', { name: 'Delete my account' }));
    await userEvent.click(screen.getByRole('button', { name: 'Yes, delete everything' }));

    await vi.waitFor(() => expect(readHome(me.id)).toBeNull());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    localStorage.clear();
  });
});
