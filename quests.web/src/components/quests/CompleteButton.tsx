import { useState, type ReactNode } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Clock, Lock, Navigation, Satellite } from 'lucide-react';
import { completeQuest } from '../../api/quests';
import { startsInLine, timeState } from '../../lib/questTime';
import { checkSpot, distanceText, findMe, type Fix } from '../../lib/atSpot';
import { wakeSound } from '../../lib/sound';
import { meKey } from '../../hooks/useMe';
import { questsKey } from '../../hooks/useQuests';
import { localized, useLocale, useText } from '../../i18n/locale';
import { isApp } from '../../native/platform';
import { isEvent } from '../../lib/going';
import type { Person, Quest } from '../../types/api';
import { Button } from '../ui/Button';
import { FormError } from '../ui/FormError';
import { GoingButton } from './GoingButton';

const texts = {
  waiting: localized({ en: 'You can tick it off once it has started.', nl: 'Afvinken kan zodra hij begonnen is.' }),
  done: localized({ en: 'Done it!', nl: 'Gedaan!' }),
  checking: localized({ en: 'Checking where you are…', nl: 'Even kijken waar je bent…' }),
  farTitle: localized({ en: 'You are {distance} from the spot', nl: 'Je bent nog {distance} van de plek' }),
  farText: localized({
    en: 'Get inside the circle round the pin and tap Done it! again.',
    nl: 'Kom binnen de cirkel rond de pin en tik nog eens op Gedaan!',
  }),
  vagueTitle: localized({ en: 'Your location is not precise enough yet', nl: 'Je locatie is nog niet precies genoeg' }),
  vagueText: localized({
    en: 'Your phone does not know well enough where you are. Step outside for a moment and try again.',
    nl: 'Je telefoon weet nog niet goed genoeg waar je bent. Ga even naar buiten en probeer het opnieuw.',
  }),
  deniedTitle: localized({ en: 'Questpin may not see where you are', nl: 'Questpin mag niet zien waar je bent' }),
  deniedWebsite: localized({
    en: 'Allow your location with the lock beside the web address, then tap Done it! again. It stays on this device.',
    nl: 'Sta je locatie toe via het slotje naast het webadres en tik nog eens op Gedaan! Je locatie blijft op dit apparaat.',
  }),
  deniedApp: localized({
    en: "Allow location for Questpin in your phone's settings, then tap Done it! again. It stays on your phone.",
    nl: 'Sta locatie toe voor Questpin in de instellingen van je telefoon en tik nog eens op Gedaan! Je locatie blijft op je telefoon.',
  }),
};

type Problem = { kind: 'far'; distance: number } | { kind: 'vague' } | { kind: 'denied' };

type Props = {
  quest: Pick<Quest, 'id' | 'latitude' | 'longitude' | 'onlyAtSpot' | 'startsOn' | 'endsOn' | 'everyoneCompletes' | 'isPublic' | 'going' | 'goingByMe'>;
  /** The person looking; with it, an event offers "Ik ben erbij" before it starts. */
  me?: Person;
  onCompleted: (quest: Quest) => void;
  /** Someone tried a quest for the spot from too far away: the map shows them and the spot together. */
  onTooFar: (fix: Fix) => void;
};

/** The one main action on someone else's open quest; for a quest for the spot, the phone first checks it is there. */
export function CompleteButton({ quest, me, onCompleted, onTooFar }: Props) {
  const t = useText();
  const { locale } = useLocale();
  const queryClient = useQueryClient();
  const [checking, setChecking] = useState(false);
  const [problem, setProblem] = useState<Problem | null>(null);

  const complete = useMutation({
    mutationFn: () => completeQuest(quest.id),
    onSuccess: async (done) => {
      onCompleted(done);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: questsKey }),
        queryClient.invalidateQueries({ queryKey: meKey }),
      ]);
    },
    // Someone else may have been first; the list then shows who.
    onError: () => queryClient.invalidateQueries({ queryKey: questsKey }),
  });

  async function tickOff() {
    // Before anything waits, so the browser lets the "Quest complete" sound play.
    wakeSound();
    if (quest.onlyAtSpot) {
      setChecking(true);
      const fix = await findMe();
      setChecking(false);
      if (fix === 'denied' || fix === 'unknown') return setProblem({ kind: fix === 'denied' ? 'denied' : 'vague' });
      const check = checkSpot(fix, quest);
      if (check.kind !== 'here') {
        setProblem(check);
        if (check.kind === 'far') onTooFar(fix);
        return;
      }
    }
    setProblem(null);
    complete.mutate();
  }

  // Before its start the quest is there to plan for; the card's own line has the date, this says how long it waits.
  if (timeState(quest, new Date()) === 'waiting') {
    return (
      <div className="mt-3 border-t border-night-line pt-3">
        <Notice icon={<Clock size={20} />} title={startsInLine(quest.startsOn!, locale, new Date())} text={t(texts.waiting)} />
        {me && isEvent(quest) && <GoingButton quest={quest} me={me} />}
      </div>
    );
  }

  let notice: ReactNode = null;
  if (problem?.kind === 'far')
    notice = <Notice icon={<Navigation size={20} />} title={t(texts.farTitle).replace('{distance}', distanceText(problem.distance, locale))} text={t(texts.farText)} />;
  if (problem?.kind === 'vague') notice = <Notice icon={<Satellite size={20} />} title={t(texts.vagueTitle)} text={t(texts.vagueText)} />;
  if (problem?.kind === 'denied')
    notice = <Notice icon={<Lock size={20} />} title={t(texts.deniedTitle)} text={t(isApp() ? texts.deniedApp : texts.deniedWebsite)} />;

  return (
    <div className="mt-3 border-t border-night-line pt-3">
      {notice}
      <FormError error={complete.error} />
      <Button className={`w-full ${notice ? 'mt-3' : 'mt-1'}`} onClick={tickOff} disabled={checking || complete.isPending}>
        {t(checking ? texts.checking : texts.done)}
      </Button>
    </div>
  );
}

function Notice({ icon, title, text }: { icon: ReactNode; title: string; text: string }) {
  return (
    <div role="status" className="flex gap-3">
      <span aria-hidden="true" className="mt-0.5 shrink-0 text-accent">
        {icon}
      </span>
      <div>
        <p className="font-semibold">{title}</p>
        <p className="mt-0.5 text-[15px] text-on-night-muted">{text}</p>
      </div>
    </div>
  );
}
