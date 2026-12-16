import type { InvitePreview, Quest } from '../types/api';
import { api } from './client';

export const previewInvite = (code: string) => api<InvitePreview>('GET', `/invites/${encodeURIComponent(code)}`);
export const joinInvite = (code: string) => api<Quest>('POST', `/invites/${encodeURIComponent(code)}/join`);
