import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { KeyRound, Smartphone, X } from 'lucide-react';
import { addPasskey, disableAuthenticator, getPasskeys, removePasskey, startAddingPasskey, startAuthenticator } from '../../api/me';
import { meKey } from '../../hooks/useMe';
import { localized, useText } from '../../i18n/locale';
import { createPasskey, deviceName, passkeysSupported } from '../../lib/passkeys';
import type { AuthenticatorSetup as Setup, Me } from '../../types/api';
import { Button } from '../ui/Button';
import { FormError } from '../ui/FormError';
import { AuthenticatorSetup } from './AuthenticatorSetup';

const texts = {
  title: localized({ en: 'Signing in', nl: 'Inloggen' }),
  lead: localized({
    en: 'A mailed code always works. These are quicker on a new device.',
    nl: 'Een code per mail werkt altijd. Hiermee gaat het sneller op een nieuw apparaat.',
  }),
  passkeys: localized({ en: 'Passkey', nl: 'Toegangssleutel' }),
  passkeysLead: localized({
    en: 'Sign in with your fingerprint, face or PIN.',
    nl: 'Log in met je vingerafdruk, gezicht of pincode.',
  }),
  addPasskey: localized({ en: 'Add a passkey', nl: 'Toegangssleutel toevoegen' }),
  remove: localized({ en: 'Remove {name}', nl: '{name} weghalen' }),
  thisDevice: localized({ en: 'This device', nl: 'Dit apparaat' }),
  app: localized({ en: 'Authenticator app', nl: 'Authenticator-app' }),
  appOn: localized({ en: 'On: its codes sign you in.', nl: 'Aan: de codes uit de app loggen je in.' }),
  appOff: localized({ en: 'Use a code from an app instead of waiting for a mail.', nl: 'Gebruik een code uit een app, zonder op een mail te wachten.' }),
  setUp: localized({ en: 'Set up', nl: 'Instellen' }),
  turnOff: localized({ en: 'Turn off', nl: 'Uitzetten' }),
};

/** Passkeys and the authenticator app, next to the mailed code; only for an account with an address. */
export function SignInMethods({ me }: { me: Me }) {
  const t = useText();
  const queryClient = useQueryClient();
  const [setup, setSetup] = useState<Setup | null>(null);
  const canPasskey = passkeysSupported();

  const passkeys = useQuery({ queryKey: ['passkeys'], queryFn: getPasskeys, enabled: canPasskey });
  const refresh = () => queryClient.invalidateQueries({ queryKey: ['passkeys'] });
  const add = useMutation({
    mutationFn: async () => {
      const options = await startAddingPasskey();
      const credential = await createPasskey(options.optionsJson);
      if (credential) await addPasskey(options.state, credential, deviceName(navigator.userAgent) ?? t(texts.thisDevice));
    },
    onSettled: refresh,
  });
  const remove = useMutation({ mutationFn: removePasskey, onSettled: refresh });

  const start = useMutation({ mutationFn: startAuthenticator, onSuccess: setSetup });
  const off = useMutation({ mutationFn: disableAuthenticator, onSuccess: (updated) => queryClient.setQueryData(meKey, updated) });

  return (
    <div className="mt-6">
      <h3 className="title text-xl">{t(texts.title)}</h3>
      <p className="mt-1 text-[15px] text-on-night-muted">{t(texts.lead)}</p>

      {canPasskey && (
        <div className="mt-4 flex gap-3">
          <KeyRound className="mt-0.5 size-5 shrink-0 text-on-night-muted" aria-hidden="true" />
          <div className="min-w-0 flex-1">
            <p className="font-semibold">{t(texts.passkeys)}</p>
            <p className="text-[15px] text-on-night-muted">{t(texts.passkeysLead)}</p>
            <ul>
              {passkeys.data?.map((passkey) => (
                <li key={passkey.id} className="flex min-h-11 items-center justify-between gap-2">
                  <span className="break-words">{passkey.name}</span>
                  <button
                    type="button"
                    className="grid size-11 shrink-0 cursor-pointer place-items-center text-on-night-muted hover:text-on-night"
                    aria-label={t(texts.remove).replace('{name}', passkey.name)}
                    onClick={() => remove.mutate(passkey.id)}
                    disabled={remove.isPending}
                  >
                    <X className="size-5" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
            <FormError error={add.error ?? remove.error} />
            <Button variant="quiet" className="mt-1 border border-night-line" onClick={() => add.mutate()} disabled={add.isPending}>
              {t(texts.addPasskey)}
            </Button>
          </div>
        </div>
      )}

      <div className="mt-4 flex gap-3">
        <Smartphone className="mt-0.5 size-5 shrink-0 text-on-night-muted" aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <p className="font-semibold">{t(texts.app)}</p>
          <p className="text-[15px] text-on-night-muted">{t(me.hasAuthenticator ? texts.appOn : texts.appOff)}</p>
          {setup ? (
            <AuthenticatorSetup
              setup={setup}
              onDone={(updated) => {
                setSetup(null);
                queryClient.setQueryData(meKey, updated);
              }}
              onCancel={() => setSetup(null)}
            />
          ) : (
            <>
              <FormError error={start.error ?? off.error} />
              {me.hasAuthenticator ? (
                <Button variant="quiet" className="mt-1 border border-night-line" onClick={() => off.mutate()} disabled={off.isPending}>
                  {t(texts.turnOff)}
                </Button>
              ) : (
                <Button variant="quiet" className="mt-1 border border-night-line" onClick={() => start.mutate()} disabled={start.isPending}>
                  {t(texts.setUp)}
                </Button>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
