import { localized, useText } from '../../i18n/locale';
import { Button } from '../ui/Button';

const texts = {
  title: localized({ en: 'Send someone on a quest', nl: 'Stuur iemand op een quest' }),
  lead: localized({
    en: 'Drop a pin on the map, say what to do, and see it done. For your family, friends or crew. Free.',
    nl: 'Zet een pin op de kaart, zeg wat er moet gebeuren en zie het gebeuren. Voor je familie, vrienden of crew. Gratis.',
  }),
  start: localized({ en: 'Start', nl: 'Start' }),
  madeBy: localized({ en: 'Made by Mikapp', nl: 'Gemaakt door Mikapp' }),
};

/** What Questpin is, once, for someone who arrives without an account or a link; the map behind it is the picture. */
export function Intro({ onStart }: { onStart: () => void }) {
  const t = useText();

  return (
    <section className="w-full max-w-md border-t-4 border-accent bg-night p-5 text-on-night shadow-[0_8px_24px_rgb(0_0_0/0.35)]">
      <h2 className="title text-5xl">{t(texts.title)}</h2>
      <p className="mt-3 text-lg">{t(texts.lead)}</p>
      <Button className="mt-5 w-full" onClick={onStart}>
        {t(texts.start)}
      </Button>
      <a href="https://mikapp.nl" className="mt-3 inline-flex min-h-11 items-center text-[15px] text-on-night-muted hover:text-on-night">
        {t(texts.madeBy)}
      </a>
    </section>
  );
}
