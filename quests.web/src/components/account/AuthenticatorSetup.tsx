import { useEffect, useState, type FormEvent } from 'react';
import { useMutation } from '@tanstack/react-query';
import { confirmAuthenticator } from '../../api/me';
import { localized, useText } from '../../i18n/locale';
import type { AuthenticatorSetup as Setup, Me } from '../../types/api';
import { Button } from '../ui/Button';
import { FormError } from '../ui/FormError';
import { TextField } from '../ui/TextField';

const texts = {
  scan: localized({
    en: 'Scan this code with an authenticator app, like Google Authenticator or the passwords app on an iPhone.',
    nl: 'Scan deze code met een authenticator-app, zoals Google Authenticator of de wachtwoordenapp op een iPhone.',
  }),
  qr: localized({ en: 'QR code for your authenticator app', nl: 'QR-code voor je authenticator-app' }),
  openApp: localized({ en: 'On this phone? Open it in the app', nl: 'Op deze telefoon? Open hem in de app' }),
  secret: localized({ en: 'Or type this key into the app:', nl: 'Of typ deze sleutel over in de app:' }),
  code: localized({ en: 'The code the app shows now', nl: 'De code die de app nu laat zien' }),
  turnOn: localized({ en: 'Turn on', nl: 'Aanzetten' }),
  cancel: localized({ en: 'Cancel', nl: 'Annuleren' }),
};

type Props = {
  setup: Setup;
  onDone: (me: Me) => void;
  onCancel: () => void;
};

/** The QR code (or link, or key) for the app, then one code from it to prove it works. */
export function AuthenticatorSetup({ setup, onDone, onCancel }: Props) {
  const t = useText();
  const [qr, setQr] = useState<string | null>(null);
  const [code, setCode] = useState('');
  const confirm = useMutation({ mutationFn: () => confirmAuthenticator(code.trim()), onSuccess: onDone });

  useEffect(() => {
    let current = true;
    // Loaded here only, since few people ever set up an app.
    import('qrcode')
      .then((qrcode) => qrcode.toDataURL(setup.setupUri, { margin: 1, width: 192 }))
      .then((url) => current && setQr(url));
    return () => {
      current = false;
    };
  }, [setup.setupUri]);

  function submit(event: FormEvent) {
    event.preventDefault();
    confirm.mutate();
  }

  return (
    <form onSubmit={submit} className="mt-2 flex flex-col gap-3">
      <p className="text-[15px]">{t(texts.scan)}</p>
      {qr && <img src={qr} alt={t(texts.qr)} width={192} height={192} className="bg-white" />}
      <a href={setup.setupUri} className="inline-flex min-h-11 items-center self-start text-accent">
        {t(texts.openApp)}
      </a>
      <p className="text-[15px] text-on-night-muted">
        {t(texts.secret)} <span className="font-mono break-all text-on-night">{setup.secret}</span>
      </p>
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
      <FormError error={confirm.error} />
      <div className="flex flex-wrap items-center gap-2">
        <Button type="submit" variant="quiet" className="border border-night-line" disabled={confirm.isPending}>
          {t(texts.turnOn)}
        </Button>
        <Button variant="quiet" onClick={onCancel}>
          {t(texts.cancel)}
        </Button>
      </div>
    </form>
  );
}
