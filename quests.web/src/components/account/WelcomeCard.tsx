import { useState, type FormEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { sendSignInCode, signInWithCode, signInWithPasskey, startAsGuest, startPasskeySignIn } from '../../api/me';
import { meKey } from '../../hooks/useMe';
import { localized, useLocale, useText } from '../../i18n/locale';
import { getPasskey, passkeysSupported } from '../../lib/passkeys';
import { endedLine, timeLine, timeState } from '../../lib/questTime';
import { saveSessionKey } from '../../lib/session';
import { AvatarColour, Language, type CrewInvitePreview, type FriendLinkPreview, type InvitePreview, type SessionResult } from '../../types/api';
import { Avatar } from './Avatar';
import { EmailCodeForm } from './EmailCodeForm';
import { Button } from '../ui/Button';
import { FormError } from '../ui/FormError';
import { TextField } from '../ui/TextField';
import { ColourPicker } from './ColourPicker';

const texts = {
  title: localized({ en: 'Who is playing?', nl: 'Wie speelt er?' }),
  lead: localized({
    en: 'Pick a name and a colour. Others see them on the quests you send.',
    nl: 'Kies een naam en een kleur. Anderen zien die op de quests die je stuurt.',
  }),
  name: localized({ en: 'Your name', nl: 'Je naam' }),
  invited: localized({ en: '{name} sent you a quest', nl: '{name} stuurt je een quest' }),
  points: localized({ en: '+{points} points', nl: '+{points} punten' }),
  crewInvited: localized({ en: '{name} invites you to a crew', nl: '{name} nodigt je uit voor een crew' }),
  crewSize: localized({ en: '{count} people already in it', nl: 'Er zitten al {count} mensen in' }),
  crewLead: localized({
    en: 'Pick a name and a colour to join. The crew sees them on the quests you send.',
    nl: 'Kies een naam en een kleur om mee te doen. De crew ziet die bij de quests die je stuurt.',
  }),
  joinLead: localized({
    en: 'Pick a name and a colour to join. {name} sees them on the quest.',
    nl: 'Kies een naam en een kleur om mee te doen. {name} ziet die bij de quest.',
  }),
  friendInvited: localized({ en: '{name} wants to be friends', nl: '{name} wil vrienden worden' }),
  friendLead: localized({
    en: 'Pick a name and a colour to say yes. {name} sees them, and can send you quests.',
    nl: 'Kies een naam en een kleur om ja te zeggen. {name} ziet die, en kan je quests sturen.',
  }),
  publicInvited: localized({ en: 'A quest from {name} for anyone', nl: 'Een quest van {name} voor iedereen' }),
  publicLead: localized({
    en: 'Pick a name and a colour to join. Only people you play with see them.',
    nl: 'Kies een naam en een kleur om mee te doen. Alleen wie met je speelt ziet die.',
  }),
  signIn: localized({ en: 'Played before? Sign in', nl: 'Eerder gespeeld? Log in' }),
  signInTitle: localized({ en: 'Welcome back', nl: 'Welkom terug' }),
  signInLead: localized({
    en: 'Fill in the address you kept your account with. We send a code to it.',
    nl: 'Vul het adres in waarmee je je account bewaarde. We sturen er een code naartoe.',
  }),
  noCode: localized({
    en: 'No code? Then this address may not belong to an account yet.',
    nl: 'Geen code gekregen? Dan hoort dit adres misschien nog bij geen account.',
  }),
  passkey: localized({ en: 'Sign in with a passkey', nl: 'Inloggen met toegangssleutel' }),
  orEmail: localized({ en: 'Or sign in with your e-mail address.', nl: 'Of log in met je e-mailadres.' }),
  signInButton: localized({ en: 'Sign in', nl: 'Inloggen' }),
  privacy: localized({ en: 'Privacy', nl: 'Privacy' }),
  back: localized({ en: 'I am new here', nl: 'Ik ben hier nieuw' }),
  start: localized({ en: 'Start playing', nl: 'Begin met spelen' }),
};

type Props = {
  /** The quest someone opened a link to, so the card says who sent what before asking for a name. */
  invite?: InvitePreview;
  /** The crew someone opened a link to. */
  crewInvite?: CrewInvitePreview;
  /** The friend link someone opened. */
  friendInvite?: FriendLinkPreview;
};

export function WelcomeCard({ invite, crewInvite, friendInvite }: Props) {
  const t = useText();
  const { locale } = useLocale();
  const queryClient = useQueryClient();
  const [name, setName] = useState('');
  const [colour, setColour] = useState<AvatarColour>(AvatarColour.Pink);
  const [signingIn, setSigningIn] = useState(false);

  const start = useMutation({
    mutationFn: startAsGuest,
    onSuccess: (session) => signedIn(session),
  });

  function signedIn(session: SessionResult) {
    saveSessionKey(session.key);
    queryClient.setQueryData(meKey, session.me);
  }

  const passkey = useMutation({
    mutationFn: async () => {
      const options = await startPasskeySignIn();
      const credential = await getPasskey(options.optionsJson);
      if (credential) signedIn(await signInWithPasskey(options.state, credential));
    },
  });

  function submit(event: FormEvent) {
    event.preventDefault();
    start.mutate({ name, colour, language: locale === 'nl' ? Language.Nl : Language.En });
  }

  if (signingIn)
    return (
      <div className="card-line relative w-full max-w-sm bg-night p-4 text-on-night">
        <h2 className="title text-3xl">{t(texts.signInTitle)}</h2>
        {passkeysSupported() && (
          <div className="mt-4 mb-5">
            <Button className="w-full" onClick={() => passkey.mutate()} disabled={passkey.isPending}>
              {t(texts.passkey)}
            </Button>
            <FormError error={passkey.error} />
          </div>
        )}
        <p className="mt-1 mb-4">{passkeysSupported() ? t(texts.orEmail) : t(texts.signInLead)}</p>
        <EmailCodeForm
          send={sendSignInCode}
          confirm={(email, code) => signInWithCode(email, code).then(signedIn)}
          submitLabel={t(texts.signInButton)}
          noCode={t(texts.noCode)}
          appCode
        />
        <Button variant="quiet" className="mt-3 -ml-2" onClick={() => setSigningIn(false)}>
          {t(texts.back)}
        </Button>
      </div>
    );

  return (
    <form onSubmit={submit} className="card-line relative w-full max-w-sm bg-night p-4 text-on-night">
      {invite && (
        <div className="mb-4 border-b border-night-line pb-4">
          <p className="flex items-center gap-2 text-[15px] text-on-night-muted">
            <Avatar name={invite.maker.name} colour={invite.maker.colour} emoji={invite.maker.emoji} className="size-7 text-base" />
            {t(invite.isPublic ? texts.publicInvited : texts.invited).replace('{name}', invite.maker.name)}
          </p>
          <p className="title mt-2 text-2xl break-words">{invite.title}</p>
          <p className="font-semibold text-accent">{t(texts.points).replace('{points}', String(invite.points))}</p>
          {(invite.startsOn || invite.endsOn) && (
            <p className="mt-1 text-[15px] text-on-night-muted">
              {timeState(invite, new Date()) === 'ended' ? endedLine(invite.endsOn!, locale, new Date()) : timeLine(invite, locale, new Date())}
            </p>
          )}
        </div>
      )}
      {crewInvite && (
        <div className="mb-4 border-b border-night-line pb-4">
          <p className="flex items-center gap-2 text-[15px] text-on-night-muted">
            <Avatar name={crewInvite.captain.name} colour={crewInvite.captain.colour} emoji={crewInvite.captain.emoji} className="size-7 text-base" />
            {t(texts.crewInvited).replace('{name}', crewInvite.captain.name)}
          </p>
          <p className="title mt-2 text-2xl break-words">{crewInvite.name}</p>
          <p className="text-[15px] text-on-night-muted">{t(texts.crewSize).replace('{count}', String(crewInvite.memberCount))}</p>
        </div>
      )}
      {friendInvite && (
        <p className="mb-4 flex items-center gap-2 border-b border-night-line pb-4 font-semibold">
          <Avatar name={friendInvite.from.name} colour={friendInvite.from.colour} emoji={friendInvite.from.emoji} className="size-9 text-xl" />
          {t(texts.friendInvited).replace('{name}', friendInvite.from.name)}
        </p>
      )}
      <h2 className="title text-3xl">{t(texts.title)}</h2>
      <p className="mt-1">
        {invite?.isPublic
          ? t(texts.publicLead)
          : invite
            ? t(texts.joinLead).replace('{name}', invite.maker.name)
            : crewInvite
              ? t(texts.crewLead)
              : friendInvite
                ? t(texts.friendLead).replace('{name}', friendInvite.from.name)
                : t(texts.lead)}
      </p>
      <TextField
        className="mt-4"
        label={t(texts.name)}
        value={name}
        onChange={(event) => setName(event.target.value)}
        maxLength={30}
        autoComplete="nickname"
        required
      />
      <div className="mt-4">
        <ColourPicker value={colour} onChange={setColour} />
      </div>
      <div className="mt-4">
        <FormError error={start.error} />
      </div>
      <Button type="submit" className="mt-2 w-full" disabled={start.isPending}>
        {t(texts.start)}
      </Button>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-x-3">
        <Button variant="quiet" className="-ml-2" onClick={() => setSigningIn(true)}>
          {t(texts.signIn)}
        </Button>
        <a href="/privacy" className="inline-flex min-h-11 items-center px-2 text-[15px] text-on-night-muted hover:text-on-night">
          {t(texts.privacy)}
        </a>
      </div>
    </form>
  );
}
