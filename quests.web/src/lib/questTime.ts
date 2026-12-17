import type { Locale } from '../i18n/locale';
import type { QuestTimes } from '../types/api';

/** Waiting for its start (on the map, but not yet to tick off), open, or past its end. */
export type TimeState = 'waiting' | 'open' | 'ended';

export function timeState(times: QuestTimes, now: Date): TimeState {
  if (times.endsOn && new Date(times.endsOn) <= now) return 'ended';
  if (times.startsOn && new Date(times.startsOn) > now) return 'waiting';
  return 'open';
}

/**
 * The ring round the pin, counted from when the app was opened (or came back to the front): it fills up from that
 * moment until the start, and runs down from it (or from the start, when that came later) until the end. Null when
 * there is nothing to count towards.
 */
export function timeProgress(quest: QuestTimes, now: Date, opened: Date): { kind: 'filling' | 'draining'; fraction: number } | null {
  const state = timeState(quest, now);
  const at = (iso: string) => new Date(iso).getTime();
  const part = (from: number, to: number) => (to <= from ? 1 : Math.min(1, Math.max(0, (now.getTime() - from) / (to - from))));
  if (state === 'waiting') return { kind: 'filling', fraction: part(opened.getTime(), at(quest.startsOn!)) };
  if (state === 'open' && quest.endsOn) {
    const from = Math.max(opened.getTime(), quest.startsOn ? at(quest.startsOn) : 0);
    return { kind: 'draining', fraction: 1 - part(from, at(quest.endsOn)) };
  }
  return null;
}

const words = {
  en: { today: 'today', tomorrow: 'tomorrow', from: 'From', until: 'Until', ended: 'Ended {day} at {time}' },
  nl: { today: 'vandaag', tomorrow: 'morgen', from: 'Vanaf', until: 'Tot', ended: 'Verlopen {day} om {time}' },
};

const capitalise = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
const tag = (locale: Locale) => (locale === 'nl' ? 'nl-NL' : 'en-GB');
const sameDay = (a: Date, b: Date) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

/**
 * "vandaag", "morgen" or "za 19 dec", in the device's own time zone; the year only when it is not this one. Paper
 * outlives the day it was printed, so a poster always names the day.
 */
function dayText(date: Date, locale: Locale, now: Date, relative = true): string {
  const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  if (relative && sameDay(date, now)) return words[locale].today;
  if (relative && sameDay(date, tomorrow)) return words[locale].tomorrow;
  const year = date.getFullYear() === now.getFullYear() ? undefined : 'numeric';
  // Intl puts a full stop after short names in some versions ("za.", "dec."); the card reads calmer without.
  return new Intl.DateTimeFormat(tag(locale), { weekday: 'short', day: 'numeric', month: 'short', year }).format(date).replaceAll('.', '').replace(',', '');
}

const timeText = (date: Date, locale: Locale) => new Intl.DateTimeFormat(tag(locale), { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(date);
/**
 * The quest card's line: "Za 19 dec, 19:30 – 23:00", "Vanaf morgen, 10:00" or "Tot zo 20 dec, 12:00"; null without
 * times. A poster asks for the day by name (`relative` false).
 */
export function timeLine(times: QuestTimes, locale: Locale, now: Date, relative = true): string | null {
  const start = times.startsOn ? new Date(times.startsOn) : null;
  const end = times.endsOn ? new Date(times.endsOn) : null;
  const moment = (date: Date) => `${dayText(date, locale, now, relative)}, ${timeText(date, locale)}`;
  if (start && end) return capitalise(`${moment(start)} – ${sameDay(start, end) ? timeText(end, locale) : moment(end)}`);
  if (start) return `${words[locale].from} ${moment(start)}`;
  if (end) return `${words[locale].until} ${moment(end)}`;
  return null;
}

/** In place of "Done it!" while a quest waits, next to the card's own date: "Begint over 3 uur". */
export function startsInLine(startsOn: string, locale: Locale, now: Date): string {
  const start = new Date(startsOn);
  const minutes = Math.max(1, Math.ceil((start.getTime() - now.getTime()) / 60_000));
  const nl = locale === 'nl';
  if (minutes < 60) return nl ? `Begint over ${minutes} ${minutes === 1 ? 'minuut' : 'minuten'}` : `Starts in ${minutes} ${minutes === 1 ? 'minute' : 'minutes'}`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return nl ? `Begint over ${hours} uur` : `Starts in ${hours} ${hours === 1 ? 'hour' : 'hours'}`;
  const startDay = new Date(start.getFullYear(), start.getMonth(), start.getDate());
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const days = Math.round((startDay.getTime() - today.getTime()) / 86_400_000);
  if (days === 1) return nl ? 'Begint morgen' : 'Starts tomorrow';
  return nl ? `Begint over ${days} dagen` : `Starts in ${days} days`;
}

/** For the maker, on a quest that ran out: "Verlopen vandaag om 12:00". */
export function endedLine(endsOn: string, locale: Locale, now: Date): string {
  const date = new Date(endsOn);
  return words[locale].ended.replace('{day}', dayText(date, locale, now)).replace('{time}', timeText(date, locale));
}

const pad = (value: number) => String(value).padStart(2, '0');

/** The value of a `datetime-local` field, which holds the device's own time without a zone. */
export function toInputValue(iso: string): string {
  const date = new Date(iso);
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** A `datetime-local` value read as the device's own time, as UTC for the API. */
export function fromInputValue(value: string): string {
  return new Date(value).toISOString();
}

/** A start someone only has to nudge: the next whole hour. */
export function defaultStart(now: Date): string {
  return new Date(now.getFullYear(), now.getMonth(), now.getDate(), now.getHours() + 1).toISOString();
}

/** Three hours after the start, or after the next whole hour: an evening, a film, a party. */
export function defaultEnd(startsOn: string | null, now: Date): string {
  const from = startsOn ? new Date(startsOn) : new Date(defaultStart(now));
  return new Date(from.getTime() + 3 * 60 * 60 * 1000).toISOString();
}

/** What the form refuses before the API does: an end before the start, or one that has already passed. */
export function timeProblem(times: QuestTimes, now: Date): 'endBeforeStart' | 'endPassed' | null {
  if (!times.endsOn) return null;
  const end = new Date(times.endsOn);
  if (times.startsOn && end <= new Date(times.startsOn)) return 'endBeforeStart';
  if (end <= now) return 'endPassed';
  return null;
}
