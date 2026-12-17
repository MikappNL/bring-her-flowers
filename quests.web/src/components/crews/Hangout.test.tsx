import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { LocaleContext } from '../../i18n/locale';
import { HangoutCard, HangoutPin } from './Hangout';

const member = (id: string, name: string) => ({ id, name, colour: 'Teal' as const, emoji: null, points: 0, isCaptain: false });
const crew = {
  id: 'friends',
  name: 'Friends',
  isCaptain: false,
  joinCode: 'x',
  colour: 'Yellow' as const,
  emblem: 'Flame' as const,
  hangout: { latitude: 50.85, longitude: 5.69 },
  members: [member('a', 'Ann'), member('b', 'Bo'), member('c', 'Cas'), member('d', 'Dee')],
};

function inEnglish(node: React.ReactNode) {
  return render(<LocaleContext value={{ locale: 'en', setLocale: () => {} }}>{node}</LocaleContext>);
}

describe('Hangout', () => {
  it('grows with the crew: four people have a clubhouse', () => {
    inEnglish(<HangoutPin crew={crew} selected={false} onSelect={() => {}} />);
    expect(screen.getByRole('button', { name: 'Hangout of Friends: clubhouse' })).toBeInTheDocument();
  });

  it('shows the crew and starts a quest right there', async () => {
    const onNewQuest = vi.fn();
    inEnglish(<HangoutCard crew={crew} onNewQuest={onNewQuest} onClose={() => {}} />);

    expect(screen.getByRole('heading', { name: 'Friends' })).toBeInTheDocument();
    expect(screen.getByText('Clubhouse · 4 people')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'New quest here' }));
    expect(onNewQuest).toHaveBeenCalled();
  });
});
