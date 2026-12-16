import type { Crew, CrewInvitePreview } from '../types/api';
import { api } from './client';

export const getCrews = () => api<Crew[]>('GET', '/crews');
export const createCrew = (name: string) => api<Crew>('POST', '/crews', { name });
export const renameCrew = (id: string, name: string) => api<Crew>('PUT', `/crews/${id}`, { name });
export const removeFromCrew = (crewId: string, memberId: string) => api<void>('DELETE', `/crews/${crewId}/members/${memberId}`);
export const previewCrewInvite = (code: string) => api<CrewInvitePreview>('GET', `/crew-invites/${encodeURIComponent(code)}`);
export const joinCrew = (code: string) => api<Crew>('POST', `/crew-invites/${encodeURIComponent(code)}/join`);
