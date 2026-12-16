import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LocaleContext } from '../../i18n/locale';
import { InviteSomeone } from './InviteSomeone';

const ok = (data: unknown) => new Response(JSON.stringify({ data, isSuccess: true, errors: [] }), { status: 200 });

describe('InviteSomeone', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('makes a crew for two and shares its link in one step', async () => {
    const fetch = vi.fn().mockResolvedValue(ok({ id: 'duo', name: 'Jess & Sam', isCaptain: true, joinCode: 'AbC-12_xyz90', members: [] }));
    const share = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal('fetch', fetch);
    vi.stubGlobal('navigator', { ...navigator, share });

    render(
      <QueryClientProvider client={new QueryClient()}>
        <LocaleContext value={{ locale: 'en', setLocale: () => {} }}>
          <InviteSomeone meName="Jess" />
        </LocaleContext>
      </QueryClientProvider>,
    );

    await userEvent.click(screen.getByRole('button', { name: 'Invite someone' }));
    await userEvent.type(screen.getByLabelText('Who do you invite?'), 'Sam');
    await userEvent.click(screen.getByRole('button', { name: 'Make and share the link' }));

    expect(JSON.parse(fetch.mock.calls[0][1].body)).toEqual({ name: 'Jess & Sam' });
    expect(share).toHaveBeenCalledWith(expect.objectContaining({ url: `${location.origin}/c/AbC-12_xyz90` }));
    expect(await screen.findByText(/Once Sam opens it/)).toBeInTheDocument();
  });
});
