import type { Crew, Friend, FriendLink, FriendLinkPreview, Friends } from '../types/api';
import { api } from './client';

export const getFriends = () => api<Friends>('GET', '/friends');
export const removeFriend = (friendId: string) => api<void>('DELETE', `/friends/${friendId}`);
/** The smallest crew the two share, or a new crew for two: where a quest for this friend goes. */
export const crewForFriend = (friendId: string) => api<Crew>('POST', `/friends/${friendId}/crew`);
export const askFriend = (userId: string) => api<void>('POST', '/friends/requests', { userId });
export const acceptFriend = (requestId: string) => api<Friend>('POST', `/friends/requests/${requestId}/accept`);
export const declineFriend = (requestId: string) => api<void>('DELETE', `/friends/requests/${requestId}`);
export const block = (userId: string) => api<void>('PUT', `/friends/blocks/${userId}`);
export const unblock = (userId: string) => api<void>('DELETE', `/friends/blocks/${userId}`);
export const createFriendLink = () => api<FriendLink>('POST', '/friend-links');
export const previewFriendLink = (code: string) => api<FriendLinkPreview>('GET', `/friend-links/${encodeURIComponent(code)}`);
export const acceptFriendLink = (code: string) => api<Friend>('POST', `/friend-links/${encodeURIComponent(code)}/accept`);
