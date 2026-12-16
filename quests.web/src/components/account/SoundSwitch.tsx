import { useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { localized, useText } from '../../i18n/locale';
import { setSoundOn, soundOn } from '../../lib/sound';

const texts = {
  label: localized({ en: 'Sound when a quest is done', nl: 'Geluidje bij een voltooide quest' }),
};

/** On this device only, like the map; turning it on plays the sound once. */
export function SoundSwitch() {
  const t = useText();
  const [on, setOn] = useState(soundOn);

  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      onClick={() => {
        setSoundOn(!on);
        setOn(!on);
      }}
      className="flex min-h-11 w-full cursor-pointer items-center justify-between gap-3 text-left text-on-night"
    >
      <span className="flex items-center gap-2">
        {on ? <Volume2 size={18} aria-hidden="true" /> : <VolumeX size={18} aria-hidden="true" className="text-on-night-muted" />}
        {t(texts.label)}
      </span>
      <span aria-hidden="true" className={`flex h-6 w-11 items-center border-2 p-0.5 ${on ? 'justify-end border-accent bg-accent' : 'justify-start border-night-line'}`}>
        <span className={`size-4 ${on ? 'bg-on-accent' : 'bg-on-night-muted'}`} />
      </span>
    </button>
  );
}
