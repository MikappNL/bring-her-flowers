import type { Me, SessionResult, StartAsGuestRequest, UpdateMeRequest } from '../types/api';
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
