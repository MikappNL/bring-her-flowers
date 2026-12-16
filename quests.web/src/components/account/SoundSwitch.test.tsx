import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { LocaleProvider } from '../../i18n/LocaleProvider';
import { SoundSwitch } from './SoundSwitch';

afterEach(() => localStorage.clear());

describe('SoundSwitch', () => {
  it('shows the sound as on, and turning it off is kept on this device', async () => {
    render(<LocaleProvider><SoundSwitch /></LocaleProvider>);
    const toggle = screen.getByRole('switch');
    expect(toggle).toHaveAttribute('aria-checked', 'true');

    await userEvent.click(toggle);

    expect(toggle).toHaveAttribute('aria-checked', 'false');
    expect(localStorage.getItem('sound')).toBe('off');
  });
});
