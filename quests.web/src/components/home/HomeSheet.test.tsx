import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LocaleContext } from '../../i18n/locale';
import { readHome, saveHome } from '../../lib/home';
import { HomeSheet } from './HomeSheet';

function renderSheet(onPlace = vi.fn()) {
  render(
    <LocaleContext value={{ locale: 'en', setLocale: () => {} }}>
      <HomeSheet meId="mika" onPlace={onPlace} onClose={() => {}} />
    </LocaleContext>,
  );
  return onPlace;
}

describe('HomeSheet', () => {
  afterEach(() => localStorage.clear());

  it('offers to put the home on the map, and says it stays on the phone', async () => {
    const onPlace = renderSheet();

    expect(screen.getByText(/It stays on this device/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Put your home on the map' }));
    expect(onPlace).toHaveBeenCalled();
  });

  it('shows the home, moves it and takes it away after asking once more', async () => {
    saveHome('mika', { latitude: 50.89, longitude: 6.02, address: 'Hoofdstraat 1, Landgraaf' });
    const onPlace = renderSheet();

    expect(screen.getByRole('heading', { name: 'Only you see your home' })).toBeInTheDocument();
    expect(screen.getByText('Hoofdstraat 1, Landgraaf')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Move' }));
    expect(onPlace).toHaveBeenCalled();

    await userEvent.click(screen.getByRole('button', { name: 'Take away' }));
    expect(readHome('mika')).not.toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'Yes, take your home away' }));
    expect(readHome('mika')).toBeNull();
    expect(screen.getByRole('button', { name: 'Put your home on the map' })).toBeInTheDocument();
  });
});
