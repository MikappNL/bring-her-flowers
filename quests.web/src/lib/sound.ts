/**
 * Questpin's one sound, for "Quest complete": three quick notes going up, made in the browser with Web Audio, so there
 * is nothing to download and it belongs to no game. It only follows someone's own tap, never comes by itself, and
 * can be switched off per device under the profile (on by default, Mika's choice). Reduced motion is not silence:
 * the switch is the only one.
 */
const storageKey = 'sound';
// Present on a phone speaker without being loud.
const volume = 0.2;
// A bright major arpeggio (G5, C6, E6), each note 70 ms after the last.
const notes = [783.99, 1046.5, 1318.51];

let context: AudioContext | null = null;

export function soundOn(): boolean {
  return localStorage.getItem(storageKey) !== 'off';
}

/**
 * Browsers only start sound from a tap, and the sound follows the API's answer to it, so the tap on "Done it!"
 * wakes the audio first.
 */
export function wakeSound(): void {
  if (!soundOn() || typeof AudioContext === 'undefined') return;
  context ??= new AudioContext();
  if (context.state !== 'running') void context.resume();
}

/** Called from the switch's own tap, so turning it on plays the sound at once. */
export function setSoundOn(on: boolean): void {
  if (on) localStorage.removeItem(storageKey);
  else localStorage.setItem(storageKey, 'off');
  if (!on) return;
  wakeSound();
  playQuestComplete();
}

export function playQuestComplete(): void {
  if (!soundOn() || !context) return;
  const start = context.currentTime + 0.01;
  notes.forEach((frequency, index) => note(context!, frequency, start + index * 0.07, index === notes.length - 1 ? 0.5 : 0.18));
}

/** A soft bell-like note: a sine with a quick start that dies away. */
function note(audio: AudioContext, frequency: number, at: number, length: number) {
  const level = new GainNode(audio, { gain: 0 });
  level.gain.setValueAtTime(0, at);
  level.gain.linearRampToValueAtTime(volume, at + 0.01);
  level.gain.exponentialRampToValueAtTime(0.0001, at + length);
  const tone = new OscillatorNode(audio, { type: 'sine', frequency });
  tone.connect(level).connect(audio.destination);
  tone.start(at);
  tone.stop(at + length + 0.05);
}
