import { Check } from 'lucide-react';
import { localized, useText, type Localized } from '../../i18n/locale';
import { AvatarColour } from '../../types/api';
import { avatarBackgrounds } from '../../lib/avatar';

const colourNames: Record<AvatarColour, Localized<string>> = {
  Pink: localized({ en: 'Pink', nl: 'Roze' }),
  Orange: localized({ en: 'Orange', nl: 'Oranje' }),
  Yellow: localized({ en: 'Yellow', nl: 'Geel' }),
  Green: localized({ en: 'Green', nl: 'Groen' }),
  Teal: localized({ en: 'Teal', nl: 'Turquoise' }),
  Blue: localized({ en: 'Blue', nl: 'Blauw' }),
  Violet: localized({ en: 'Violet', nl: 'Paars' }),
  Coral: localized({ en: 'Coral', nl: 'Koraal' }),
};

const texts = {
  legend: localized({ en: 'Your colour', nl: 'Je kleur' }),
};

type Props = {
  value: AvatarColour;
  onChange: (colour: AvatarColour) => void;
};

export function ColourPicker({ value, onChange }: Props) {
  const t = useText();

  return (
    <fieldset>
      <legend className="mb-2 text-[15px] text-on-night-muted">{t(texts.legend)}</legend>
      <div className="flex flex-wrap gap-2">
        {Object.values(AvatarColour).map((colour) => (
          <label key={colour} className={`grid size-11 cursor-pointer place-items-center text-on-accent has-focus-visible:outline-3 has-focus-visible:outline-accent ${avatarBackgrounds[colour]}`}>
            <input
              type="radio"
              name="colour"
              value={colour}
              checked={colour === value}
              onChange={() => onChange(colour)}
              className="sr-only"
            />
            <span className="sr-only">{t(colourNames[colour])}</span>
            {colour === value && <Check size={22} strokeWidth={3} aria-hidden="true" />}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
