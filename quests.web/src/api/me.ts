import type { Me, SessionResult, StartAsGuestRequest, UpdateMeRequest } from '../types/api';
import { api } from './client';

export const startAsGuest = (request: StartAsGuestRequest) => api<SessionResult>('POST', '/auth/guest', request);
export const getMe = () => api<Me>('GET', '/me');
export const updateMe = (request: UpdateMeRequest) => api<Me>('PATCH', '/me', request);
