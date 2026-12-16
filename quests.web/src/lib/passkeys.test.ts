import { afterEach, describe, expect, it, vi } from 'vitest';
import { isApp } from '../native/platform';
import { createPasskey, deviceName, getPasskey, passkeysSupported } from './passkeys';

vi.mock('../native/platform', () => ({ isApp: vi.fn(() => false) }));

function fakeBrowser(credentials: { create?: () => Promise<unknown>; get?: () => Promise<unknown> }) {
  vi.stubGlobal('PublicKeyCredential', {
    parseCreationOptionsFromJSON: (json: unknown) => ({ parsed: json }),
    parseRequestOptionsFromJSON: (json: unknown) => ({ parsed: json }),
  });
  vi.stubGlobal('navigator', { ...navigator, credentials });
}

afterEach(() => vi.unstubAllGlobals());

describe('passkeys', () => {
  it('needs a browser that reads WebAuthn JSON', () => {
    expect(passkeysSupported()).toBe(false);
    fakeBrowser({});
    expect(passkeysSupported()).toBe(true);
  });

  it('are not offered in the app, whose pages live on https://localhost where no passkey for Questpin can belong', () => {
    fakeBrowser({});
    vi.mocked(isApp).mockReturnValueOnce(true);
    expect(passkeysSupported()).toBe(false);
  });

  it('hands the browser the options and the API its answer as JSON', async () => {
    const get = vi.fn().mockResolvedValue({ toJSON: () => ({ id: 'abc' }) });
    fakeBrowser({ get });

    expect(await getPasskey('{"challenge":"x"}')).toBe('{"id":"abc"}');
    expect(get).toHaveBeenCalledWith({ publicKey: { parsed: { challenge: 'x' } } });
  });

  it('treats closing the window as no answer rather than an error', async () => {
    fakeBrowser({ create: () => Promise.reject(new DOMException('closed', 'NotAllowedError')) });

    expect(await createPasskey('{}')).toBeNull();
  });

  it('passes other failures on', async () => {
    fakeBrowser({ get: () => Promise.reject(new DOMException('bad', 'SecurityError')) });

    await expect(getPasskey('{}')).rejects.toThrow('bad');
  });

  it('names the device after what it is', () => {
    expect(deviceName('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)')).toBe('iPhone');
    expect(deviceName('Mozilla/5.0 (Linux; Android 15; Pixel 9)')).toBe('Android');
    expect(deviceName('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)')).toBe('Mac');
    expect(deviceName('Mozilla/5.0 (Windows NT 10.0; Win64; x64)')).toBe('Windows');
    expect(deviceName('Something else')).toBeNull();
  });
});
