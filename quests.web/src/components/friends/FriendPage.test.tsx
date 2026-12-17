import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LocaleContext } from '../../i18n/locale';
import { FriendPage } from './FriendPage';

const sam = { id: 'sam', name: 'Sam', colour: 'Teal' as const, emoji: null, points: 120 };
const duo = { id: 'duo', name: 'Jess & Sam', isCaptain: true, joinCode: 'AbC-12_xyz90', members: [], colour: 'Teal', emblem: 'Star', hangout: null };
const ok = (data: unknown) => new Response(JSON.stringify({ data, isSuccess: true, errors: [] }), { status: 200 });
const noContent = () => new Response(null, { status: 204 });

function renderPage(onQuestFor = vi.fn(), onGone = vi.fn()) {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <LocaleContext value={{ locale: 'en', setLocale: () => {} }}>
        <FriendPage friend={sam} onQuestFor={onQuestFor} onGone={onGone} />
      </LocaleContext>
    </QueryClientProvider>,
  );
  return { onQuestFor, onGone };
}

describe('FriendPage', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('shows the rank and makes a quest for the friend in a crew the two share', async () => {
    const fetch = vi.fn().mockResolvedValue(ok(duo));
    vi.stubGlobal('fetch', fetch);
    const { onQuestFor } = renderPage();

    expect(screen.getByText('Runner · 120 pts')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Quest for Sam' }));

    expect(fetch.mock.calls[0][0]).toMatch(/\/api\/v1\/friends\/sam\/crew$/);
    await vi.waitFor(() => expect(onQuestFor).toHaveBeenCalledWith(expect.objectContaining({ id: 'duo' }), sam));
  });

  it('removes a friend only after asking once more, and says Sam is not told', async () => {
    const fetch = vi.fn().mockResolvedValue(noContent());
    vi.stubGlobal('fetch', fetch);
    const { onGone } = renderPage();

    await userEvent.click(screen.getByRole('button', { name: 'Remove friend' }));
    expect(fetch).not.toHaveBeenCalled();
    expect(screen.getByText(/Sam is not told/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Yes, remove Sam' }));

    const [url, init] = fetch.mock.calls[0];
    expect(url).toMatch(/\/api\/v1\/friends\/sam$/);
    expect(init.method).toBe('DELETE');
    await vi.waitFor(() => expect(onGone).toHaveBeenCalled());
  });

  it('blocks after asking once more', async () => {
    const fetch = vi.fn().mockResolvedValue(noContent());
    vi.stubGlobal('fetch', fetch);
    renderPage();

    await userEvent.click(screen.getByRole('button', { name: 'Block' }));
    await userEvent.click(screen.getByRole('button', { name: 'Yes, block Sam' }));

    const [url, init] = fetch.mock.calls[0];
    expect(url).toMatch(/\/api\/v1\/friends\/blocks\/sam$/);
    expect(init.method).toBe('PUT');
  });
});
