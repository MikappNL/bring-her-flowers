import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LocaleContext } from '../../i18n/locale';
import { CrewsSheet } from './CrewsSheet';

const member = (id: string, name: string, isCaptain = false) => ({ id, name, colour: 'Teal', emoji: null, points: 0, isCaptain });
const family = { id: 'family', name: 'Family', isCaptain: true, joinCode: 'AbC-12_xyz90', members: [member('me', 'Jess', true), member('sam', 'Sam')], colour: 'Teal', emblem: 'Star', hangout: null };
const work = { id: 'work', name: 'Work', isCaptain: false, joinCode: 'XyZ-12_abc90', members: [member('me', 'Jess'), member('rik', 'Rik', true), member('eva', 'Eva')], colour: 'Yellow', emblem: 'Flame', hangout: { latitude: 50.85, longitude: 5.69 } };
const ok = (data: unknown) => new Response(JSON.stringify({ data, isSuccess: true, errors: [] }), { status: 200 });
const noFriends = { friends: [], requests: [], asked: [], blocked: [] };

/** Answers the friends list itself, so each test's own fetch only sees the calls about crews. */
function serve(crewsFetch: ReturnType<typeof vi.fn>, friends: unknown = noFriends) {
  vi.stubGlobal('fetch', (url: string, init: RequestInit) =>
    /\/friends$/.test(url) && init.method === 'GET' ? Promise.resolve(ok(friends)) : crewsFetch(url, init),
  );
}

function renderSheet(openCrewId: string | null = null, onPlaceHangout = vi.fn(), startOnFriends = false) {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <LocaleContext value={{ locale: 'en', setLocale: () => {} }}>
        <CrewsSheet meId="me" meName="Jess" openCrewId={openCrewId} startOnFriends={startOnFriends} onClose={() => {}} onPlaceHangout={onPlaceHangout} onQuestFor={() => {}} />
      </LocaleContext>
    </QueryClientProvider>,
  );
}

describe('CrewsSheet overview', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('shows each crew as a card of its own, and opens one on a tap', async () => {
    serve(vi.fn().mockResolvedValue(ok([family, work])));
    renderSheet();

    const familyCard = await screen.findByRole('button', { name: /Family/ });
    expect(familyCard).toHaveTextContent('2 people');
    expect(screen.getByRole('button', { name: /Work/ })).toHaveTextContent('3 people');
    expect(screen.queryByText('Leaderboard')).not.toBeInTheDocument();

    await userEvent.click(familyCard);
    expect(screen.getByRole('heading', { name: 'Family' })).toBeInTheDocument();
    expect(screen.getByText('Leaderboard')).toBeInTheDocument();
    expect(screen.queryByText('Work')).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'All crews' }));
    expect(screen.getByRole('button', { name: /Work/ })).toBeInTheDocument();
  });

  it('opens straight on the crew the map shows', async () => {
    serve(vi.fn().mockResolvedValue(ok([family, work])));
    renderSheet('work');

    expect(await screen.findByRole('heading', { name: 'Work' })).toBeInTheDocument();
    expect(screen.getByText('Rik')).toBeInTheDocument();
  });

  it('makes a new crew from a button, not a form that is always open', async () => {
    const fetch = vi.fn().mockImplementation((_url: string, init: RequestInit) =>
      Promise.resolve(init.method === 'POST' ? ok({ ...family, id: 'club', name: 'Club' }) : ok([family])),
    );
    serve(fetch);
    renderSheet();

    await screen.findByRole('button', { name: /Family/ });
    expect(screen.queryByLabelText('Name of the crew')).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'New crew' }));
    await userEvent.type(screen.getByLabelText('Name of the crew'), 'Club');
    await userEvent.click(screen.getByRole('button', { name: 'Make the crew' }));

    const post = fetch.mock.calls.find(([, init]) => init.method === 'POST')!;
    expect(post[0]).toMatch(/\/api\/v1\/crews$/);
    expect(JSON.parse(post[1].body)).toEqual({ name: 'Club' });
  });
});

