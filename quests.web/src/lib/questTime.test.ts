import { describe, expect, it } from 'vitest';
import { timeProgress, defaultEnd, defaultStart, endedLine, fromInputValue, startsInLine, timeLine, timeProblem, timeState, toInputValue } from './questTime';

// Local times, so the tests read the same in every time zone; the API sends UTC and the device shows its own time.
const at = (day: number, hour: number, minute = 0) => new Date(2026, 11, day, hour, minute).toISOString();
const now = new Date(2026, 11, 17, 15, 20);

describe('timeState', () => {
  it('is open without times', () => {
    expect(timeState({ startsOn: null, endsOn: null }, now)).toBe('open');
  });

  it('waits until the start and is open from that moment', () => {
    expect(timeState({ startsOn: at(20, 19, 30), endsOn: null }, now)).toBe('waiting');
    expect(timeState({ startsOn: at(17, 15, 20), endsOn: null }, now)).toBe('open');
  });

  it('ends at the end', () => {
    expect(timeState({ startsOn: null, endsOn: at(17, 15, 21) }, now)).toBe('open');
    expect(timeState({ startsOn: null, endsOn: at(17, 15, 20) }, now)).toBe('ended');
  });
});

describe('timeLine', () => {
  it('says nothing for a quest without times', () => {
    expect(timeLine({ startsOn: null, endsOn: null }, 'nl', now)).toBeNull();
  });

  it('gives a start and end on one day once', () => {
    expect(timeLine({ startsOn: at(19, 19, 30), endsOn: at(19, 23) }, 'nl', now)).toBe('Za 19 dec, 19:30 – 23:00');
    expect(timeLine({ startsOn: at(19, 19, 30), endsOn: at(19, 23) }, 'en', now)).toBe('Sat 19 Dec, 19:30 – 23:00');
  });

  it('names both days when it runs over midnight', () => {
    expect(timeLine({ startsOn: at(19, 22), endsOn: at(20, 2) }, 'nl', now)).toBe('Za 19 dec, 22:00 – zo 20 dec, 02:00');
  });

  it('says today and tomorrow in words', () => {
    expect(timeLine({ startsOn: at(17, 19, 30), endsOn: at(17, 23) }, 'nl', now)).toBe('Vandaag, 19:30 – 23:00');
    expect(timeLine({ startsOn: at(18, 19, 30), endsOn: null }, 'en', now)).toBe('From tomorrow, 19:30');
  });

  it('gives only a start or only an end', () => {
    expect(timeLine({ startsOn: at(19, 10), endsOn: null }, 'nl', now)).toBe('Vanaf za 19 dec, 10:00');
    expect(timeLine({ startsOn: null, endsOn: at(20, 12) }, 'nl', now)).toBe('Tot zo 20 dec, 12:00');
    expect(timeLine({ startsOn: null, endsOn: at(20, 12) }, 'en', now)).toBe('Until Sun 20 Dec, 12:00');
  });

  it('names the day on a poster, which is read on other days than it was printed', () => {
    expect(timeLine({ startsOn: at(17, 19, 30), endsOn: at(17, 23) }, 'nl', now, false)).toBe('Do 17 dec, 19:30 – 23:00');
  });

  it('adds the year only when it is another one', () => {
    expect(timeLine({ startsOn: new Date(2027, 0, 2, 10).toISOString(), endsOn: null }, 'nl', now)).toBe('Vanaf za 2 jan 2027, 10:00');
  });
});

describe('startsInLine and endedLine', () => {
  it('tells how long a waiting quest still waits, next to its date', () => {
    expect(startsInLine(at(17, 15, 21), 'nl', now)).toBe('Begint over 1 minuut');
    expect(startsInLine(at(17, 16, 5), 'nl', now)).toBe('Begint over 45 minuten');
    expect(startsInLine(at(17, 19, 30), 'en', now)).toBe('Starts in 4 hours');
    expect(startsInLine(at(18, 19, 30), 'nl', now)).toBe('Begint morgen');
    expect(startsInLine(at(19, 19, 30), 'en', now)).toBe('Starts in 2 days');
  });

  it('tells when a quest ended', () => {
    expect(endedLine(at(17, 12), 'nl', now)).toBe('Verlopen vandaag om 12:00');
    expect(endedLine(at(16, 23), 'en', now)).toBe('Ended Wed 16 Dec at 23:00');
  });
});

describe('the form', () => {
  it('turns the local time of the field into UTC and back', () => {
    expect(fromInputValue('2026-12-19T19:30')).toBe(at(19, 19, 30));
    expect(toInputValue(at(19, 19, 30))).toBe('2026-12-19T19:30');
  });

  it('starts at the next whole hour and ends three hours later', () => {
    expect(defaultStart(now)).toBe(at(17, 16));
    expect(defaultEnd(null, now)).toBe(at(17, 19));
    expect(defaultEnd(at(19, 19, 30), now)).toBe(at(19, 22, 30));
  });

  it('refuses an end before the start, or one that has passed', () => {
    expect(timeProblem({ startsOn: at(19, 20), endsOn: at(19, 19) }, now)).toBe('endBeforeStart');
    expect(timeProblem({ startsOn: null, endsOn: at(17, 15) }, now)).toBe('endPassed');
    expect(timeProblem({ startsOn: at(19, 19), endsOn: at(19, 23) }, now)).toBeNull();
    expect(timeProblem({ startsOn: null, endsOn: null }, now)).toBeNull();
  });
});

describe('timeProgress', () => {
  // The moment the app was opened, or came back to the front.
  const opened = new Date(2026, 11, 17, 14, 20);

  it('has no ring without times', () => {
    expect(timeProgress({ startsOn: null, endsOn: null }, now, opened)).toBeNull();
  });

  it('fills up from when the app was opened until the start', () => {
    expect(timeProgress({ startsOn: at(17, 16, 20), endsOn: null }, now, opened)).toEqual({ kind: 'filling', fraction: 0.5 });
    expect(timeProgress({ startsOn: at(19, 15, 20), endsOn: null }, opened, opened)).toEqual({ kind: 'filling', fraction: 0 });
  });

  it('runs down from when the app was opened until the end', () => {
    expect(timeProgress({ startsOn: at(17, 13), endsOn: at(17, 16, 20) }, now, opened)).toEqual({ kind: 'draining', fraction: 0.5 });
    expect(timeProgress({ startsOn: null, endsOn: at(17, 16, 20) }, now, opened)).toEqual({ kind: 'draining', fraction: 0.5 });
  });

  it('runs down from the start when the app was opened before it', () => {
    expect(timeProgress({ startsOn: at(17, 15), endsOn: at(17, 15, 40) }, now, opened)).toEqual({ kind: 'draining', fraction: 0.5 });
  });

  it('has no ring once it ended', () => {
    expect(timeProgress({ startsOn: null, endsOn: at(17, 15) }, now, opened)).toBeNull();
  });
});
