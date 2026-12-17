import type { HomeShare, OwnHome, SharedHome } from '../types/api';
import { api } from './client';

export const getOwnHome = () => api<OwnHome>('GET', '/home');
/** The home and everyone who sees it, as a whole; no shares means the server forgets it. */
export const shareHome = (latitude: number, longitude: number, shares: HomeShare[]) => api<OwnHome>('PUT', '/home', { latitude, longitude, shares });
export const hideHome = () => api<void>('DELETE', '/home');
export const homeChecked = () => api<void>('POST', '/home/checked');
export const getSharedHomes = () => api<SharedHome[]>('GET', '/homes');
