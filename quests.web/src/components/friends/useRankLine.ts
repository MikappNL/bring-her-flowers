import { localized, useText } from '../../i18n/locale';
import { rankFor } from '../../lib/ranks';

const points = localized({ en: '{points} pts', nl: '{points} ptn' });

/** "Runner · 120 pts": the rank someone has reached and their points. */
export function useRankLine() {
  const t = useText();
  return (total: number) => `${t(rankFor(total).name)} · ${t(points).replace('{points}', String(total))}`;
}
