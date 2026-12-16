import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { confirmAddress, deleteMe, sendAddressCode, signOut, updateMe } from '../../api/me';
import { meKey } from '../../hooks/useMe';
import { localized, useText } from '../../i18n/locale';
import { clearSessionKey } from '../../lib/session';
import type { Me } from '../../types/api';
import { Button } from '../ui/Button';
import { FormError } from '../ui/FormError';
import { EmailCodeForm } from './EmailCodeForm';

const texts = {
  keepTitle: localized({ en: 'Keep your account', nl: 'Bewaar je account' }),
  keepLead: localized({
    en: 'Add your e-mail address to keep your points and play on another device. We send it codes, and a short mail when someone makes a quest for you.',
    nl: 'Voeg je e-mailadres toe om je punten te bewaren en op een ander apparaat te spelen. We sturen er codes naartoe, en een korte mail als iemand een quest voor je maakt.',
  }),
  keep: localized({ en: 'Keep my account', nl: 'Bewaar mijn account' }),
  keptTitle: localized({ en: 'Your account', nl: 'Je account' }),
  kept: localized({ en: 'Kept with {email}.', nl: 'Bewaard met {email}.' }),
  mailOnQuest: localized({
    en: 'E-mail me when someone makes a quest for me',
    nl: 'Mail me als iemand een quest voor me maakt',
  }),
  signOut: localized({ en: 'Sign out on this device', nl: 'Uitloggen op dit apparaat' }),
  delete: localized({ en: 'Delete my account', nl: 'Mijn account verwijderen' }),
  sureDelete: localized({
    en: 'Your quests, your crew and your points are gone for good. Quests you completed for others open again.',
    nl: 'Je quests, je crew en je punten zijn dan voorgoed weg. Quests die je voor anderen voltooide, gaan weer open.',
  }),
  sureGuest: localized({
    en: 'Without an e-mail address there is no way back in after this.',
    nl: 'Zonder e-mailadres kun je hierna niet meer terug.',
  }),
  privacy: localized({ en: 'What we keep (privacy)', nl: 'Wat we bewaren (privacy)' }),
  yesDelete: localized({ en: 'Yes, delete everything', nl: 'Ja, verwijder alles' }),
};

/** Keeping the account with an address, signing out and deleting it, at the bottom of the profile. */
export function AccountSection({ me }: { me: Me }) {
  const t = useText();
  const queryClient = useQueryClient();
  const [confirming, setConfirming] = useState(false);

  function leave() {
    clearSessionKey();
    // A fresh start of the app, so nothing of this account stays in memory.
    location.assign('/');
  }

  const remove = useMutation({ mutationFn: deleteMe, onSuccess: leave });
  const out = useMutation({ mutationFn: signOut, onSettled: leave });
  const mail = useMutation({
    mutationFn: (on: boolean) => updateMe({ emailOnNewQuest: on }),
    onSuccess: (updated) => queryClient.setQueryData(meKey, updated),
  });

  return (
    <section className="mt-6 border-t border-night-line pt-4">
      <h3 className="title text-xl">{t(me.email ? texts.keptTitle : texts.keepTitle)}</h3>
      {me.email ? (
        <>
          <p className="mt-1 text-[15px] break-words">{t(texts.kept).replace('{email}', me.email)}</p>
          <label className="mt-2 flex min-h-11 cursor-pointer items-center gap-3">
            <input
              type="checkbox"
              className="size-5 shrink-0 cursor-pointer accent-accent"
              checked={me.emailOnNewQuest}
              disabled={mail.isPending}
              onChange={(event) => mail.mutate(event.target.checked)}
            />
            <span>{t(texts.mailOnQuest)}</span>
          </label>
          <FormError error={mail.error} />
          <Button variant="quiet" className="mt-1 -ml-2" onClick={() => out.mutate()} disabled={out.isPending}>
            {t(texts.signOut)}
          </Button>
        </>
      ) : (
        <>
          <p className="mt-1 mb-3 text-[15px] text-on-night-muted">{t(texts.keepLead)}</p>
          <EmailCodeForm
            send={sendAddressCode}
            confirm={(email, code) => confirmAddress(email, code).then((updated) => queryClient.setQueryData(meKey, updated))}
            submitLabel={t(texts.keep)}
          />
        </>
      )}
      <div className="mt-6">
        {confirming ? (
          <div role="alert">
            <p className="text-[15px]">{t(texts.sureDelete)}</p>
            {!me.email && <p className="mt-1 text-[15px] font-semibold">{t(texts.sureGuest)}</p>}
            <FormError error={remove.error} />
            <Button variant="quiet" className="-ml-2" onClick={() => remove.mutate()} disabled={remove.isPending}>
              {t(texts.yesDelete)}
            </Button>
          </div>
        ) : (
          <Button variant="quiet" className="-ml-2" onClick={() => setConfirming(true)}>
            {t(texts.delete)}
          </Button>
        )}
      </div>
      <a href="/privacy" className="mt-2 inline-flex min-h-11 items-center text-on-night-muted underline underline-offset-4 hover:text-on-night">
        {t(texts.privacy)}
      </a>
    </section>
  );
}
