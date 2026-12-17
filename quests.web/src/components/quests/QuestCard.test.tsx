import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { LocaleContext } from '../../i18n/locale';
import { QuestCard } from './QuestCard';

const quest = {
  title: 'Bring her coffee',
  description: null,
  points: 50,
  latitude: 50.8913,
  longitude: 6.0201,
  address: null,
  maker: { id: 'm', name: 'Mika', colour: 'pink', emoji: null },
  completedBy: null,
  everyoneCompletes: false,
  completions: 0,
  doneByMe: false,
} as unknown as Parameters<typeof QuestCard>[0]['quest'];

function renderCard(onClose?: () => void) {
  render(
    <LocaleContext value={{ locale: 'en', setLocale: () => {} }}>
      <QuestCard quest={quest} onClose={onClose} />
    </LocaleContext>,
  );
}

describe('QuestCard', () => {
  it('shows when a quest can be done, and that it ended', () => {
    const year = new Date().getFullYear() + 1;
    const { unmount } = render(
      <LocaleContext value={{ locale: 'en', setLocale: () => {} }}>
        <QuestCard quest={{ ...quest, startsOn: new Date(year, 11, 19, 19, 30).toISOString(), endsOn: new Date(year, 11, 19, 23).toISOString() }} />
      </LocaleContext>,
    );
    expect(screen.getByText(/19 Dec \d{4}, 19:30 – 23:00/)).toBeInTheDocument();
    unmount();

    render(
      <LocaleContext value={{ locale: 'en', setLocale: () => {} }}>
        <QuestCard quest={{ ...quest, startsOn: null, endsOn: new Date(2026, 0, 2, 23).toISOString() }} />
      </LocaleContext>,
    );
    expect(screen.getByText(/^Ended /)).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /route/i })).not.toBeInTheDocument();
  });

  it('says who is in on an event, the person looking first, until it ends', () => {
    const start = new Date(Date.now() + 2 * 86_400_000).toISOString();
    const event = { ...quest, everyoneCompletes: true, completions: [], isPublic: false, startsOn: start, endsOn: null };
    const lisa = { id: 'lisa', name: 'Lisa', colour: 'Green', emoji: null } as const;
    const me = { id: 'me', name: 'Mika', colour: 'Blue', emoji: null } as const;
    const { unmount } = render(
      <LocaleContext value={{ locale: 'en', setLocale: () => {} }}>
        <QuestCard quest={{ ...event, going: [lisa, me] }} viewerId="me" />
      </LocaleContext>,
    );
    expect(screen.getByText('You and Lisa are in')).toBeInTheDocument();
    unmount();

    // The maker hears it when nobody is in yet; someone else sees nothing until someone is.
    const { unmount: unmountMaker } = render(
      <LocaleContext value={{ locale: 'en', setLocale: () => {} }}>
        <QuestCard quest={{ ...event, going: [], isMine: true }} />
      </LocaleContext>,
    );
    expect(screen.getByText("Nobody's in yet")).toBeInTheDocument();
    unmountMaker();

    render(
      <LocaleContext value={{ locale: 'en', setLocale: () => {} }}>
        <QuestCard quest={{ ...event, going: [lisa], startsOn: null }} />
      </LocaleContext>,
    );
    expect(screen.queryByText('Lisa is in')).not.toBeInTheDocument();
  });

  it('closes with its cross', async () => {
    const onClose = vi.fn();
    renderCard(onClose);

    await userEvent.click(screen.getByRole('button', { name: 'Close' }));

    expect(onClose).toHaveBeenCalledOnce();
  });

  it('has no cross where it cannot close', () => {
    renderCard();

    expect(screen.queryByRole('button', { name: 'Close' })).toBeNull();
  });

  it('says before anyone goes that it is ticked off at the spot', () => {
    render(
      <LocaleContext value={{ locale: 'nl', setLocale: () => {} }}>
        <QuestCard quest={{ ...quest, onlyAtSpot: true }} />
      </LocaleContext>,
    );

    expect(screen.getByText('Afvinken op de plek zelf, binnen 150 m')).toBeInTheDocument();
  });

  it('offers a route to the place, named after its address', () => {
    render(
      <LocaleContext value={{ locale: 'nl', setLocale: () => {} }}>
        <QuestCard quest={{ ...quest, address: 'Markt 4, Hoensbroek' }} />
      </LocaleContext>,
    );

    const route = screen.getByRole('link', { name: 'Route naar Markt 4, Hoensbroek in je kaarten-app' });
    expect(route).toHaveAttribute('href', 'https://www.google.com/maps/dir/?api=1&destination=50.8913,6.0201');
    expect(route).toHaveAttribute('target', '_blank');
  });

  it('names the route after the quest when it has no address', () => {
    renderCard();

    expect(screen.getByRole('link', { name: 'Route to Bring her coffee in your maps app' })).toBeInTheDocument();
  });

  it('offers no route once the quest is done', () => {
    render(
      <LocaleContext value={{ locale: 'en', setLocale: () => {} }}>
        <QuestCard quest={{ ...quest, completedBy: quest.maker }} />
      </LocaleContext>,
    );

    expect(screen.queryByRole('link', { name: /Route/ })).toBeNull();
  });
});
