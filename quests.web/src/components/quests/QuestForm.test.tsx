import { fireEvent, render, screen } from '@testing-library/react';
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
          <QuestForm crews={[]} crewId={null} meId="me" place={{ latitude: 50.89, longitude: 6.02, address: 'Hoofdstraat 1, Landgraaf' }} onDone={onDone} onClose={() => {}} />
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
      forWholeCrew: false,
      inviteeIds: [],
      everyoneCompletes: false,
      isPublic: false,
      onlyAtSpot: false,
      times: { startsOn: null, endsOn: null },
    });
    expect(onDone).toHaveBeenCalledWith(saved);
  });

  it('sends a start and an end, in UTC, once their switches are on', async () => {
    const fetch = vi.fn().mockResolvedValue(new Response(JSON.stringify({ data: { id: 'q1' }, isSuccess: true, errors: [] }), { status: 200 }));
    vi.stubGlobal('fetch', fetch);

    render(
      <QueryClientProvider client={new QueryClient()}>
        <LocaleContext value={{ locale: 'nl', setLocale: () => {} }}>
          <QuestForm crews={[]} crewId={null} meId="me" place={{ latitude: 50.89, longitude: 6.02, address: null }} onDone={() => {}} onClose={() => {}} />
        </LocaleContext>
      </QueryClientProvider>,
    );

    await userEvent.type(screen.getByLabelText('Wat is de quest?'), 'Neem snacks mee');
    expect(screen.getByText('Altijd, vanaf nu')).toBeInTheDocument();
    await userEvent.click(screen.getByText('Tijd'));
    await userEvent.click(screen.getByRole('switch', { name: 'Begint op' }));
    // A year ahead, so the end never lies in the past whenever the test runs.
    const year = new Date().getFullYear() + 1;
    // jsdom has no picker for a date and time field, so the test sets its value as the phone's picker would.
    fireEvent.change(screen.getByLabelText('Begint op', { selector: 'input' }), { target: { value: `${year}-12-19T19:30` } });
    await userEvent.click(screen.getByRole('switch', { name: 'Verloopt op' }));
    fireEvent.change(screen.getByLabelText('Verloopt op', { selector: 'input' }), { target: { value: `${year}-12-19T23:00` } });
    await userEvent.click(screen.getByRole('button', { name: 'Zet de quest neer' }));

    expect(JSON.parse(fetch.mock.calls[0][1].body).times).toEqual({
      startsOn: new Date(year, 11, 19, 19, 30).toISOString(),
      endsOn: new Date(year, 11, 19, 23).toISOString(),
    });
  });

  it('refuses an end before the start without asking the API', async () => {
    const fetch = vi.fn();
    vi.stubGlobal('fetch', fetch);
    const year = new Date().getFullYear() + 1;
    const quest = { id: 'q1', title: 'Neem snacks mee', kind: 'Food', description: null, latitude: 50.89, longitude: 6.02, address: null, points: 25, crewId: 'c', forWholeCrew: true, invitees: [], isPublic: false, onlyAtSpot: false, atHomeOf: null,
      startsOn: new Date(year, 11, 19, 23).toISOString(), endsOn: new Date(year, 11, 19, 19).toISOString() } as unknown as Parameters<typeof QuestForm>[0]['quest'];

    render(
      <QueryClientProvider client={new QueryClient()}>
        <LocaleContext value={{ locale: 'nl', setLocale: () => {} }}>
          <QuestForm quest={quest} crews={[]} crewId={null} meId="me" place={{ latitude: 50.89, longitude: 6.02, address: null }} onDone={() => {}} onClose={() => {}} />
        </LocaleContext>
      </QueryClientProvider>,
    );

    expect(screen.getByRole('alert')).toHaveTextContent('Het einde moet na de start komen.');
    await userEvent.click(screen.getByRole('button', { name: 'Opslaan' }));
    expect(fetch).not.toHaveBeenCalled();
  });

  it('sends it to the people picked from the crew', async () => {
    const fetch = vi.fn().mockResolvedValue(new Response(JSON.stringify({ data: { id: 'q1' }, isSuccess: true, errors: [] }), { status: 200 }));
    vi.stubGlobal('fetch', fetch);
    const member = (id: string, name: string) => ({ id, name, colour: 'Teal' as const, emoji: null, points: 0, isCaptain: false });
    const crews = [{ id: 'family', name: 'Family', isCaptain: true, joinCode: 'AbC-12_xyz90', members: [member('me', 'Jess'), member('sam', 'Sam'), member('alex', 'Alex')] }];

    render(
      <QueryClientProvider client={new QueryClient()}>
        <LocaleContext value={{ locale: 'en', setLocale: () => {} }}>
          <QuestForm crews={crews} crewId={null} meId="me" place={{ latitude: 50.89, longitude: 6.02, address: null }} onDone={() => {}} onClose={() => {}} />
        </LocaleContext>
      </QueryClientProvider>,
    );

    await userEvent.type(screen.getByLabelText('What is the quest?'), 'Walk the dog');
    expect(screen.queryByRole('checkbox', { name: 'Jess' })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('radio', { name: 'Only who I pick' }));
    await userEvent.click(screen.getByRole('checkbox', { name: 'Alex' }));
    await userEvent.click(screen.getByRole('button', { name: 'Drop the quest' }));

    const body = JSON.parse(fetch.mock.calls[0][1].body);
    expect(body).toMatchObject({ crewId: 'family', forWholeCrew: false, inviteeIds: ['alex'] });
  });

  it('goes to the whole crew the map shows, or another one picked', async () => {
    const fetch = vi.fn().mockResolvedValue(new Response(JSON.stringify({ data: { id: 'q1' }, isSuccess: true, errors: [] }), { status: 200 }));
    vi.stubGlobal('fetch', fetch);
    const crew = (id: string, name: string) => ({ id, name, isCaptain: true, joinCode: 'AbC-12_xyz90', members: [] });

    render(
      <QueryClientProvider client={new QueryClient()}>
        <LocaleContext value={{ locale: 'en', setLocale: () => {} }}>
          <QuestForm crews={[crew('family', 'Family'), crew('work', 'Work')]} crewId="work" meId="me" place={{ latitude: 50.89, longitude: 6.02, address: null }} onDone={() => {}} onClose={() => {}} />
        </LocaleContext>
      </QueryClientProvider>,
    );

    expect(screen.getByRole('radio', { name: /Everyone in Work/ })).toBeChecked();
    await userEvent.type(screen.getByLabelText('What is the quest?'), 'Cake on Friday');
    await userEvent.selectOptions(screen.getByLabelText('Crew'), 'Family');
    await userEvent.click(screen.getByRole('button', { name: 'Drop the quest' }));

    expect(JSON.parse(fetch.mock.calls[0][1].body)).toMatchObject({ crewId: 'family', forWholeCrew: true, inviteeIds: [] });
  });

  it('lets everyone complete it on their own', async () => {
    const fetch = vi.fn().mockResolvedValue(new Response(JSON.stringify({ data: { id: 'q1' }, isSuccess: true, errors: [] }), { status: 200 }));
    vi.stubGlobal('fetch', fetch);

    render(
      <QueryClientProvider client={new QueryClient()}>
        <LocaleContext value={{ locale: 'en', setLocale: () => {} }}>
          <QuestForm crews={[]} crewId={null} meId="me" place={{ latitude: 50.89, longitude: 6.02, address: null }} onDone={() => {}} onClose={() => {}} />
        </LocaleContext>
      </QueryClientProvider>,
    );

    expect(screen.getByRole('radio', { name: /One person, for everyone/ })).toBeChecked();
    await userEvent.type(screen.getByLabelText('What is the quest?'), 'Ride the roller coaster');
    await userEvent.click(screen.getByRole('radio', { name: /Everyone, each on their own/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Drop the quest' }));

    expect(JSON.parse(fetch.mock.calls[0][1].body)).toMatchObject({ everyoneCompletes: true });
  });

  it('makes a quest for anyone with the QR code, which everyone does on their own', async () => {
    const fetch = vi.fn().mockResolvedValue(new Response(JSON.stringify({ data: { id: 'q1' }, isSuccess: true, errors: [] }), { status: 200 }));
    vi.stubGlobal('fetch', fetch);

    render(
      <QueryClientProvider client={new QueryClient()}>
        <LocaleContext value={{ locale: 'en', setLocale: () => {} }}>
          <QuestForm crews={[]} crewId={null} meId="me" place={{ latitude: 50.89, longitude: 6.02, address: null }} onDone={() => {}} onClose={() => {}} />
        </LocaleContext>
      </QueryClientProvider>,
    );

    await userEvent.type(screen.getByLabelText('What is the quest?'), 'Treat yourself');
    await userEvent.click(screen.getByRole('radio', { name: /Anyone with the QR code/ }));
    expect(screen.queryByText('Who completes it?')).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Drop the quest' }));

    const body = JSON.parse(fetch.mock.calls[0][1].body);
    expect(body).toMatchObject({ isPublic: true, everyoneCompletes: true, forWholeCrew: true, inviteeIds: [] });
  });

  it('lets the maker choose that it is ticked off at the spot, and change that later', async () => {
    const fetch = vi.fn().mockResolvedValue(new Response(JSON.stringify({ data: { id: 'q1' }, isSuccess: true, errors: [] }), { status: 200 }));
    vi.stubGlobal('fetch', fetch);
    const place = { latitude: 50.89, longitude: 6.02, address: null };
    const { unmount } = render(
      <QueryClientProvider client={new QueryClient()}>
        <LocaleContext value={{ locale: 'en', setLocale: () => {} }}>
          <QuestForm crews={[]} crewId={null} meId="me" place={place} onDone={() => {}} onClose={() => {}} />
        </LocaleContext>
      </QueryClientProvider>,
    );

    await userEvent.type(screen.getByLabelText('What is the quest?'), 'Meet me at the fountain');
    const spotSwitch = screen.getByRole('switch', { name: 'Only tick off at the spot' });
    expect(spotSwitch).not.toBeChecked();
    await userEvent.click(spotSwitch);
    await userEvent.click(screen.getByRole('button', { name: 'Drop the quest' }));
    expect(JSON.parse(fetch.mock.calls[0][1].body)).toMatchObject({ onlyAtSpot: true });
    unmount();

    const quest = { id: 'q1', title: 'Meet me at the fountain', kind: 'Other', description: null, ...place, points: 25, crewId: 'c1', forWholeCrew: true, invitees: [], isPublic: false, onlyAtSpot: true };
    render(
      <QueryClientProvider client={new QueryClient()}>
        <LocaleContext value={{ locale: 'en', setLocale: () => {} }}>
          <QuestForm quest={quest as never} crews={[]} crewId={null} meId="me" place={place} onDone={() => {}} onClose={() => {}} />
        </LocaleContext>
      </QueryClientProvider>,
    );
    await userEvent.click(screen.getByRole('switch', { name: 'Only tick off at the spot' }));
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    const [url, init] = fetch.mock.calls[1];
    expect(url).toMatch(/\/quests\/q1$/);
    expect(JSON.parse(init.body)).toMatchObject({ onlyAtSpot: false });
  });

  it('starts a quest for a friend with only that friend picked', async () => {
    const fetch = vi.fn().mockResolvedValue(new Response(JSON.stringify({ data: { id: 'q1' }, isSuccess: true, errors: [] }), { status: 200 }));
    vi.stubGlobal('fetch', fetch);
    const member = (id: string, name: string) => ({ id, name, colour: 'Teal' as const, emoji: null, points: 0, isCaptain: false });
    const crews = [{ id: 'duo', name: 'Jess & Sam', isCaptain: true, joinCode: 'AbC-12_xyz90', members: [member('me', 'Jess'), member('sam', 'Sam')] }];

    render(
      <QueryClientProvider client={new QueryClient()}>
        <LocaleContext value={{ locale: 'en', setLocale: () => {} }}>
          <QuestForm crews={crews} crewId="duo" inviteeId="sam" meId="me" place={{ latitude: 50.89, longitude: 6.02, address: null }} onDone={() => {}} onClose={() => {}} />
        </LocaleContext>
      </QueryClientProvider>,
    );

    await userEvent.type(screen.getByLabelText('What is the quest?'), 'Bring her coffee');
    await userEvent.click(screen.getByRole('button', { name: 'Drop the quest' }));

    expect(JSON.parse(fetch.mock.calls[0][1].body)).toEqual(expect.objectContaining({ crewId: 'duo', forWholeCrew: false, inviteeIds: ['sam'] }));
  });

  it("drops a quest at a friend's home only for people picked, without an address", async () => {
    const fetch = vi.fn().mockResolvedValue(new Response(JSON.stringify({ data: { id: 'q1' }, isSuccess: true, errors: [] }), { status: 200 }));
    vi.stubGlobal('fetch', fetch);
    const member = (id: string, name: string) => ({ id, name, colour: 'Teal' as const, emoji: null, points: 0, isCaptain: false });
    const crews = [{ id: 'duo', name: 'Jess & Sam', isCaptain: true, joinCode: 'AbC-12_xyz90', members: [member('me', 'Jess'), member('sam', 'Sam')] }];
    const sam = { id: 'sam', name: 'Sam', colour: 'Teal' as const, emoji: null };

    render(
      <QueryClientProvider client={new QueryClient()}>
        <LocaleContext value={{ locale: 'en', setLocale: () => {} }}>
          <QuestForm crews={crews} crewId="duo" inviteeId="sam" homeOf={sam} meId="me" place={{ latitude: 50.89, longitude: 6.02, address: null }} onDone={() => {}} onClose={() => {}} />
        </LocaleContext>
      </QueryClientProvider>,
    );

    expect(screen.getByText("At Sam's home")).toBeInTheDocument();
    expect(screen.queryByLabelText('Address (optional)')).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/Everyone in/)).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/Anyone with the QR code/)).not.toBeInTheDocument();
    await userEvent.type(screen.getByLabelText('What is the quest?'), 'Bring her flowers');
    await userEvent.click(screen.getByRole('button', { name: 'Drop the quest' }));

    expect(JSON.parse(fetch.mock.calls[0][1].body)).toEqual(
      expect.objectContaining({ crewId: 'duo', forWholeCrew: false, inviteeIds: ['sam'], atHomeOf: 'sam', isPublic: false }),
    );
  });

  it('warns that a quest at your own home shows where you live', () => {
    const home = { latitude: 50.89, longitude: 6.02 };
    const { rerender } = render(
      <QueryClientProvider client={new QueryClient()}>
        <LocaleContext value={{ locale: 'en', setLocale: () => {} }}>
          <QuestForm crews={[]} crewId={null} meId="me" ownHome={home} place={{ latitude: 50.89005, longitude: 6.02, address: null }} onDone={() => {}} onClose={() => {}} />
        </LocaleContext>
      </QueryClientProvider>,
    );
    expect(screen.getByText('Whoever sees this quest also sees where you live.')).toBeInTheDocument();

    rerender(
      <QueryClientProvider client={new QueryClient()}>
        <LocaleContext value={{ locale: 'en', setLocale: () => {} }}>
          <QuestForm crews={[]} crewId={null} meId="me" ownHome={home} place={{ latitude: 50.9, longitude: 6.02, address: null }} onDone={() => {}} onClose={() => {}} />
        </LocaleContext>
      </QueryClientProvider>,
    );
    expect(screen.queryByText('Whoever sees this quest also sees where you live.')).not.toBeInTheDocument();
  });
});
