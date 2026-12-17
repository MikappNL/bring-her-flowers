import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { LocaleProvider } from '../../i18n/LocaleProvider';
import { isApp } from '../../native/platform';
import { MakerCard, MakerNote } from './MakerNote';

vi.mock('../../native/platform', () => ({ isApp: vi.fn(() => false) }));

beforeEach(() => vi.mocked(isApp).mockReturnValue(false));

describe('MakerNote', () => {
  it('leads to Mikapp from the profile', () => {
    render(<LocaleProvider><MakerNote /></LocaleProvider>);
    expect(screen.getByRole('link', { name: /Get your own app made/ })).toHaveAttribute('href', expect.stringContaining('utm_campaign=profile'));
  });

  it('offers a coffee on the website', () => {
    render(<LocaleProvider><MakerNote /></LocaleProvider>);
    expect(screen.getByRole('link', { name: /Buy me a coffee/ })).toHaveAttribute('href', 'https://bunq.me/Mikapp/3/Coffee%20for%20Questpin');
  });

  it('offers no coffee in the Android app, where Google Play allows no payment outside its own', () => {
    vi.mocked(isApp).mockReturnValue(true);
    render(<LocaleProvider><MakerNote /></LocaleProvider>);
    expect(screen.queryByRole('link', { name: /Buy me a coffee/ })).toBeNull();
    expect(screen.getByRole('link', { name: /Get your own app made/ })).toBeInTheDocument();
  });
});

describe('MakerCard', () => {
  it('is done once closed, and once someone taps through', async () => {
    const onDone = vi.fn();
    render(<LocaleProvider><MakerCard onDone={onDone} /></LocaleProvider>);

    await userEvent.click(screen.getByRole('button', { name: 'Close' }));
    screen.getByRole('link', { name: /Get your own app made/ }).addEventListener('click', (event) => event.preventDefault());
    await userEvent.click(screen.getByRole('link', { name: /Get your own app made/ }));

    expect(onDone).toHaveBeenCalledTimes(2);
  });

  it('is done once someone buys a coffee too', async () => {
    const onDone = vi.fn();
    render(<LocaleProvider><MakerCard onDone={onDone} /></LocaleProvider>);

    screen.getByRole('link', { name: /Buy me a coffee/ }).addEventListener('click', (event) => event.preventDefault());
    await userEvent.click(screen.getByRole('link', { name: /Buy me a coffee/ }));

    expect(onDone).toHaveBeenCalledOnce();
  });
});
