import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LocaleContext } from '../../i18n/locale';
import { meKey } from '../../hooks/useMe';
import type { Me } from '../../types/api';
import { SignInMethods } from './SignInMethods';

const me: Me = {
  id: '1', name: 'Jess', colour: 'Pink', emoji: null, language: 'En', hideCompleted: false, points: 0,
  email: 'jess@example.com', emailOnNewQuest: true, hasAuthenticator: false,
};

const ok = (data: unknown) => new Response(JSON.stringify({ data, isSuccess: true, errors: [] }), { status: 200 });

function renderMethods(queryClient = new QueryClient()) {
  render(
    <QueryClientProvider client={queryClient}>
      <LocaleContext value={{ locale: 'en', setLocale: () => {} }}>
        <SignInMethods me={me} />
      </LocaleContext>
    </QueryClientProvider>,
  );
  return queryClient;
}

describe('SignInMethods', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('turns the authenticator app on with a code from it', async () => {
    const fetch = vi.fn()
      .mockResolvedValueOnce(ok({ secret: 'JBSWY3DPEHPK3PXP', setupUri: 'otpauth://totp/Questpin:jess?secret=JBSWY3DPEHPK3PXP&issuer=Questpin' }))
      .mockResolvedValueOnce(ok({ ...me, hasAuthenticator: true }));
    vi.stubGlobal('fetch', fetch);
    const queryClient = renderMethods();

    await userEvent.click(screen.getByRole('button', { name: 'Set up' }));
    expect(await screen.findByText('JBSWY3DPEHPK3PXP')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'On this phone? Open it in the app' })).toHaveAttribute('href', expect.stringMatching(/^otpauth:/));

    await userEvent.type(screen.getByLabelText('The code the app shows now'), '123456');
    await userEvent.click(screen.getByRole('button', { name: 'Turn on' }));

    expect(fetch.mock.calls[1][0]).toMatch(/\/me\/authenticator\/confirm$/);
    expect(JSON.parse(fetch.mock.calls[1][1].body)).toEqual({ code: '123456' });
    await vi.waitFor(() => expect(queryClient.getQueryData<Me>(meKey)?.hasAuthenticator).toBe(true));
  });

  it('shows no passkeys in a browser without them', () => {
    renderMethods();
    expect(screen.queryByRole('button', { name: 'Add a passkey' })).not.toBeInTheDocument();
  });
});
