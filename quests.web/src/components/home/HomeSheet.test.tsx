import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LocaleContext } from '../../i18n/locale';
import { readHome, saveHome } from '../../lib/home';
import { HomeSheet } from './HomeSheet';

const person = (id: string, name: string) => ({ id, name, colour: 'Teal', emoji: null });
const member = (id: string, name: string) => ({ ...person(id, name), points: 0, isCaptain: false });
const family = { id: 'family', name: 'Family', isCaptain: true, joinCode: 'AbC-12_xyz90', members: [member('mika', 'Mika'), member('eva', 'Eva'), member('tom', 'Tom')], colour: 'Teal', emblem: 'Star', hangout: null };
const friends = { friends: [{ ...person('sam', 'Sam'), points: 0 }], requests: [], asked: [], blocked: [] };
const notShared = { latitude: null, longitude: null, shares: [], askAgain: false };
const ok = (data: unknown) => new Response(JSON.stringify({ data, isSuccess: true, errors: [] }), { status: 200 });

function serve(own: unknown = notShared) {
  const fetch = vi.fn().mockImplementation((url: string, init: RequestInit) => {
    if (init.method === 'PUT') {
      const body = JSON.parse(init.body as string);
      return Promise.resolve(ok({ latitude: body.latitude, longitude: body.longitude, shares: body.shares, askAgain: false }));
    }
    if (init.method !== 'GET') return Promise.resolve(new Response(null, { status: 204 }));
    if (url.endsWith('/home')) return Promise.resolve(ok(own));
    if (url.endsWith('/friends')) return Promise.resolve(ok(friends));
    return Promise.resolve(ok([family]));
  });
  vi.stubGlobal('fetch', fetch);
  return fetch;
}

function renderSheet(onPlace = vi.fn()) {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <LocaleContext value={{ locale: 'en', setLocale: () => {} }}>
        <HomeSheet meId="mika" onPlace={onPlace} onClose={() => {}} />
      </LocaleContext>
    </QueryClientProvider>,
  );
  return onPlace;
}

const home = { latitude: 50.89, longitude: 6.02, address: 'Hoofdstraat 1, Landgraaf' };
const sent = (fetch: ReturnType<typeof vi.fn>) => JSON.parse(fetch.mock.calls.filter(([, init]) => init.method === 'PUT').at(-1)![1].body);

describe('HomeSheet', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    localStorage.clear();
  });

  it('offers to put the home on the map, and says it stays on the phone', async () => {
    serve();
    const onPlace = renderSheet();

    expect(screen.getByText(/It stays on this device/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Put your home on the map' }));
    expect(onPlace).toHaveBeenCalled();
  });

  it('shows the home, moves it and takes it away after asking once more', async () => {
    serve();
    saveHome('mika', home);
    const onPlace = renderSheet();

    expect(screen.getByRole('heading', { name: 'Only you see your home' })).toBeInTheDocument();
    expect(screen.getByText('Hoofdstraat 1, Landgraaf')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Move' }));
    expect(onPlace).toHaveBeenCalled();

    await userEvent.click(screen.getByRole('button', { name: 'Take away' }));
    expect(readHome('mika')).not.toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'Yes, take your home away' }));
    expect(readHome('mika')).toBeNull();
    expect(screen.getByRole('button', { name: 'Put your home on the map' })).toBeInTheDocument();
  });

  it('shares with a friend roughly first, and exactly only as a second choice', async () => {
    const fetch = serve();
    saveHome('mika', home);
    renderSheet();

    await userEvent.click(await screen.findByRole('switch', { name: 'Sam' }));
    expect(sent(fetch)).toEqual({ latitude: 50.89, longitude: 6.02, shares: [{ friendId: 'sam', crewId: null, exact: false }] });
    expect(await screen.findByRole('heading', { name: '1 person sees your home' })).toBeInTheDocument();

    await userEvent.click(screen.getByRole('radio', { name: 'Exactly' }));
    expect(sent(fetch).shares).toEqual([{ friendId: 'sam', crewId: null, exact: true }]);
  });

  it('gives a crew only the circle, and says who joins later sees it too', async () => {
    const fetch = serve();
    saveHome('mika', home);
    renderSheet();

    const crew = await screen.findByRole('switch', { name: 'Family' });
    expect(within(crew.closest('li')!).getByText('2 people, also who joins later')).toBeInTheDocument();
    await userEvent.click(crew);
    expect(sent(fetch).shares).toEqual([{ friendId: null, crewId: 'family', exact: false }]);
    expect(screen.queryByRole('radio', { name: 'Exactly' })).not.toBeInTheDocument();
    expect(await screen.findByRole('heading', { name: '2 people see your home' })).toBeInTheDocument();
  });

  it('hides it from everyone in one tap', async () => {
    const fetch = serve({ latitude: 50.89, longitude: 6.02, shares: [{ friendId: 'sam', crewId: null, exact: true }], askAgain: false });
    saveHome('mika', home);
    renderSheet();

    await userEvent.click(await screen.findByRole('button', { name: 'Hide from everyone' }));
    expect(fetch.mock.calls.some(([url, init]) => url.endsWith('/home') && init.method === 'DELETE')).toBe(true);
  });

  it('asks once in a while whether it is still right', async () => {
    const fetch = serve({ latitude: 50.89, longitude: 6.02, shares: [{ friendId: 'sam', crewId: null, exact: true }], askAgain: true });
    saveHome('mika', home);
    renderSheet();

    expect(await screen.findByText('Your home is still shown to 1 person. Is that still right?')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Yes, that is right' }));
    expect(fetch.mock.calls.some(([url, init]) => url.endsWith('/home/checked') && init.method === 'POST')).toBe(true);
  });

  it('forgets it on the server too when taken away while shared', async () => {
    const fetch = serve({ latitude: 50.89, longitude: 6.02, shares: [{ friendId: 'sam', crewId: null, exact: true }], askAgain: false });
    saveHome('mika', home);
    renderSheet();

    await screen.findByRole('button', { name: 'Hide from everyone' });
    await userEvent.click(screen.getByRole('button', { name: 'Take away' }));
    await userEvent.click(screen.getByRole('button', { name: 'Yes, take your home away' }));
    await vi.waitFor(() => expect(fetch.mock.calls.some(([url, init]) => url.endsWith('/home') && init.method === 'DELETE')).toBe(true));
    expect(readHome('mika')).toBeNull();
  });
});
