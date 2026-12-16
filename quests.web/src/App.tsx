import { useState } from 'react';
import { MapView } from './map/MapView';
import { QuestCard, type QuestCardQuest } from './components/QuestCard';
import { QuestPin } from './components/QuestPin';
import { TopBar } from './components/TopBar';
import { localized, useText } from './i18n/locale';

const texts = {
  map: localized({ en: 'Quest map', nl: 'Questkaart' }),
  example: localized({ en: 'Example', nl: 'Voorbeeld' }),
};

// Shows the look until people make their own quests (the next pull requests); it is marked as an example.
const exampleQuest: Record<'en' | 'nl', QuestCardQuest> = {
  en: {
    title: 'Bring her flowers',
    description: 'Tulips, any colour. Surprise me.',
    points: 50,
    address: 'Dam, Amsterdam',
    makerName: 'Jess',
    makerInitial: 'J',
  },
  nl: {
    title: 'Neem bloemen mee',
    description: 'Tulpen, maakt niet uit welke kleur. Verras me.',
    points: 50,
    address: 'Dam, Amsterdam',
    makerName: 'Jess',
    makerInitial: 'J',
  },
};
const examplePlace = { lng: 4.8927, lat: 52.3731 };

export function App() {
  const t = useText();
  const [selected, setSelected] = useState(true);
  const quest = t(exampleQuest);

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
                {selected && (
                  <div className="absolute bottom-0 left-full ml-2 hidden w-sm md:block">
                    <QuestCard quest={quest} tag={t(texts.example)} />
                  </div>
                )}
              </div>
            ),
          },
        ]}
      />
      <TopBar />
      {selected && (
        <div className="absolute inset-x-0 bottom-0 z-10 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:hidden">
          <QuestCard quest={quest} tag={t(texts.example)} />
        </div>
      )}
    </main>
  );
}
