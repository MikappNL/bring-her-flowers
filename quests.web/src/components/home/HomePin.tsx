import { Lock, X } from 'lucide-react';
import { localized, useText } from '../../i18n/locale';
import type { Home } from '../../lib/home';
import type { AvatarColour } from '../../types/api';
import { Button } from '../ui/Button';
import { HomeIcon } from './HomeIcon';

const texts = {
  home: localized({ en: 'Home', nl: 'Thuis' }),
  pin: localized({ en: 'Your home, only you see it', nl: 'Je huis, alleen jij ziet het' }),
  onlyYou: localized({ en: 'Only you see your home. It stays on this device.', nl: 'Alleen jij ziet je huis. Het blijft op dit apparaat.' }),
  open: localized({ en: 'Your home', nl: 'Mijn huis' }),
  close: localized({ en: 'Close', nl: 'Sluiten' }),
};

export const homeSize = 44;

/** Your home on the map: a house tile with a lock while only you see it, and "Home" under it. */
export function HomePin({ colour, selected, onSelect }: { colour: AvatarColour; selected: boolean; onSelect: () => void }) {
  const t = useText();
  return (
    <button type="button" onClick={onSelect} aria-pressed={selected} aria-label={t(texts.pin)} className="flex cursor-pointer flex-col items-center gap-1">
      <span
        className={`map-tile grid place-items-center bg-night shadow-[0_3px_8px_rgb(0_0_0/0.35)] ${selected ? 'outline-3 outline-offset-2 outline-on-night' : ''}`}
        style={{ width: homeSize, height: homeSize }}
      >
        <HomeIcon colour={colour} size={36} locked />
      </span>
      <span aria-hidden="true" className="text-[15px] font-semibold text-on-night italic [text-shadow:0_0_3px_var(--night),0_0_3px_var(--night),0_0_3px_var(--night)]">
        {t(texts.home)}
      </span>
    </button>
  );
}

/** What a tap on your home shows: where it is, who sees it, and the way to change it. */
export function HomeCard({ home, colour, onOpen, onClose }: { home: Home; colour: AvatarColour; onOpen: () => void; onClose: () => void }) {
  const t = useText();
  return (
    <article className="card-line relative w-full max-w-sm bg-night p-4 text-on-night shadow-[0_8px_24px_rgb(0_0_0/0.35)]">
      <header className="flex items-center gap-3">
        <span className="map-tile grid size-11 shrink-0 place-items-center bg-night-raised">
          <HomeIcon colour={colour} size={32} locked={false} />
        </span>
        <h2 className="title min-w-0 flex-1 text-2xl break-words">{t(texts.home)}</h2>
        <button
          type="button"
          onClick={onClose}
          aria-label={t(texts.close)}
          className="-mt-2 -mr-2 grid size-11 shrink-0 cursor-pointer place-items-center self-start text-on-night-muted hover:text-on-night"
        >
          <X size={24} aria-hidden="true" />
        </button>
      </header>
      {home.address && <p className="mt-3">{home.address}</p>}
      <p className="mt-1 flex items-start gap-2 text-[15px] text-on-night-muted">
        <Lock size={16} aria-hidden="true" className="mt-1 shrink-0" />
        {t(texts.onlyYou)}
      </p>
      <Button variant="quiet" className="mt-2 -ml-2" onClick={onOpen}>
        {t(texts.open)}
      </Button>
    </article>
  );
}
