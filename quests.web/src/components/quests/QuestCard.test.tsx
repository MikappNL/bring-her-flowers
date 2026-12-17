import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { LocaleContext } from '../../i18n/locale';
import { QuestCard } from './QuestCard';

const quest = {
  title: 'Bring her coffee',
  description: null,
  points: 50,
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
});
