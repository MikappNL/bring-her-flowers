import { afterEach, describe, expect, it, vi } from 'vitest';

class FakeAudioContext {
  static made = 0;
  state = 'running';
  currentTime = 0;
  destination = {};
  constructor() {
    FakeAudioContext.made++;
  }
  resume() {
    return Promise.resolve();
  }
}
const started: number[] = [];
class FakeNode {
  frequency = { value: 0 };
  gain = { setValueAtTime: () => {}, linearRampToValueAtTime: () => {}, exponentialRampToValueAtTime: () => {} };
  constructor(_context: unknown, options?: { frequency?: number }) {
    if (options?.frequency) started.push(options.frequency);
  }
  connect(next: unknown) {
    return next;
  }
  start() {}
  stop() {}
}

async function fresh() {
  vi.resetModules();
  FakeAudioContext.made = 0;
  started.length = 0;
  vi.stubGlobal('AudioContext', FakeAudioContext);
  vi.stubGlobal('OscillatorNode', FakeNode);
  vi.stubGlobal('GainNode', FakeNode);
  return import('./sound');
}

afterEach(() => {
  vi.unstubAllGlobals();
  localStorage.clear();
});

describe('the Quest complete sound', () => {
  it('is on until someone switches it off on this device', async () => {
    const sound = await fresh();
    expect(sound.soundOn()).toBe(true);
    sound.setSoundOn(false);
    expect(sound.soundOn()).toBe(false);
    expect(localStorage.getItem('sound')).toBe('off');
  });

  it('plays after the tap that woke it', async () => {
    const sound = await fresh();
    sound.wakeSound();
    sound.playQuestComplete();
    expect(started.length).toBeGreaterThan(0);
  });

  it('stays silent, and makes no audio at all, when switched off', async () => {
    localStorage.setItem('sound', 'off');
    const sound = await fresh();
    sound.wakeSound();
    sound.playQuestComplete();
    expect(FakeAudioContext.made).toBe(0);
    expect(started).toEqual([]);
  });

  it('plays the sound once when switched on, so the choice is heard', async () => {
    localStorage.setItem('sound', 'off');
    const sound = await fresh();
    sound.setSoundOn(true);
    expect(started.length).toBeGreaterThan(0);
  });
});
