import type { AdminStats } from '../types/api';
import { api } from './client';

/** Answers 404 for anyone but the admin. */
export const getAdminStats = () => api<AdminStats>('GET', '/admin/stats');
