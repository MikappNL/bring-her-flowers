import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LocaleContext } from './i18n/locale';
import { App } from './App';

// MapLibre needs WebGL, which jsdom lacks; the markers it would get are enough to see what the map shows, and a map
// that only notes where it was sent is enough to see where it starts.
const map = vi.hoisted(() => ({ jumpTo: vi.fn(), fitBounds: vi.fn(), flyTo: vi.fn(), once: vi.fn(), getZoom: () => 15 }));
vi.mock('./map/MapView', async () => {
  const { useEffect } = await import('react');
  return {
    MapView: ({ markers, onReady }: { markers: { id: string }[]; onReady: (ready: typeof map) => void }) => {
      useEffect(() => onReady(map), [onReady]);
      return (
        <ul aria-label="Map">
          {markers.map((marker) => (
            <li key={marker.id}>{marker.id}</li>
          ))}
        </ul>
      );
    },
  };
});

const me = { id: 'mika', name: 'Mika', colour: 'Pink', emoji: null, language: 'En', hideCompleted: false, points: 0, email: null, emailOnNewQuest: true, hasAuthenticator: false };
const quest = {
  id: 'tulips', title: 'Bring tulips', kind: 'Flowers', description: null, latitude: 52.37, longitude: 4.89, address: null, points: 10,
  maker: { id: 'eva', name: 'Eva', colour: 'Teal', emoji: null }, crewId: 'family', forWholeCrew: true, isMine: false, shareCode: null,
  invitees: [], completedBy: null, completedOn: null, createdOn: '2026-12-17T10:00:00Z', everyoneCompletes: false, completions: [],
  doneByMe: false, isPublic: false, completionCount: 0, onlyAtSpot: false, atHomeOf: null, startsOn: null, endsOn: null, going: [], goingByMe: false,
};
const answers: Record<string, unknown> = {
  '/me': me,
  '/quests': [quest],
  '/crews': [],
  '/home': { latitude: null, longitude: null, shares: [], askAgain: false },
  '/homes': [],
};
const ok = (data: unknown) => new Response(JSON.stringify({ data, isSuccess: true, errors: [] }), { status: 200 });
const path = (url: string) => new URL(url).pathname.replace('/api/v1', '');

function serve(answer: (path: string) => Promise<Response>) {
  const fetch = vi.fn().mockImplementation((url: string) => answer(path(url)));
  vi.stubGlobal('fetch', fetch);
  return fetch;
}
const asked = (fetch: ReturnType<typeof vi.fn>, where: string) => fetch.mock.calls.filter(([url]) => path(url) === where).length;
const later = (response: Response) => new Promise<Response>((resolve) => setTimeout(() => resolve(response), 50));
// jsdom knows no location, so with quests the map fits them all; the one test quest makes both corners the same.
const onTheQuests = [[quest.longitude, quest.latitude], [quest.longitude, quest.latitude]];

function renderApp() {
  // No wait between retries, so a test sees at once how often a failed question is asked again.
  const client = new QueryClient({ defaultOptions: { queries: { retryDelay: 0 } } });
  render(
    <QueryClientProvider client={client}>
      <LocaleContext value={{ locale: 'en', setLocale: () => {} }}>
        <App />
      </LocaleContext>
    </QueryClientProvider>,
  );
}

