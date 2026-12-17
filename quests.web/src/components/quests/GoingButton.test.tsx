import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LocaleContext } from '../../i18n/locale';
import { questsKey } from '../../hooks/useQuests';
import type { Quest } from '../../types/api';
import { GoingButton } from './GoingButton';

const me = { id: 'me', name: 'Mika', colour: 'Blue', emoji: null } as const;
const quest = { id: 'q1', going: [], goingByMe: false } as unknown as Quest;

function stubApi(answer: Partial<Quest>, ok = true) {
  const fetch = vi.fn().mockResolvedValue(
    new Response(JSON.stringify({ data: ok ? { ...quest, ...answer } : null, isSuccess: ok, errors: ok ? [] : ['Deze quest is al begonnen.'] }), {
      status: ok ? 200 : 400,
    }),
  );
  vi.stubGlobal('fetch', fetch);
  return fetch;
}

function renderButton(start: Quest) {
  const client = new QueryClient();
  client.setQueryData(questsKey, [start]);
  render(
    <QueryClientProvider client={client}>
      <LocaleContext value={{ locale: 'nl', setLocale: () => {} }}>
        <GoingButton quest={start} me={me} />
      </LocaleContext>
    </QueryClientProvider>,
  );
  return client;
}

describe('GoingButton', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('says you are in at once, and tells the API', async () => {
    const fetch = stubApi({ going: [me], goingByMe: true });
    const client = renderButton(quest);

    await userEvent.click(screen.getByRole('button', { name: 'Ik ben erbij' }));

    expect(client.getQueryData<Quest[]>(questsKey)![0]).toMatchObject({ goingByMe: true, going: [me] });
    expect(fetch.mock.calls[0][0]).toMatch(/\/quests\/q1\/going$/);
    expect(fetch.mock.calls[0][1].method).toBe('PUT');
  });

  it('offers to take it back once you are in', async () => {
    const fetch = stubApi({ going: [], goingByMe: false });
    renderButton({ ...quest, going: [me], goingByMe: true });

    expect(screen.getByText('Je bent erbij')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Toch niet' }));

    expect(fetch.mock.calls[0][1].method).toBe('DELETE');
  });

  it('goes back and says why when the API refuses', async () => {
    stubApi({}, false);
    const client = renderButton(quest);

    await userEvent.click(screen.getByRole('button', { name: 'Ik ben erbij' }));

    expect(await screen.findByText('Deze quest is al begonnen.')).toBeInTheDocument();
    expect(client.getQueryData<Quest[]>(questsKey)![0].goingByMe).toBe(false);
  });
});
