import { useRef, useState, type FormEvent } from 'react';
import { useMutation } from '@tanstack/react-query';
import { localized, useText } from '../../i18n/locale';
import { Button } from '../ui/Button';
import { FormError } from '../ui/FormError';
import { TextField } from '../ui/TextField';

const texts = {
  email: localized({ en: 'Your e-mail address', nl: 'Je e-mailadres' }),
  send: localized({ en: 'Send me a code', nl: 'Stuur me een code' }),
  useApp: localized({ en: 'Use my authenticator app', nl: 'Gebruik mijn authenticator-app' }),
  sent: localized({
    en: 'Check {email} for a code. It can take a minute; look in the spam folder too.',
    nl: 'Kijk in de mail van {email} voor een code. Dat kan een minuutje duren; kijk ook bij spam.',
  }),
  appLead: localized({
    en: 'Open your authenticator app and type the code it shows for Questpin.',
    nl: 'Open je authenticator-app en typ de code die hij bij Questpin laat zien.',
  }),
  code: localized({ en: 'Code from the e-mail', nl: 'Code uit de mail' }),
  appCode: localized({ en: 'Code from your authenticator app', nl: 'Code uit je authenticator-app' }),
  mailInstead: localized({ en: 'Mail me a code instead', nl: 'Mail me toch een code' }),
  other: localized({ en: 'Use another address', nl: 'Ander adres gebruiken' }),
};

type Props = {
  send: (email: string) => Promise<void>;
  confirm: (email: string, code: string) => Promise<unknown>;
  /** What the second step's button does, like "Keep my account". */
  submitLabel: string;
  /**
   * Why a code may not come. The API answers the same for every address, so the form cannot tell whether one went
   * out; this line says what to do when none does.
   */
  noCode: string;
  /** Signing in also takes a code from an authenticator app, which needs no mail. */
  appCode?: boolean;
};

/** Two steps in one place: the address, then the six digits mailed to it (or shown by the app). */
export function EmailCodeForm({ send, confirm, submitLabel, noCode, appCode = false }: Props) {
  const t = useText();
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [step, setStep] = useState<'email' | 'code' | 'app'>('email');
  const form = useRef<HTMLFormElement>(null);

  const sending = useMutation({ mutationFn: () => send(email.trim()), onSuccess: () => setStep('code') });
  const confirming = useMutation({ mutationFn: () => confirm(email.trim(), code.trim()) });

  function submit(event: FormEvent) {
    event.preventDefault();
    if (step === 'email') sending.mutate();
    else confirming.mutate();
  }

  function useApp() {
    // The address field's own check, since this button skips the form's submit.
    if (!form.current?.reportValidity()) return;
    confirming.reset();
    setStep('app');
  }

  return (
    <form ref={form} onSubmit={submit} className="flex flex-col gap-3">
      {step === 'email' ? (
        <>
          <TextField
            label={t(texts.email)}
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />
          <FormError error={sending.error} />
          <div className="flex flex-wrap items-center gap-2">
            <Button type="submit" variant="quiet" className="border border-night-line" disabled={sending.isPending}>
              {t(texts.send)}
            </Button>
            {appCode && (
              <Button variant="quiet" onClick={useApp}>
                {t(texts.useApp)}
              </Button>
            )}
          </div>
        </>
      ) : (
        <>
          <p className="text-[15px]">{step === 'app' ? t(texts.appLead) : `${t(texts.sent).replace('{email}', email.trim())} ${noCode}`}</p>
          <TextField
            label={t(step === 'app' ? texts.appCode : texts.code)}
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9]{6}"
            maxLength={6}
            value={code}
            onChange={(event) => setCode(event.target.value)}
            required
          />
          <FormError error={confirming.error ?? sending.error} />
          <div className="flex flex-wrap items-center gap-2">
            <Button type="submit" variant="quiet" className="border border-night-line" disabled={confirming.isPending}>
              {submitLabel}
            </Button>
            {step === 'app' ? (
              <Button variant="quiet" onClick={() => sending.mutate()} disabled={sending.isPending}>
                {t(texts.mailInstead)}
              </Button>
            ) : (
              <Button variant="quiet" onClick={() => setStep('email')}>
                {t(texts.other)}
              </Button>
            )}
          </div>
        </>
      )}
    </form>
  );
}
