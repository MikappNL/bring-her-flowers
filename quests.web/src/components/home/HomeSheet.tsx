import { useState } from 'react';
import { Home as HomeGlyph } from 'lucide-react';
import { useHome } from '../../hooks/useHome';
import { localized, useText } from '../../i18n/locale';
import { removeHome } from '../../lib/home';
import { Button } from '../ui/Button';
import { Sheet } from '../ui/Sheet';

const texts = {
  title: localized({ en: 'Your home', nl: 'Mijn huis' }),
  none: localized({ en: 'Your home is not on the map yet', nl: 'Je huis staat nog niet op de kaart' }),
  onlyYou: localized({ en: 'Only you see your home', nl: 'Alleen jij ziet je huis' }),
  stays: localized({
    en: 'It stays on this device: we never receive it. On another device you put it down again.',
    nl: 'Het blijft op dit apparaat: wij krijgen het niet. Op een ander apparaat zet je het opnieuw neer.',
  }),
  place: localized({ en: 'Put your home on the map', nl: 'Zet je huis op de kaart' }),
  spot: localized({ en: 'A spot on the map', nl: 'Een plek op de kaart' }),
  move: localized({ en: 'Move', nl: 'Verplaatsen' }),
  remove: localized({ en: 'Take away', nl: 'Haal weg' }),
  sureRemove: localized({ en: 'Yes, take your home away', nl: 'Ja, haal je huis weg' }),
  removeNote: localized({ en: 'Your home goes from the map on this device.', nl: 'Je huis verdwijnt van de kaart op dit apparaat.' }),
};

type Props = {
  meId: string;
  /** The place is picked on the map, so the sheet makes way for it. */
  onPlace: () => void;
  onClose: () => void;
};

/** Your own home: put on the map, moved or taken away, and kept on this device only. */
export function HomeSheet({ meId, onPlace, onClose }: Props) {
  const t = useText();
  const home = useHome(meId);
  const [confirming, setConfirming] = useState(false);

  if (!home) {
    return (
      <Sheet title={t(texts.title)} onClose={onClose}>
        <h3 className="title text-2xl">{t(texts.none)}</h3>
        <p className="mt-1 text-[15px] text-on-night-muted">{t(texts.stays)}</p>
        <Button className="mt-4 flex w-full items-center justify-center gap-2" onClick={onPlace}>
          <HomeGlyph size={20} aria-hidden="true" />
          {t(texts.place)}
        </Button>
      </Sheet>
    );
  }

  return (
    <Sheet title={t(texts.title)} onClose={onClose}>
      <h3 className="title text-2xl">{t(texts.onlyYou)}</h3>
      <p className="mt-1">{home.address ?? t(texts.spot)}</p>
      <p className="mt-1 text-[15px] text-on-night-muted">{t(texts.stays)}</p>
      <div className="mt-6 flex flex-col">
        <Button variant="quiet" className="-ml-2 self-start" onClick={onPlace}>
          {t(texts.move)}
        </Button>
        {confirming ? (
          <div role="alert" className="mt-2">
            <p className="text-[15px]">{t(texts.removeNote)}</p>
            <Button
              variant="quiet"
              className="-ml-2"
              onClick={() => {
                removeHome(meId);
                setConfirming(false);
              }}
            >
              {t(texts.sureRemove)}
            </Button>
          </div>
        ) : (
          <Button variant="quiet" className="-ml-2 self-start" onClick={() => setConfirming(true)}>
            {t(texts.remove)}
          </Button>
        )}
      </div>
    </Sheet>
  );
}