describe('App at the start', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.clearAllMocks();
    localStorage.clear();
  });

  it('asks for the quests, crews and homes together with who is signed in, not after it', async () => {
    localStorage.setItem('session', 'key');
    const fetch = serve((where) => (where === '/me' ? new Promise(() => {}) : Promise.resolve(ok(answers[where]))));

    renderApp();

    await waitFor(() => {
      for (const where of ['/quests', '/crews', '/home', '/homes']) expect(asked(fetch, where)).toBe(1);
    });
  });

  it('shows the quests once both answers are in', async () => {
    localStorage.setItem('session', 'key');
    serve((where) => Promise.resolve(ok(answers[where])));

    renderApp();

    expect(await screen.findByText('tulips')).toBeInTheDocument();
    expect(screen.queryByText('example')).not.toBeInTheDocument();
  });

  it('asks nothing on a device that never started, and shows the example', async () => {
    const fetch = serve((where) => Promise.resolve(ok(answers[where])));

    renderApp();

    expect(await screen.findByRole('button', { name: 'Start' })).toBeInTheDocument();
    expect(screen.getByText('example')).toBeInTheDocument();
    expect(fetch).not.toHaveBeenCalled();
  });

  it('asks once with a session the API no longer knows, then starts fresh', async () => {
    localStorage.setItem('session', 'gone');
    const fetch = serve((where) => {
      if (where === '/auth/guest') return Promise.resolve(ok({ key: 'new', me }));
      if (localStorage.getItem('session') !== 'new') return Promise.resolve(new Response(null, { status: 401 }));
      return Promise.resolve(ok(answers[where]));
    });

    renderApp();

    expect(await screen.findByRole('button', { name: 'Start' })).toBeInTheDocument();
    expect(screen.getByText('example')).toBeInTheDocument();
    expect(localStorage.getItem('session')).toBeNull();
    // Asking again cannot help: the session is gone for good.
    await new Promise((resolve) => setTimeout(resolve, 50));
    for (const where of ['/me', '/quests', '/crews', '/home', '/homes']) expect(asked(fetch, where)).toBeLessThanOrEqual(1);

    await userEvent.click(screen.getByRole('button', { name: 'Start' }));
    await userEvent.type(screen.getByLabelText('Your name'), 'Mika');
    await userEvent.click(screen.getByRole('button', { name: 'Start playing' }));
    expect(await screen.findByText('tulips')).toBeInTheDocument();
  });

  it('asks everything once when the API cannot be reached, and nothing more until someone tries again', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    localStorage.setItem('session', 'key');
    const fetch = serve(() => Promise.reject(new TypeError('Failed to fetch')));

    renderApp();

    expect(await screen.findByRole('alert')).toHaveTextContent('We cannot reach the quests right now.');
    // Retries and the homes' minute go by; the API is out of reach, so asking again by themselves cannot help.
    await vi.advanceTimersByTimeAsync(61_000);
    for (const where of ['/me', '/quests', '/crews', '/home', '/homes']) expect(asked(fetch, where)).toBe(1);
  });

  it('brings the quests too when the API could not be reached and someone tries again, and starts the map on them', async () => {
    localStorage.setItem('session', 'key');
    let down = true;
    // Back up, the quests come in a moment after who is signed in, as they can on a real network.
    serve((where) => (down ? Promise.reject(new TypeError('Failed to fetch')) : where === '/quests' ? later(ok(answers[where])) : Promise.resolve(ok(answers[where]))));

    renderApp();

    expect(await screen.findByRole('alert')).toHaveTextContent('We cannot reach the quests right now.');
    // Long enough for any question that would ask again by itself to give up (no wait between retries here).
    await new Promise((resolve) => setTimeout(resolve, 50));
    down = false;
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByText('tulips')).toBeInTheDocument();
    await waitFor(() => expect(map.fitBounds).toHaveBeenCalledWith(onTheQuests, expect.anything()));
  });

  it('starts the map on the quests of an account signed into after the session had expired', async () => {
    localStorage.setItem('session', 'gone');
    serve((where) => {
      if (where === '/auth/email') return Promise.resolve(new Response(null, { status: 204 }));
      if (where === '/auth/email/sign-in') return Promise.resolve(ok({ key: 'new', me }));
      if (localStorage.getItem('session') !== 'new') return Promise.resolve(new Response(null, { status: 401 }));
      return where === '/quests' ? later(ok(answers[where])) : Promise.resolve(ok(answers[where]));
    });

    renderApp();

    await userEvent.click(await screen.findByRole('button', { name: 'Start' }));
    await userEvent.click(screen.getByRole('button', { name: 'Played before? Sign in' }));
    await userEvent.type(screen.getByLabelText('Your e-mail address'), 'mika@example.com');
    await userEvent.click(screen.getByRole('button', { name: 'Send me a code' }));
    await userEvent.type(await screen.findByLabelText('Code from the e-mail'), '123456');
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(await screen.findByText('tulips')).toBeInTheDocument();
    await waitFor(() => expect(map.fitBounds).toHaveBeenCalledWith(onTheQuests, expect.anything()));
  });
});
