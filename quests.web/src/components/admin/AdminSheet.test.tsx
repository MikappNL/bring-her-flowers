import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { LocaleContext } from '../../i18n/locale';
import { AdminSheet } from './AdminSheet';

describe('AdminSheet', () => {
  it('leads with how many people play, then the rest as numbers', () => {
    render(
      <LocaleContext value={{ locale: 'nl', setLocale: () => {} }}>
        <AdminSheet stats={{ people: 42, withEmail: 12, newThisWeek: 5, activeThisWeek: 20, crews: 8, quests: 30, questsDone: 17, friendships: 6, sharedHomes: 3 }} onClose={() => {}} />
      </LocaleContext>,
    );

    expect(screen.getByText('42')).toBeInTheDocument();
    expect(screen.getByText('Gespeeld in de laatste 7 dagen').nextSibling).toHaveTextContent('20');
    expect(screen.getByText('Vriendschappen').nextSibling).toHaveTextContent('6');
    expect(screen.getByText('Gedeelde huizen').nextSibling).toHaveTextContent('3');
  });
});
