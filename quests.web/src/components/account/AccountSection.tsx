import { useState, type ReactNode } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { FileText, LogOut, ShieldCheck, Trash2 } from 'lucide-react';
import { confirmAddress, deleteMe, sendAddressCode, signOut, updateMe } from '../../api/me';
import { meKey } from '../../hooks/useMe';
import { localized, useText } from '../../i18n/locale';
import { removeHome } from '../../lib/home';
import { forgetLastPlace } from '../../lib/lastPlace';
import { clearSessionKey } from '../../lib/session';
import type { Me } from '../../types/api';
import { Button } from '../ui/Button';
import { FormError } from '../ui/FormError';
import { EmailCodeForm } from './EmailCodeForm';
import { Sheet } from '../ui/Sheet';
import { SignInMethods } from './SignInMethods';

const texts = {
  keepTitle: localized({ en: 'Keep your account', nl: 'Bewaar je account' }),
  keepLead: localized({
    en: 'Add your e-mail address to keep your points and play on another device. We send it codes, and a short mail when someone makes a quest for you.',
    nl: 'Voeg je e-mailadres toe om je punten te bewaren en op een ander apparaat te spelen. We sturen er codes naartoe, en een korte mail als iemand een quest voor je maakt.',
  }),
  keep: localized({ en: 'Keep my account', nl: 'Bewaar mijn account' }),
  keptTitle: localized({ en: 'Your account', nl: 'Je account' }),
  email: localized({ en: 'E-mail address', nl: 'E-mailadres' }),
  change: localized({ en: 'Change', nl: 'Wijzigen' }),
  changeLead: localized({
    en: 'Fill in your new address. We send a code to it, and a note to the old one.',
    nl: 'Vul je nieuwe adres in. We sturen er een code naartoe, en een berichtje naar het oude.',
  }),
  changeButton: localized({ en: 'Change my address', nl: 'Wijzig mijn adres' }),
  noCode: localized({
    en: 'No code? Then this address may already belong to an account. Sign in with it instead.',
    nl: 'Geen code gekregen? Dan hoort dit adres misschien al bij een account. Log er dan mee in.',
  }),
  cancel: localized({ en: 'Cancel', nl: 'Annuleren' }),
  mailOnQuest: localized({
    en: 'E-mail me when someone makes a quest for me',
    nl: 'Mail me als iemand een quest voor me maakt',
  }),
  signInMethods: localized({ en: 'Ways to sign in', nl: 'Manieren om in te loggen' }),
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

const rowLook = 'flex min-h-11 w-full cursor-pointer items-center gap-3 text-left text-on-night-muted hover:text-on-night disabled:cursor-wait';

function Row({ icon, children, ...props }: { icon: ReactNode; children: ReactNode; onClick: () => void; disabled?: boolean }) {
  return (
    <button type="button" className={rowLook} {...props}>
      {icon}
      {children}
    </button>
  );
}

/** The address, how to sign in, signing out and deleting the account, at the bottom of the profile. */
export function AccountSection({ me }: { me: Me }) {
  const t = useText();
  const queryClient = useQueryClient();
  const [confirming, setConfirming] = useState(false);
  const [changing, setChanging] = useState(false);
  const [methods, setMethods] = useState(false);

  function leave() {
    clearSessionKey();
    forgetLastPlace();
    // A fresh start of the app, so nothing of this account stays in memory.
    location.assign('/');
  }

  const remove = useMutation({
    mutationFn: deleteMe,
    onSuccess: () => {
      // The home never reached the API, so this device is the one place to forget it.
      removeHome(me.id);
      leave();
    },
  });
  const out = useMutation({ mutationFn: signOut, onSettled: leave });
  const mail = useMutation({
    mutationFn: (on: boolean) => updateMe({ emailOnNewQuest: on }),
    onSuccess: (updated) => queryClient.setQueryData(meKey, updated),
  });
  const keepAddress = (email: string, code: string) =>
    confirmAddress(email, code).then((updated) => {
      queryClient.setQueryData(meKey, updated);
      setChanging(false);
    });

  const icon = 'size-5 shrink-0';

  return (
    <section className="mt-6 border-t border-night-line pt-4">
      <h3 className="title text-xl">{t(me.email ? texts.keptTitle : texts.keepTitle)}</h3>
      {me.email ? (
        <>
          {changing ? (
            <div className="mt-2">
              <p className="mb-3 text-[15px] text-on-night-muted">{t(texts.changeLead)}</p>
              <EmailCodeForm send={sendAddressCode} confirm={keepAddress} submitLabel={t(texts.changeButton)} noCode={t(texts.noCode)} />
              <Button variant="quiet" className="mt-1 -ml-2" onClick={() => setChanging(false)}>
                {t(texts.cancel)}
              </Button>
            </div>
          ) : (
            <div className="mt-2 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[15px] text-on-night-muted">{t(texts.email)}</p>
                <p className="break-words">{me.email}</p>
              </div>
              <Button variant="quiet" className="shrink-0 border border-night-line" onClick={() => setChanging(true)}>
                {t(texts.change)}
              </Button>
            </div>
          )}
          <label className="mt-3 flex min-h-11 cursor-pointer items-center gap-3">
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
        </>
      ) : (
        <>
          <p className="mt-1 mb-3 text-[15px] text-on-night-muted">{t(texts.keepLead)}</p>
          <EmailCodeForm send={sendAddressCode} confirm={keepAddress} submitLabel={t(texts.keep)} noCode={t(texts.noCode)} />
        </>
      )}

      <div className="mt-6 border-t border-night-line pt-2">
        {me.email && (
          <Row icon={<ShieldCheck className={icon} aria-hidden="true" />} onClick={() => setMethods(true)}>
            {t(texts.signInMethods)}
          </Row>
        )}
        {me.email && (
          <Row icon={<LogOut className={icon} aria-hidden="true" />} onClick={() => out.mutate()} disabled={out.isPending}>
            {t(texts.signOut)}
          </Row>
        )}
        {confirming ? (
          <div role="alert" className="py-2">
            <p className="text-[15px]">{t(texts.sureDelete)}</p>
            {!me.email && <p className="mt-1 text-[15px] font-semibold">{t(texts.sureGuest)}</p>}
            <FormError error={remove.error} />
            <Button variant="quiet" className="mt-1 border border-night-line" onClick={() => remove.mutate()} disabled={remove.isPending}>
              {t(texts.yesDelete)}
            </Button>
          </div>
        ) : (
          <Row icon={<Trash2 className={icon} aria-hidden="true" />} onClick={() => setConfirming(true)}>
            {t(texts.delete)}
          </Row>
        )}
        <a href="/privacy" className={rowLook}>
          <FileText className={icon} aria-hidden="true" />
          {t(texts.privacy)}
        </a>
      </div>
      {methods && (
        <Sheet title={t(texts.signInMethods)} onClose={() => setMethods(false)}>
          <SignInMethods me={me} />
        </Sheet>
      )}
    </section>
  );
}
