import { afterEach, describe, expect, it, vi } from 'vitest';
import { api, ApiError, setApiLanguage } from './client';
import { saveSessionKey, sessionKey } from '../lib/session';

function answer(status: number, body?: unknown) {
  return vi.fn().mockResolvedValue(new Response(body === undefined ? null : JSON.stringify(body), { status }));
}

describe('api', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    localStorage.clear();
  });

  it('returns the data, signed in and in the chosen language', async () => {
    const fetch = answer(200, { data: { name: 'Jess' }, isSuccess: true, errors: [] });
    vi.stubGlobal('fetch', fetch);
    saveSessionKey('secret');
    setApiLanguage('nl');

    await expect(api('GET', '/me')).resolves.toEqual({ name: 'Jess' });

    const [, init] = fetch.mock.calls[0];
    expect(init.headers).toMatchObject({ Authorization: 'Bearer secret', 'Accept-Language': 'nl' });
  });

  it("throws the API's own message", async () => {
    vi.stubGlobal('fetch', answer(400, { data: null, isSuccess: false, errors: ['Choose a name.'] }));

    await expect(api('PATCH', '/me', {})).rejects.toEqual(new ApiError(400, ['Choose a name.']));
  });

  it('forgets a session the API no longer knows', async () => {
    vi.stubGlobal('fetch', answer(401, { data: null, isSuccess: false, errors: ['Signed out.'] }));
    saveSessionKey('old');

    await expect(api('GET', '/me')).rejects.toBeInstanceOf(ApiError);
    expect(sessionKey()).toBeNull();
  });

  it('takes an empty answer for a command', async () => {
    vi.stubGlobal('fetch', answer(204));

    await expect(api('POST', '/auth/sign-out')).resolves.toBeUndefined();
  });
});
