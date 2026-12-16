import { localized, type Localized } from '../i18n/locale';

type Rank = { from: number; name: Localized<string> };

// Doubling-ish steps: the first comes after a few quests, the last takes a season of them.
const ranks: Rank[] = [
  { from: 0, name: localized({ en: 'Rookie', nl: 'Beginner' }) },
  { from: 100, name: localized({ en: 'Runner', nl: 'Loper' }) },
  { from: 500, name: localized({ en: 'Fixer', nl: 'Klusser' }) },
  { from: 1500, name: localized({ en: 'Legend', nl: 'Legende' }) },
];

export type RankStanding = {
  name: Localized<string>;
  next: Rank | null;
  /** Points still to earn for the next rank. */
  toNext: number;
  /** 0 to 1 of the way from this rank to the next. */
  progress: number;
};

export function rankFor(points: number): RankStanding {
  const index = ranks.findLastIndex((rank) => points >= rank.from);
  const current = ranks[Math.max(index, 0)];
  const next = ranks[index + 1] ?? null;
  if (!next) return { name: current.name, next: null, toNext: 0, progress: 1 };
  return {
    name: current.name,
    next,
    toNext: next.from - points,
    progress: (points - current.from) / (next.from - current.from),
  };
}
