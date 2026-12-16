import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LocaleContext } from '../../i18n/locale';
import { ShareButton } from './ShareButton';

function renderButton() {
  render(
    <LocaleContext value={{ locale: 'en', setLocale: () => {} }}>
      <ShareButton title="Bring her coffee" code="AbC-12_xyz90" />
    </LocaleContext>,
  );
}

describe('ShareButton', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('opens the share sheet where the device has one', async () => {
    const share = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal('navigator', { ...navigator, share });
    renderButton();

    await userEvent.click(screen.getByRole('button', { name: 'Share' }));

    expect(share).toHaveBeenCalledWith({
      title: 'Bring her coffee',
      text: 'A quest for you: Bring her coffee',
      url: `${location.origin}/q/AbC-12_xyz90`,
    });
  });

  it('copies the link elsewhere and says so', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal('navigator', { ...navigator, share: undefined, clipboard: { writeText } });
    renderButton();

    await userEvent.click(screen.getByRole('button', { name: 'Share' }));

    expect(writeText).toHaveBeenCalledWith(`${location.origin}/q/AbC-12_xyz90`);
    expect(await screen.findByText('Link copied. Send it to who should see the quest.')).toBeInTheDocument();
  });
});
