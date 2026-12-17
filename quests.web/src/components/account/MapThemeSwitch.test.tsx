import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { LocaleContext } from '../../i18n/locale';
import { storedMapTheme } from '../../lib/mapTheme';
import { MapThemeSwitch } from './MapThemeSwitch';

describe('MapThemeSwitch', () => {
  beforeEach(() => localStorage.clear());

  it('shows the theme in use and switches at once', async () => {
    render(
      <LocaleContext value={{ locale: 'en', setLocale: () => {} }}>
        <MapThemeSwitch />
      </LocaleContext>,
    );

    expect(screen.getByRole('button', { name: 'City' })).toHaveAttribute('aria-pressed', 'true');
    await userEvent.click(screen.getByRole('button', { name: 'Old map' }));
    expect(screen.getByRole('button', { name: 'Old map' })).toHaveAttribute('aria-pressed', 'true');
    expect(storedMapTheme()).toBe('oldMap');
  });

  it('offers the snowy north', async () => {
    render(
      <LocaleContext value={{ locale: 'nl', setLocale: () => {} }}>
        <MapThemeSwitch />
      </LocaleContext>,
    );

    await userEvent.click(screen.getByRole('button', { name: 'Noorden' }));
    expect(storedMapTheme()).toBe('north');
  });
});
