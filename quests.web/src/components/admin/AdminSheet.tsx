import { localized, useText } from '../../i18n/locale';
import type { AdminStats } from '../../types/api';
import { Sheet } from '../ui/Sheet';

const texts = {
  title: localized({ en: 'Admin', nl: 'Admin' }),
  people: localized({ en: 'People', nl: 'Mensen' }),
  withEmail: localized({ en: 'With an e-mail address', nl: 'Met e-mailadres' }),
  newThisWeek: localized({ en: 'New in the last 7 days', nl: 'Nieuw in de laatste 7 dagen' }),
  activeThisWeek: localized({ en: 'Played in the last 7 days', nl: 'Gespeeld in de laatste 7 dagen' }),
  crews: localized({ en: 'Crews', nl: 'Crews' }),
  friendships: localized({ en: 'Friendships', nl: 'Vriendschappen' }),
  sharedHomes: localized({ en: 'Shared homes', nl: 'Gedeelde huizen' }),
  quests: localized({ en: 'Quests', nl: 'Quests' }),
  questsDone: localized({ en: 'Times a quest was done', nl: 'Keer een quest gedaan' }),
};

/** How many play, as numbers only: the admin sees no names or addresses. */
export function AdminSheet({ stats, onClose }: { stats: AdminStats; onClose: () => void }) {
  const t = useText();
  const rows: [string, number][] = [
    [t(texts.withEmail), stats.withEmail],
    [t(texts.newThisWeek), stats.newThisWeek],
    [t(texts.activeThisWeek), stats.activeThisWeek],
    [t(texts.crews), stats.crews],
    [t(texts.friendships), stats.friendships],
    [t(texts.sharedHomes), stats.sharedHomes],
    [t(texts.quests), stats.quests],
    [t(texts.questsDone), stats.questsDone],
  ];

  return (
    <Sheet title={t(texts.title)} onClose={onClose}>
      <p className="title text-6xl text-accent tabular-nums">{stats.people}</p>
      <p className="text-on-night-muted">{t(texts.people)}</p>
      <dl className="mt-6">
        {rows.map(([label, value]) => (
          <div key={label} className="flex min-h-11 items-center justify-between gap-3">
            <dt>{label}</dt>
            <dd className="font-semibold tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
    </Sheet>
  );
}
