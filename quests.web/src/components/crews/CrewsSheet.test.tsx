import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LocaleContext } from '../../i18n/locale';
import { CrewsSheet } from './CrewsSheet';

const member = (id: string, name: string, isCaptain = false) => ({ id, name, colour: 'Teal', emoji: null, points: 0, isCaptain });
const family = { id: 'family', name: 'Family', isCaptain: true, joinCode: 'AbC-12_xyz90', members: [member('me', 'Jess', true), member('sam', 'Sam')] };
const ok = (data: unknown) => new Response(JSON.stringify({ data, isSuccess: true, errors: [] }), { status: 200 });

function renderSheet() {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <LocaleContext value={{ locale: 'en', setLocale: () => {} }}>
        <CrewsSheet meId="me" meName="Jess" openCrewId={null} onClose={() => {}} />
      </LocaleContext>
    </QueryClientProvider>,
  );
}

describe('CrewsSheet', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('makes a new crew', async () => {
    const fetch = vi.fn().mockImplementation((_url: string, init: RequestInit) =>
      Promise.resolve(init.method === 'POST' ? ok({ ...family, id: 'work', name: 'Work' }) : ok([family])),
    );
    vi.stubGlobal('fetch', fetch);
    renderSheet();

    await userEvent.type(await screen.findByLabelText('Name of the crew'), 'Work');
    await userEvent.click(screen.getByRole('button', { name: 'Make the crew' }));

    const post = fetch.mock.calls.find(([, init]) => init.method === 'POST')!;
    expect(post[0]).toMatch(/\/api\/v1\/crews$/);
    expect(JSON.parse(post[1].body)).toEqual({ name: 'Work' });
  });

  it('asks once more before leaving a crew, and the captain can take someone out', async () => {
    const fetch = vi.fn().mockImplementation((_url: string, init: RequestInit) =>
      Promise.resolve(init.method === 'DELETE' ? new Response(null, { status: 204 }) : ok([family])),
    );
    vi.stubGlobal('fetch', fetch);
    renderSheet();

    expect(await screen.findByText('Sam')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Remove' })).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Leave this crew' }));
    expect(fetch.mock.calls.some(([, init]) => init.method === 'DELETE')).toBe(false);
    await userEvent.click(screen.getByRole('button', { name: 'Yes, leave Family' }));

    const leave = fetch.mock.calls.find(([, init]) => init.method === 'DELETE')!;
    expect(leave[0]).toMatch(/\/api\/v1\/crews\/family\/members\/me$/);
  });
});

describe('CrewsSheet leaderboard', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('ranks the crew by what each earned there', async () => {
    const ranked = { ...family, members: [{ ...member('me', 'Jess', true), points: 25 }, { ...member('sam', 'Sam'), points: 50 }] };
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(ok([ranked])));
    renderSheet();

    const rows = await screen.findAllByRole('listitem');
    expect(rows[0]).toHaveTextContent('Place 1');
    expect(rows[0]).toHaveTextContent('Sam');
    expect(rows[0]).toHaveTextContent('50 pts');
    expect(rows[1]).toHaveTextContent('Place 2');
  });
});
