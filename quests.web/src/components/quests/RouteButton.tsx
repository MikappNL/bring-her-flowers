import { Navigation } from 'lucide-react';
import { localized, useText } from '../../i18n/locale';
import { isAppleTouchDevice, routeLink, type RouteTarget } from '../../lib/route';
import { isApp } from '../../native/platform';

const texts = {
  route: localized({ en: 'Route', nl: 'Route' }),
  routeTo: localized({ en: 'Route to {place} in your maps app', nl: 'Route naar {place} in je kaarten-app' }),
};

function target(): RouteTarget {
  if (isApp()) return 'app';
  return isAppleTouchDevice(navigator.userAgent, navigator.maxTouchPoints) ? 'apple' : 'web';
}

type Props = { latitude: number; longitude: number; label: string };

/**
 * Directions to the pin in the navigation app someone already uses. A framed quiet button rather than an underlined
 * place name, so the quest's one pink button stays the main action.
 */
export function RouteButton({ latitude, longitude, label }: Props) {
  const t = useText();
  const where = target();

  return (
    <a
      href={routeLink({ latitude, longitude, label }, where)}
      // The app hands geo: to Android itself; on the web the maps open beside the quest instead of replacing it.
      {...(where === 'app' ? {} : { target: '_blank', rel: 'noopener noreferrer' })}
      aria-label={t(texts.routeTo).replace('{place}', label)}
      className="inline-flex min-h-11 shrink-0 items-center gap-1.5 border border-night-line px-3 text-[15px] font-semibold text-on-night hover:border-on-night-muted"
    >
      <Navigation size={16} aria-hidden="true" />
      {t(texts.route)}
    </a>
  );
}
