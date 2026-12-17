import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { LocaleProvider } from '../../i18n/LocaleProvider';
import { MakerCard, MakerNote } from './MakerNote';

describe('MakerNote', () => {
  it('leads to Mikapp from the profile', () => {
    render(<LocaleProvider><MakerNote /></LocaleProvider>);
    expect(screen.getByRole('link', { name: /Get your own app made/ })).toHaveAttribute('href', expect.stringContaining('utm_campaign=profile'));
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
});
