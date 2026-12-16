import { isApp } from '../native/platform';

// The browser's own WebAuthn, with options and answers in WebAuthn's JSON, passed to and from the API unchanged.

/**
 * False in a browser that cannot read WebAuthn's JSON (older than 2024), which then simply shows no passkeys. False in
 * the Android app too: its web view runs on https://localhost, so passkeys there need Android's Credential Manager.
 * The mailed code and the authenticator app work there as everywhere.
 */
export function passkeysSupported(): boolean {
  return !isApp() && typeof PublicKeyCredential !== 'undefined' && typeof PublicKeyCredential.parseRequestOptionsFromJSON === 'function';
}

/** Null when someone closes the window without making a key. */
export function createPasskey(optionsJson: string): Promise<string | null> {
  const publicKey = PublicKeyCredential.parseCreationOptionsFromJSON(JSON.parse(optionsJson));
  return answer(navigator.credentials.create({ publicKey }));
}

/** Null when someone closes the window without choosing a key. */
export function getPasskey(optionsJson: string): Promise<string | null> {
  const publicKey = PublicKeyCredential.parseRequestOptionsFromJSON(JSON.parse(optionsJson));
  return answer(navigator.credentials.get({ publicKey }));
}

async function answer(request: Promise<Credential | null>): Promise<string | null> {
  try {
    const credential = (await request) as PublicKeyCredential | null;
    return credential ? JSON.stringify(credential.toJSON()) : null;
  } catch (err) {
    // Browsers answer a closed window, a timeout and "no key here" all alike, on purpose: it says nothing about keys.
    if (err instanceof DOMException && err.name === 'NotAllowedError') return null;
    throw err;
  }
}

/** A name for the passkey that says where it lives, so the profile's list reads as devices. */
export function deviceName(userAgent: string): string | null {
  if (/iPhone/.test(userAgent)) return 'iPhone';
  if (/iPad/.test(userAgent)) return 'iPad';
  if (/Android/.test(userAgent)) return 'Android';
  if (/Macintosh/.test(userAgent)) return 'Mac';
  if (/Windows/.test(userAgent)) return 'Windows';
  return null;
}
