import type { Person } from '../types/api';
import { api } from './client';

export const getCrew = () => api<Person[]>('GET', '/crew');
export const removeFromCrew = (id: string) => api<void>('DELETE', `/crew/${id}`);
