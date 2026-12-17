import type { Quest, QuestRequest } from '../types/api';
import { api } from './client';

export const getQuests = () => api<Quest[]>('GET', '/quests');
export const createQuest = (request: QuestRequest) => api<Quest>('POST', '/quests', request);
export const updateQuest = (id: string, request: QuestRequest) => api<Quest>('PUT', `/quests/${id}`, request);
export const completeQuest = (id: string) => api<Quest>('POST', `/quests/${id}/complete`);
export const reopenQuest = (id: string) => api<Quest>('POST', `/quests/${id}/reopen`);
export const deleteQuest = (id: string) => api<void>('DELETE', `/quests/${id}`);
export const goToQuest = (id: string) => api<Quest>('PUT', `/quests/${id}/going`);
export const notGoingToQuest = (id: string) => api<Quest>('DELETE', `/quests/${id}/going`);
