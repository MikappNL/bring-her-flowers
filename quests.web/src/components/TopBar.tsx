import { localized, useText } from '../i18n/locale';
import { appName } from '../lib/app';
import type { Me } from '../types/api';
import { Avatar } from './account/Avatar';
import { LanguageSwitch } from './LanguageSwitch';

const texts = {
  profile: localized({ en: 'Your profile', nl: 'Je profiel' }),
};

type Props = {
  me: Me | undefined;
  onOpenProfile: () => void;
};

/** The name of the app, and on the right the person's own square once they play (the language until then). */
export function TopBar({ me, onOpenProfile }: Props) {
  const t = useText();

  return (
    <header className="pointer-events-none absolute inset-x-0 top-0 z-10 flex items-start justify-between gap-3 p-3 pt-[max(0.75rem,env(safe-area-inset-top))]">
      <h1 className="title pointer-events-auto bg-night px-3 py-1.5 text-xl">{appName}</h1>
      <div className="pointer-events-auto">
        {me ? (
          <button type="button" onClick={onOpenProfile} aria-label={t(texts.profile)} className="flex cursor-pointer items-center gap-2 bg-night pr-3">
            <Avatar name={me.name} colour={me.colour} emoji={me.emoji} />
            <span className="title max-w-32 truncate text-lg">{me.name}</span>
          </button>
        ) : (
          <LanguageSwitch />
        )}
      </div>
    </header>
  );
}
