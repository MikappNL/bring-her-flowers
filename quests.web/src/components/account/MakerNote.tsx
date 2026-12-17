import { ArrowUpRight, Coffee, X } from 'lucide-react';
import { localized, useLocale, useText } from '../../i18n/locale';
import { makerUrl, supportUrl } from '../../lib/maker';
import { isApp } from '../../native/platform';

const texts = {
  title: localized({ en: 'Enjoying Questpin?', nl: 'Bevalt Questpin?' }),
  lead: localized({
    en: 'I am Mika, and I make Questpin free for everyone. With Mikapp I also build websites and apps for businesses.',
    nl: 'Ik ben Mika en ik maak Questpin gratis voor iedereen. Met Mikapp bouw ik ook websites en apps voor bedrijven.',
  }),
  link: localized({ en: 'Get your own app made', nl: 'Laat zelf een app maken' }),
  coffee: localized({ en: 'Buy me a coffee', nl: 'Trakteer me op koffie' }),
  close: localized({ en: 'Close', nl: 'Sluiten' }),
};

const quietLink = 'inline-flex min-h-11 items-center gap-2 border border-night-line px-3 text-on-night hover:border-on-night-muted';

/**
 * A coffee for Mika, on the website only: Google Play counts a payment to a developer outside its own billing as a
 * breach of its Payments policy (it removed such links from AnkiDroid in 2026), so the Android app leaves it out.
 */
function CoffeeLink({ onClick }: { onClick?: () => void }) {
  const t = useText();
  const { locale } = useLocale();
  if (isApp()) return null;

  return (
    <a href={supportUrl(locale)} target="_blank" rel="noopener" onClick={onClick} className={quietLink}>
      <Coffee size={20} aria-hidden="true" className="text-accent" />
      {t(texts.coffee)}
      <ArrowUpRight size={18} aria-hidden="true" />
    </a>
  );
}

/** At the bottom of the profile, always there: who makes the app, and the way to Mikapp. Quiet, since Save is the pink button there; only the coffee cup is pink. */
export function MakerNote() {
  const t = useText();
  const { locale } = useLocale();

  return (
    <section className="mt-6 border-t border-night-line pt-4">
      <h3 className="title text-xl">{t(texts.title)}</h3>
      <p className="mt-1 text-[15px] text-on-night-muted">{t(texts.lead)}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <CoffeeLink />
        <a href={makerUrl(locale, 'profile')} target="_blank" rel="noopener" className={quietLink}>
          {t(texts.link)}
          <ArrowUpRight size={18} aria-hidden="true" />
        </a>
      </div>
    </section>
  );
}

/** Once, on the map: the same note as a card until someone taps through or closes it. Quiet too: "New quest" stays the one pink button. */
export function MakerCard({ onDone }: { onDone: () => void }) {
  const t = useText();
  const { locale } = useLocale();

  return (
    <section className="card-line relative bg-night p-4 text-on-night">
      <div className="flex items-start justify-between gap-3">
        <h2 className="title text-2xl">{t(texts.title)}</h2>
        <button type="button" onClick={onDone} aria-label={t(texts.close)} className="-mt-2 -mr-2 grid size-11 shrink-0 cursor-pointer place-items-center text-on-night-muted hover:text-on-night">
          <X size={22} aria-hidden="true" />
        </button>
      </div>
      <p className="mt-1">{t(texts.lead)}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <CoffeeLink onClick={onDone} />
        <a href={makerUrl(locale, 'card')} target="_blank" rel="noopener" onClick={onDone} className={quietLink}>
          {t(texts.link)}
          <ArrowUpRight size={18} aria-hidden="true" />
        </a>
      </div>
    </section>
  );
}
