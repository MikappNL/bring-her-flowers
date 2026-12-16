import { useEffect, useState } from 'react';
import { ApiError } from './api/client';
import { MapView } from './map/MapView';
import { QuestCard, type QuestCardQuest } from './components/QuestCard';
import { QuestPin } from './components/QuestPin';
import { TopBar } from './components/TopBar';
import { ProfileSheet } from './components/account/ProfileSheet';
import { WelcomeCard } from './components/account/WelcomeCard';
import { Button } from './components/ui/Button';
import { useMe } from './hooks/useMe';
import { localized, useLocale, useText, type Localized } from './i18n/locale';
import { sessionKey } from './lib/session';

const texts = {
  map: localized({ en: 'Quest map', nl: 'Questkaart' }),
  example: localized({ en: 'Example', nl: 'Voorbeeld' }),
  unreachable: localized({
    en: 'We cannot reach the quests right now. Check your connection.',
    nl: 'We kunnen de quests nu niet bereiken. Controleer je verbinding.',
  }),
  retry: localized({ en: 'Try again', nl: 'Opnieuw proberen' }),
};

// Shows how a quest looks until people make their own (the next steps); it is marked as an example.
const exampleQuest: Localized<QuestCardQuest> = localized({
  en: {
    title: 'Bring her flowers',
    description: 'Tulips, any colour. Surprise me.',
    points: 50,
    address: 'Dam, Amsterdam',
    makerName: 'Jess',
    makerColour: 'Pink',
    makerEmoji: null,
  },
  nl: {
    title: 'Neem bloemen mee',
    description: 'Tulpen, maakt niet uit welke kleur. Verras me.',
    points: 50,
    address: 'Dam, Amsterdam',
    makerName: 'Jess',
    makerColour: 'Pink',
    makerEmoji: null,
  },
});
const examplePlace = { lng: 4.8927, lat: 52.3731 };

export function App() {
  const t = useText();
  const { setLocale } = useLocale();
  const me = useMe();
  const [selected, setSelected] = useState(true);
  const [profileOpen, setProfileOpen] = useState(false);
  const quest = t(exampleQuest);

  const language = me.data?.language;
  useEffect(() => {
    // The account's language wins over the device's, so every device of theirs speaks the same.
    if (language) setLocale(language === 'Nl' ? 'nl' : 'en');
  }, [language, setLocale]);

  const signedOut = !me.data && (sessionKey() === null || (me.error instanceof ApiError && me.error.status === 401));
  const unreachable = !me.data && !signedOut && me.isError;

  let bottom = null;
  if (signedOut) bottom = <WelcomeCard />;
  else if (unreachable)
    bottom = (
      <div role="alert" className="w-full max-w-sm border-t-4 border-accent bg-night p-4">
        <p>{t(texts.unreachable)}</p>
        <Button className="mt-3 w-full" onClick={() => me.refetch()}>
          {t(texts.retry)}
        </Button>
      </div>
    );
  else if (me.data && selected)
    bottom = (
      <div className="w-full md:hidden">
        <QuestCard quest={quest} tag={t(texts.example)} />
      </div>
    );

  return (
    <main className="relative h-full overflow-hidden">
      <MapView
        label={t(texts.map)}
        center={[examplePlace.lng, examplePlace.lat]}
        zoom={15}
        markers={[
          {
            id: 'example',
            ...examplePlace,
            content: (
              <div className="relative">
                <QuestPin kind="flowers" label={quest.title} selected={selected} onSelect={() => setSelected(!selected)} />
                {me.data && selected && (
                  <div className="absolute bottom-0 left-full ml-2 hidden w-sm md:block">
                    <QuestCard quest={quest} tag={t(texts.example)} />
                  </div>
                )}
              </div>
            ),
          },
        ]}
      />
      <TopBar me={me.data} onOpenProfile={() => setProfileOpen(true)} />
      {bottom && (
        <div className="absolute inset-x-0 bottom-0 z-10 flex justify-center p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:justify-start">
          {bottom}
        </div>
      )}
      {profileOpen && me.data && <ProfileSheet me={me.data} onClose={() => setProfileOpen(false)} />}
    </main>
  );
}
