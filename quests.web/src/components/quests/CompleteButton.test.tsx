import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LocaleContext } from '../../i18n/locale';
import { CompleteButton } from './CompleteButton';

const done = { id: 'q1', points: 50, completedBy: { id: 'sam', name: 'Sam' } };
// Onze Lieve Vrouweplein, Maastricht; a degree of latitude is about 111 km.
const spot = { latitude: 50.8487, longitude: 5.6939 };

function stubApi() {
  const fetch = vi.fn().mockResolvedValue(new Response(JSON.stringify({ data: done, isSuccess: true, errors: [] }), { status: 200 }));
  vi.stubGlobal('fetch', fetch);
  return fetch;
}

function stubPhoneAt(metresNorth: number) {
  const fix = { coords: { latitude: spot.latitude + metresNorth / 111_195, longitude: spot.longitude, accuracy: 10 } };
  vi.stubGlobal('navigator', { ...navigator, geolocation: { getCurrentPosition: (ok: PositionCallback) => ok(fix as GeolocationPosition) } });
}

function renderButton(onlyAtSpot: boolean, handlers: { onCompleted?: () => void; onTooFar?: () => void } = {}, startsOn: string | null = null) {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <LocaleContext value={{ locale: 'nl', setLocale: () => {} }}>
        <CompleteButton
          quest={{ id: 'q1', ...spot, onlyAtSpot, startsOn, endsOn: null, everyoneCompletes: false, isPublic: false, going: [], goingByMe: false }}
          onCompleted={handlers.onCompleted ?? (() => {})}
          onTooFar={handlers.onTooFar ?? (() => {})}
        />
      </LocaleContext>
    </QueryClientProvider>,
  );
}

describe('CompleteButton', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('says how long a quest still waits for its start instead of offering to tick it off', () => {
    renderButton(false, {}, new Date(Date.now() + 3.5 * 60 * 60 * 1000).toISOString());

    expect(screen.getByText('Begint over 3 uur')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Gedaan!' })).not.toBeInTheDocument();
  });

  it('ticks the quest off and hands back the done quest', async () => {
    const fetch = stubApi();
    const onCompleted = vi.fn();
    renderButton(false, { onCompleted });

    await userEvent.click(screen.getByRole('button', { name: 'Gedaan!' }));

    expect(fetch.mock.calls[0][0]).toMatch(/\/quests\/q1\/complete$/);
    expect(fetch.mock.calls[0][1].method).toBe('POST');
    expect(onCompleted).toHaveBeenCalledWith(done);
  });

  it('ticks a quest for the spot off when the phone is there', async () => {
    const fetch = stubApi();
    stubPhoneAt(100);
    renderButton(true);

    await userEvent.click(screen.getByRole('button', { name: 'Gedaan!' }));

    expect(fetch).toHaveBeenCalledOnce();
  });

  it('says how far the spot still is, and sends nothing', async () => {
    const fetch = stubApi();
    stubPhoneAt(1300);
    const onTooFar = vi.fn();
    renderButton(true, { onTooFar });

    await userEvent.click(screen.getByRole('button', { name: 'Gedaan!' }));

    expect(await screen.findByText('Je bent nog 1,3 km van de plek')).toBeInTheDocument();
    expect(onTooFar).toHaveBeenCalledWith(expect.objectContaining({ accuracy: 10 }));
    expect(fetch).not.toHaveBeenCalled();
  });

  it('explains how to allow the location when it was refused', async () => {
    const fetch = stubApi();
    const refuse = (_: PositionCallback, fail: PositionErrorCallback) => fail({ code: 1 } as GeolocationPositionError);
    vi.stubGlobal('navigator', { ...navigator, geolocation: { getCurrentPosition: refuse } });
    renderButton(true);

    await userEvent.click(screen.getByRole('button', { name: 'Gedaan!' }));

    expect(await screen.findByText('Questpin mag niet zien waar je bent')).toBeInTheDocument();
    expect(fetch).not.toHaveBeenCalled();
  });
});
