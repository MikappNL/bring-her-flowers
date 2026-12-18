import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LocaleContext } from './i18n/locale';
import { App } from './App';

// MapLibre needs WebGL, which jsdom lacks; the markers it would get are enough to see what the map shows.
vi.mock('./map/MapView', () => ({
  MapView: ({ markers }: { markers: { id: string }[] }) => (
    <ul aria-label="Map">
      {markers.map((marker) => (
        <li key={marker.id}>{marker.id}</li>
      ))}
    </ul>
  ),
}));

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
    vi.unstubAllGlobals();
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

  it('brings the quests too when the API could not be reached and someone tries again', async () => {
    localStorage.setItem('session', 'key');
    let down = true;
    serve((where) => (down ? Promise.reject(new TypeError('Failed to fetch')) : Promise.resolve(ok(answers[where]))));

    renderApp();

    expect(await screen.findByRole('alert')).toHaveTextContent('We cannot reach the quests right now.');
    // Every failed question has given up by now (no wait between retries here), so none comes back by itself.
    await new Promise((resolve) => setTimeout(resolve, 50));
    down = false;
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByText('tulips')).toBeInTheDocument();
  });
});
