import { describe, expect, it } from 'vitest';
import { opensFriends, questIdFrom } from './push';

describe('questIdFrom', () => {
  it('reads the quest a tapped notification is about', () => {
    expect(questIdFrom({ questId: '01a2802b-179e-7781-ab23-b2dc4fca325c' })).toBe('01a2802b-179e-7781-ab23-b2dc4fca325c');
  });

  it('ignores anything else, since the data comes from outside the app', () => {
    expect(questIdFrom(undefined)).toBeNull();
    expect(questIdFrom({})).toBeNull();
    expect(questIdFrom({ questId: 'not an id' })).toBeNull();
    expect(questIdFrom({ questId: 42 })).toBeNull();
  });
});

describe('opensFriends', () => {
  it('knows a notification about a friend request', () => {
    expect(opensFriends({ open: 'friends' })).toBe(true);
    expect(opensFriends({ questId: '01a2802b-179e-7781-ab23-b2dc4fca325c' })).toBe(false);
    expect(opensFriends(undefined)).toBe(false);
  });
});
