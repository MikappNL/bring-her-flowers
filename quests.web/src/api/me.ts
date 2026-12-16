import type { AuthenticatorSetup, Me, Passkey, PasskeyOptions, SessionResult, StartAsGuestRequest, UpdateMeRequest } from '../types/api';
import { api } from './client';

export const startAsGuest = (request: StartAsGuestRequest) => api<SessionResult>('POST', '/auth/guest', request);
export const getMe = () => api<Me>('GET', '/me');
export const updateMe = (request: UpdateMeRequest) => api<Me>('PATCH', '/me', request);
export const deleteMe = () => api<void>('DELETE', '/me');
export const sendAddressCode = (email: string) => api<void>('POST', '/me/email', { email });
export const confirmAddress = (email: string, code: string) => api<Me>('POST', '/me/email/confirm', { email, code });
export const sendSignInCode = (email: string) => api<void>('POST', '/auth/email', { email });
export const signInWithCode = (email: string, code: string) => api<SessionResult>('POST', '/auth/email/sign-in', { email, code });
export const signOut = () => api<void>('POST', '/auth/sign-out');
export const startAuthenticator = () => api<AuthenticatorSetup>('POST', '/me/authenticator');
export const confirmAuthenticator = (code: string) => api<Me>('POST', '/me/authenticator/confirm', { code });
export const disableAuthenticator = () => api<Me>('DELETE', '/me/authenticator');
export const getPasskeys = () => api<Passkey[]>('GET', '/me/passkeys');
export const startAddingPasskey = () => api<PasskeyOptions>('POST', '/me/passkeys/options');
export const addPasskey = (state: string, credentialJson: string, name: string) =>
  api<Passkey>('POST', '/me/passkeys', { state, credentialJson, name });
export const removePasskey = (id: string) => api<void>('DELETE', `/me/passkeys/${id}`);
export const startPasskeySignIn = () => api<PasskeyOptions>('POST', '/auth/passkey/options');
export const signInWithPasskey = (state: string, credentialJson: string) =>
  api<SessionResult>('POST', '/auth/passkey/sign-in', { state, credentialJson });
export const savePushToken = (token: string) => api<void>('PUT', '/me/push-token', { token });