describe('CrewsSheet detail', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('asks once more before leaving a crew, and the captain can take someone out', async () => {
    const fetch = vi.fn().mockImplementation((_url: string, init: RequestInit) =>
      Promise.resolve(init.method === 'DELETE' ? new Response(null, { status: 204 }) : ok([family])),
    );
    serve(fetch);
    renderSheet('family');

    expect(await screen.findByText('Sam')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Remove Sam' }));
    expect(screen.getByText(/The quests Sam made in this crew go with them/)).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Leave this crew' }));
    expect(fetch.mock.calls.some(([, init]) => init.method === 'DELETE')).toBe(false);
    await userEvent.click(screen.getByRole('button', { name: 'Yes, leave Family' }));

    const leave = fetch.mock.calls.find(([, init]) => init.method === 'DELETE')!;
    expect(leave[0]).toMatch(/\/api\/v1\/crews\/family\/members\/me$/);
  });

  it('says the crew goes when the last one leaves', async () => {
    const alone = { ...family, members: [member('me', 'Jess', true)] };
    serve(vi.fn().mockResolvedValue(ok([alone])));
    renderSheet('family');

    await userEvent.click(await screen.findByRole('button', { name: 'Leave this crew' }));
    expect(screen.getByText(/You are the last one in Family: the crew and its quests go/)).toBeInTheDocument();
  });

  it('ranks the crew by what each earned there', async () => {
    const ranked = { ...family, members: [{ ...member('me', 'Jess', true), points: 25 }, { ...member('sam', 'Sam'), points: 50 }] };
    serve(vi.fn().mockResolvedValue(ok([ranked])));
    renderSheet('family');

    const board = await screen.findByRole('list', { name: 'Leaderboard' });
    const rows = within(board).getAllByRole('listitem');
    expect(rows[0]).toHaveTextContent('Place 1');
    expect(rows[0]).toHaveTextContent('Sam');
    expect(rows[0]).toHaveTextContent('50 pts');
    expect(rows[1]).toHaveTextContent('Place 2');
  });

  it('lets the captain pick the crew colour and emblem', async () => {
    const fetch = vi.fn().mockImplementation((_url: string, init: RequestInit) =>
      Promise.resolve(init.method === 'PUT' ? ok({ ...family, colour: 'Coral', emblem: 'Anchor' }) : ok([family, work])),
    );
    serve(fetch);
    renderSheet('family');

    await userEvent.click(await screen.findByRole('button', { name: 'Colour and emblem' }));
    expect(screen.getByRole('radio', { name: 'Teal' })).toBeChecked();
    await userEvent.click(screen.getByRole('radio', { name: 'Coral' }));
    await userEvent.click(screen.getByRole('radio', { name: 'Anchor' }));
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));

    const put = fetch.mock.calls.find(([, init]) => init.method === 'PUT')!;
    expect(put[0]).toMatch(/\/api\/v1\/crews\/family\/look$/);
    expect(JSON.parse(put[1].body)).toEqual({ colour: 'Coral', emblem: 'Anchor' });
  });

  it('leaves the colour and emblem to the captain', async () => {
    serve(vi.fn().mockResolvedValue(ok([family, work])));
    renderSheet('work');

    expect(await screen.findByText('Rik')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Colour and emblem' })).not.toBeInTheDocument();
  });

  it('lets the captain put a hangout on the map', async () => {
    serve(vi.fn().mockResolvedValue(ok([family, work])));
    const onPlaceHangout = vi.fn();
    renderSheet('family', onPlaceHangout);

    await userEvent.click(await screen.findByRole('button', { name: 'Put a hangout on the map' }));
    expect(onPlaceHangout).toHaveBeenCalledWith('family');
  });

  it('shows everyone the crew hangout and what it grows into', async () => {
    serve(vi.fn().mockResolvedValue(ok([family, work])));
    renderSheet('work');

    expect(await screen.findByText('Caravan')).toBeInTheDocument();
    expect(screen.getByText('At 4 people it becomes a clubhouse.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Move' })).not.toBeInTheDocument();
  });

  it('asks someone from the crew to be friends, once', async () => {
    const fetch = vi.fn().mockImplementation((_url: string, init: RequestInit) =>
      Promise.resolve(init.method === 'POST' ? new Response(null, { status: 204 }) : ok([work])),
    );
    serve(fetch, { ...noFriends, friends: [{ ...member('rik', 'Rik'), points: 0 }], asked: ['eva'] });
    renderSheet('work');

    expect(await screen.findByText('Rik')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Ask Rik to be friends' })).not.toBeInTheDocument();
    expect(await screen.findByRole('button', { name: 'Eva: asked' })).toBeDisabled();
  });
});

describe('CrewsSheet friends', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('switches between crews and friends', async () => {
    serve(vi.fn().mockResolvedValue(ok([family, work])));
    renderSheet();

    expect(await screen.findByRole('heading', { name: 'People' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('tab', { name: 'Friends' }));
    expect(await screen.findByRole('button', { name: 'Invite a friend' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Family/ })).not.toBeInTheDocument();
  });

  it('opens on friends when someone asked', async () => {
    serve(vi.fn().mockResolvedValue(ok([family])), { ...noFriends, requests: [{ id: 'req', from: member('lisa', 'Lisa'), crewName: null }] });
    renderSheet(null, vi.fn(), true);

    expect(await screen.findByText('Lisa wants to be friends')).toBeInTheDocument();
  });

  it('asks a crew mate to be friends from the leaderboard', async () => {
    const fetch = vi.fn().mockImplementation((_url: string, init: RequestInit) =>
      Promise.resolve(init.method === 'POST' ? new Response(null, { status: 204 }) : ok([family])),
    );
    serve(fetch);
    renderSheet('family');

    await userEvent.click(await screen.findByRole('button', { name: 'Ask Sam to be friends' }));
    const post = fetch.mock.calls.find(([, init]) => init.method === 'POST')!;
    expect(post[0]).toMatch(/\/api\/v1\/friends\/requests$/);
    expect(JSON.parse(post[1].body)).toEqual({ userId: 'sam' });
  });
});
