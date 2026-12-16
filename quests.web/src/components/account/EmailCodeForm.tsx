import { useState, type FormEvent } from 'react';
import { useMutation } from '@tanstack/react-query';
import { localized, useText } from '../../i18n/locale';
import { Button } from '../ui/Button';
import { FormError } from '../ui/FormError';
import { TextField } from '../ui/TextField';

const texts = {
  email: localized({ en: 'Your e-mail address', nl: 'Je e-mailadres' }),
  send: localized({ en: 'Send me a code', nl: 'Stuur me een code' }),
  sent: localized({
    en: 'We sent a code to {email}. It can take a minute; check the spam folder too.',
    nl: 'We hebben een code gestuurd naar {email}. Dat kan een minuutje duren; kijk ook bij spam.',
  }),
  code: localized({ en: 'Code from the e-mail', nl: 'Code uit de mail' }),
  other: localized({ en: 'Use another address', nl: 'Ander adres gebruiken' }),
};

type Props = {
  send: (email: string) => Promise<void>;
  confirm: (email: string, code: string) => Promise<unknown>;
  /** What the second step's button does, like "Keep my account". */
  submitLabel: string;
};

/** Two steps in one place: the address, then the six digits mailed to it. */
export function EmailCodeForm({ send, confirm, submitLabel }: Props) {
  const t = useText();
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [step, setStep] = useState<'email' | 'code'>('email');

  const sending = useMutation({ mutationFn: () => send(email.trim()), onSuccess: () => setStep('code') });
  const confirming = useMutation({ mutationFn: () => confirm(email.trim(), code.trim()) });

  function submit(event: FormEvent) {
    event.preventDefault();
    if (step === 'email') sending.mutate();
    else confirming.mutate();
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-3">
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
          <Button type="submit" variant="quiet" className="self-start border border-night-line no-underline" disabled={sending.isPending}>
            {t(texts.send)}
          </Button>
        </>
      ) : (
        <>
          <p className="text-[15px]">{t(texts.sent).replace('{email}', email.trim())}</p>
          <TextField
            label={t(texts.code)}
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9]{6}"
            maxLength={6}
            value={code}
            onChange={(event) => setCode(event.target.value)}
            required
          />
          <FormError error={confirming.error} />
          <div className="flex flex-wrap items-center gap-2">
            <Button type="submit" variant="quiet" className="border border-night-line no-underline" disabled={confirming.isPending}>
              {submitLabel}
            </Button>
            <Button variant="quiet" onClick={() => setStep('email')}>
              {t(texts.other)}
            </Button>
          </div>
        </>
      )}
    </form>
  );
}
