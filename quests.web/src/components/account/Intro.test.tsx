import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { LocaleContext } from '../../i18n/locale';
import { Intro } from './Intro';

describe('Intro', () => {
  it('says what the app is and starts with one button', async () => {
    const onStart = vi.fn();
    render(
      <LocaleContext value={{ locale: 'nl', setLocale: () => {} }}>
        <Intro onStart={onStart} />
      </LocaleContext>,
    );

    expect(screen.getByRole('heading', { name: 'Stuur iemand op een quest' })).toBeInTheDocument();
    expect(screen.getAllByRole('button')).toHaveLength(1);
    await userEvent.click(screen.getByRole('button', { name: 'Start' }));
    expect(onStart).toHaveBeenCalled();
    // Mikapp, small and after the button: the app is what this screen is about.
    expect(screen.getByRole('link', { name: 'Gemaakt door Mikapp' })).toHaveAttribute('href', 'https://mikapp.nl');
  });
});
