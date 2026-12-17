import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LocaleContext } from '../../i18n/locale';
import { FriendsTab } from './FriendsTab';

const person = (id: string, name: string) => ({ id, name, colour: 'Teal', emoji: null });
const list = {
  friends: [{ ...person('sam', 'Sam'), points: 120 }],
  requests: [{ id: 'req', from: person('lisa', 'Lisa'), crewName: 'Football' }],
  asked: [],
  blocked: [],
};
const ok = (data: unknown) => new Response(JSON.stringify({ data, isSuccess: true, errors: [] }), { status: 200 });

function renderTab(onOpen = vi.fn()) {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <LocaleContext value={{ locale: 'en', setLocale: () => {} }}>
        <FriendsTab onOpen={onOpen} />
      </LocaleContext>
    </QueryClientProvider>,
  );
  return onOpen;
}

describe('FriendsTab', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('shows who asked on top, with where they come from, and says yes in one tap', async () => {
    const fetch = vi.fn().mockImplementation((url: string, init: RequestInit) =>
      Promise.resolve(init.method === 'POST' ? ok({ ...person('lisa', 'Lisa'), points: 0 }) : ok(list)),
    );
    vi.stubGlobal('fetch', fetch);
    renderTab();

    expect(await screen.findByText('Lisa wants to be friends')).toBeInTheDocument();
    expect(screen.getByText('From Football')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Sam/ })).toHaveTextContent('Runner · 120 pts');

    await userEvent.click(screen.getByRole('button', { name: 'Accept' }));
    const post = fetch.mock.calls.find(([, init]) => init.method === 'POST')!;
    expect(post[0]).toMatch(/\/api\/v1\/friends\/requests\/req\/accept$/);
  });

  it('sends a friend link that works once', async () => {
    const fetch = vi.fn().mockImplementation((_url: string, init: RequestInit) =>
      Promise.resolve(init.method === 'POST' ? ok({ code: 'AbC-12_xyz90', expiresOn: '2026-12-24T14:00:00Z' }) : ok(list)),
    );
    const share = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal('fetch', fetch);
    vi.stubGlobal('navigator', { ...navigator, share });
    renderTab();

    await userEvent.click(await screen.findByRole('button', { name: 'Invite a friend' }));

    expect(fetch.mock.calls.find(([, init]) => init.method === 'POST')![0]).toMatch(/\/api\/v1\/friend-links$/);
    expect(share).toHaveBeenCalledWith(expect.objectContaining({ url: `${location.origin}/f/AbC-12_xyz90` }));
  });

  it('opens a friend on a tap', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(ok(list)));
    const onOpen = renderTab();

    await userEvent.click(await screen.findByRole('button', { name: /Sam/ }));
    expect(onOpen).toHaveBeenCalledWith(expect.objectContaining({ id: 'sam' }));
  });

  it('says what friends are for while there are none', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(ok({ friends: [], requests: [], asked: [], blocked: [] })));
    renderTab();

    expect(await screen.findByText(/No friends yet/)).toBeInTheDocument();
  });
});
