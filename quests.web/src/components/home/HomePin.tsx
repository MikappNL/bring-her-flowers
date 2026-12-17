import { Lock, Plus, Users, X } from 'lucide-react';
import type { ReactNode } from 'react';
import { localized, useText } from '../../i18n/locale';
import type { Home } from '../../lib/home';
import type { HomeTile } from '../../lib/homes';
import type { Person } from '../../types/api';
import { Button } from '../ui/Button';
import { HomeIcon } from './HomeIcon';

const texts = {
  home: localized({ en: 'Home', nl: 'Thuis' }),
  ownPrivate: localized({ en: 'Your home, only you see it', nl: 'Je huis, alleen jij ziet het' }),
  ownShared: localized({ en: 'Your home', nl: 'Je huis' }),
  othersHome: localized({ en: 'Home of {names}', nl: 'Huis van {names}' }),
  onlyYou: localized({ en: 'Only you see your home. It stays on this device.', nl: 'Alleen jij ziet je huis. Het blijft op dit apparaat.' }),
  onePerson: localized({ en: '1 person sees your home.', nl: '1 persoon ziet je huis.' }),
  people: localized({ en: '{count} people see your home.', nl: '{count} mensen zien je huis.' }),
  alsoHere: localized({ en: '{names} lives here too, or right next door.', nl: '{names} woont hier ook, of vlak naast je.' }),
  livesHere: localized({ en: '{names} lives here.', nl: '{names} woont hier.' }),
  liveHere: localized({ en: '{names} live here.', nl: '{names} wonen hier.' }),
  shared: localized({ en: 'Shared with you, and only seen by who they pick.', nl: 'Gedeeld met jou, en alleen te zien voor wie zij kiezen.' }),
  somewhere: localized({ en: '{name} lives somewhere here', nl: '{name} woont hier ergens' }),
  open: localized({ en: 'Your home', nl: 'Mijn huis' }),
  newQuest: localized({ en: 'New quest here', nl: 'Nieuwe quest hier' }),
  close: localized({ en: 'Close', nl: 'Sluiten' }),
};

export const homeSize = 44;

const names = (people: Person[]) => people.map((person) => person.name).join(' & ');

/**
 * A home on the map: a house tile in its owner's colour with a name under it. Your own says "Home" and has a lock
 * while only you see it; homes on one spot share a tile and name everyone who lives there.
 */
export function HomePin({ tile, shared, selected, onSelect }: { tile: HomeTile; shared: boolean; selected: boolean; onSelect: () => void }) {
  const t = useText();
  const alone = tile.owners.length === 1;
  const label = tile.own && alone ? t(texts.home) : names(tile.owners);
  const name = tile.own ? t(shared ? texts.ownShared : texts.ownPrivate) : t(texts.othersHome).replace('{names}', names(tile.owners));
  return (
    <button type="button" onClick={onSelect} aria-pressed={selected} aria-label={name} className="flex cursor-pointer flex-col items-center gap-1">
      <span
        className={`map-tile grid place-items-center bg-night shadow-[0_3px_8px_rgb(0_0_0/0.35)] ${selected ? 'outline-3 outline-offset-2 outline-on-night' : ''}`}
        style={{ width: homeSize, height: homeSize }}
      >
        <HomeIcon colour={tile.owners[0].colour} size={36} locked={tile.own && !shared} />
      </span>
      <MapName>{label}</MapName>
    </button>
  );
}

/** A home seen roughly: only words in the middle of its circle, so nothing on the map points at one house. */
export function RoughHomeLabel({ owner }: { owner: Person }) {
  const t = useText();
  return <MapName>{t(texts.somewhere).replace('{name}', owner.name)}</MapName>;
}

function MapName({ children }: { children: ReactNode }) {
  return (
    <span className="max-w-40 text-center text-[15px] leading-tight font-semibold text-on-night italic [text-shadow:0_0_3px_var(--night),0_0_3px_var(--night),0_0_3px_var(--night)]">
      {children}
    </span>
  );
}

type OwnProps = { home: Home; tile: HomeTile; seenBy: number; onOpen: () => void; onNewQuest: () => void; onClose: () => void };

/** What a tap on your home shows: where it is, who sees it, and the way to change it. */
export function HomeCard({ home, tile, seenBy, onOpen, onNewQuest, onClose }: OwnProps) {
  const t = useText();
  const others = tile.owners.slice(1);
  const seen = seenBy === 0 ? t(texts.onlyYou) : seenBy === 1 ? t(texts.onePerson) : t(texts.people).replace('{count}', String(seenBy));
  return (
    <Card icon={<HomeIcon colour={tile.owners[0].colour} size={32} locked={false} />} title={t(texts.home)} onClose={onClose}>
      {home.address && <p className="mt-3">{home.address}</p>}
      <p className="mt-1 flex items-start gap-2 text-[15px] text-on-night-muted">
        {seenBy === 0 ? <Lock size={16} aria-hidden="true" className="mt-1 shrink-0" /> : <Users size={16} aria-hidden="true" className="mt-1 shrink-0" />}
        {seen}
      </p>
      {others.length > 0 && <p className="mt-1 text-[15px] text-on-night-muted">{t(texts.alsoHere).replace('{names}', names(others))}</p>}
      <Button variant="quiet" className="mt-2 -ml-2" onClick={onOpen}>
        {t(texts.open)}
      </Button>
      <NewQuestHere onClick={onNewQuest} />
    </Card>
  );
}

/** Someone else's home, which they share with you exactly. */
export function SharedHomeCard({ tile, onNewQuest, onClose }: { tile: HomeTile; onNewQuest: () => void; onClose: () => void }) {
  const t = useText();
  return (
    <Card icon={<HomeIcon colour={tile.owners[0].colour} size={32} locked={false} />} title={names(tile.owners)} onClose={onClose}>
      <p className="mt-3">{t(tile.owners.length === 1 ? texts.livesHere : texts.liveHere).replace('{names}', names(tile.owners))}</p>
      <p className="mt-1 text-[15px] text-on-night-muted">{t(texts.shared)}</p>
      <NewQuestHere onClick={onNewQuest} />
    </Card>
  );
}

/** The card's one main button, like a hangout's: the map's own "New quest" makes way for it. */
function NewQuestHere({ onClick }: { onClick: () => void }) {
  const t = useText();
  return (
    <Button className="mt-4 flex w-full items-center justify-center gap-2" onClick={onClick}>
      <Plus size={22} strokeWidth={3} aria-hidden="true" />
      {t(texts.newQuest)}
    </Button>
  );
}

function Card({ icon, title, onClose, children }: { icon: ReactNode; title: string; onClose: () => void; children: ReactNode }) {
  const t = useText();
  return (
    <article className="card-line relative w-full max-w-sm bg-night p-4 text-on-night shadow-[0_8px_24px_rgb(0_0_0/0.35)]">
      <header className="flex items-center gap-3">
        <span className="map-tile grid size-11 shrink-0 place-items-center bg-night-raised">{icon}</span>
        <h2 className="title min-w-0 flex-1 text-2xl break-words">{title}</h2>
        <button
          type="button"
          onClick={onClose}
          aria-label={t(texts.close)}
          className="-mt-2 -mr-2 grid size-11 shrink-0 cursor-pointer place-items-center self-start text-on-night-muted hover:text-on-night"
        >
          <X size={24} aria-hidden="true" />
        </button>
      </header>
      {children}
    </article>
  );
}
