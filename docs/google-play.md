# Questpin on Google Play

How the Android app goes into the Play Store and what to fill in there. The app is the same React code as the website,
in a Capacitor shell (`quests.web/android`), and gets every merge to `main` as a live update from questpin.nl. Store
texts are English first, Dutch second, like everything people read.

## How the app works

- **Capacitor 9** (`quests.web/capacitor.config.ts`, app id `nl.questpin.app`, which can never change once published).
  `npm run app:build` (Node 24) builds the web layer with `.env.app` (the live API) and copies it into `android/`.
- **Live updates.** Every `npm run build` (so every deploy of the website) also builds the app's web layer and puts it
  in `dist/app-update` with `latest.json` (`scripts/build-live-update.js`). The app looks there at start and when it
  comes back (`native/liveUpdate.ts`, `hooks/useLiveUpdates.ts`, rules in `lib/liveUpdate.ts`), with Capawesome's
  open-source live update plugin: one found within two seconds of the start comes in behind the start screen
  (`UpdateScreen`), one found later starts next time. It only takes a web layer built for its own `versionName` and
  later than its own, and goes back to the store build's own when one does not report ready in time. So `versionName`
  in `android/app/build.gradle` changes with every change to the native parts (a plugin, Capacitor, permissions, icons),
  and `native/nativeVersion.test.ts` fails until it does. Only such a change needs a new store upload.
- **What differs from the website** (`src/native/`): Android's back button closes the open sheet or puts the app away;
  links to other sites open in the phone's browser; sharing a quest or crew opens Android's share sheet with a
  `www.questpin.nl` link (the app's own pages live on `https://localhost`). Passkeys are hidden in the app for now (see
  "After the first upload"); the mailed code and the authenticator app work.
- **Notifications** (`native/push.ts`): after signing in the app asks once for permission and registers with Firebase
  Cloud Messaging; the token goes to `PUT /me/push-token` and lives on that session, so signing out stops them. The
  API sends one when a quest is made for you and when someone does your quest (`QuestPush`, `FirebasePushClient`), on
  the channel `quests` with the phone's own sound. The status bar shows the white pin (`ic_stat_questpin`); tapping a
  notification opens that quest, and opening the app clears the ones already there. Turning them off is Android's own
  switch for the app.
- **One sound** of our own plays at "Quest complete" (`lib/sound.ts`, Web Audio), on the website too; a switch under the
  profile turns it off on that device.
- **The API** allows the app's origin `https://localhost` (`CORS__1` in `render.yaml`).
- **Location** is asked by the web view when the map wants it (`ACCESS_FINE_LOCATION` in the manifest) and stays on the
  phone, as on the website. The last place found is kept on the phone too, to about 100 m (`lib/lastPlace.ts`), so the
  map opens there at once next time; signing out forgets it. A quest that is ticked off at the spot is checked on the phone too (`lib/atSpot.ts`), so the
  phone's own location never reaches us. The one place we do keep is a home someone chooses to share (see Data safety).

## Accounts

The **Mikapp** organisation account in Play Console (D-U-N-S 473411715), the same as Ooitlijst. An organisation account
skips the closed test with 12 testers for 14 days that new personal accounts need.

## Firebase (once, before the first build)

Notifications go through Firebase Cloud Messaging (free). A build refuses to start without its file.

1. In the [Firebase console](https://console.firebase.google.com), add a project "Questpin" (Google Analytics off).
2. Add an Android app with package name `nl.questpin.app`, download `google-services.json` and put it in
   `quests.web/android/app/`. Commit it: it only names the project, and Firebase allows only this app to use it.
3. Project settings, Service accounts, "Generate new private key". Paste the whole JSON as `Firebase__ServiceAccount`
   on `quests-api` in the Render dashboard, and keep the file in the password manager; it is a secret, never in git.
   Without it the API writes notifications to its log instead.

## The first release

1. **Live first.** Merge the pull request that adds the app and let Render deploy it. In the Render dashboard, check
   that `quests-api` has `CORS__1` = `https://localhost` (a Blueprint sync adds it; otherwise add it by hand), and that
   `https://www.questpin.nl/app-update/latest.json` opens.
2. **Build.** In `quests.web`, on Node 24: `npm ci`, then `npm run app:build`. Open `quests.web/android` in Android
   Studio.
3. **Upload key.** Build, Generate Signed App Bundle or APK, Android App Bundle, Create new. Keep the `.jks` file and
   both passwords in the password manager, with a backup; `.gitignore` keeps them out of git. Leave Play App Signing on:
   Google keeps the key the app is signed with, so a lost upload key can be replaced. The bundle is
   `android/app/release/app-release.aab`.
4. **Create the app** in Play Console: name "Questpin", default language English (United Kingdom), app, free.
5. **Internal test.** Upload the bundle to the "Internal testing" track, add your own Google account as tester and
   install the app from the Play Store link. Check at least: starting with a name, the map opening where you are (allow
   location), making a quest, sharing its link to WhatsApp (it must start with `https://www.questpin.nl/q/`), ticking a
   quest off, the back button with a sheet open and without, the privacy link, closing the app completely and opening
   it again (you stay signed in), and signing in on the phone with a mailed code. For notifications, with a second
   account on the website in the same crew: allow them on the phone, make a quest for the phone's account (a
   notification with the white pin in the status bar), tap it (the quest opens and the notification is gone), then let
   the phone complete a quest of the website's account and see the sound play.
6. **App content** forms and **store listing**: see below. Upload the images from the project files
   (`quest-map/google-play/`).
7. **Production.** Countries: all (Questpin is free and works anywhere). Promote the tested release to production and
   send it for review. The first review of a new app can take several days.

## After the first upload

Copy every SHA-256 fingerprint under Test and release, App integrity, App signing (the app signing key and the upload
key). A small follow-up change then adds:

- **Passkeys in the app**, through `@capawesome/capacitor-passkeys` (Android's Credential Manager), as Ooitlijst does:
  `public/.well-known/assetlinks.json` with `delegate_permission/common.get_login_creds`, and the app's origin
  `android:apk-key-hash:…` allowed by the API.
- **App Links**, so a quest, crew or friend link (`/q/…`, `/c/…`, `/f/…`) opens the app when it is installed.

Both change native parts, so they come with `versionName` 1.1 and a new store upload.

## App content

| Form | Answer |
|---|---|
| Privacy policy | `https://www.questpin.nl/privacy` |
| App access | All functionality is available without special access: anyone starts with only a name. |
| Ads | Yes, contains ads: after three completed quests the map shows once a card about Mikapp, the maker (a house ad in Google's words). No ad networks or SDKs. |
| Content rating | Category: "All other app types". No violence, bad language, drugs or gambling. Sexuality: the map marks where adult shops are (OpenStreetMap's `shop=erotic`), with a small boot icon and the shop's own name only, never images or other words; answer this honestly in the IARC questionnaire, even if it gives a higher age rating. Users can interact or exchange content: yes (quests within a crew they joined by link). Shares the user's current location with others: no (a quest has the place its maker chose; the phone's own location never leaves it). No purchases. |
| Target audience | 18 and older. Not meant for children. |
| News app | No |
| Government app | No |
| Financial features | None |
| Health | None |
| Data safety | See below |

People only see quests from crews they joined through a link someone sent them. A captain can take people out of a
crew, and they cannot come back through its links; anyone can leave one. Friends say yes to each other first (a link
that works once, or a request they accept), and anyone can remove or block a friend without them being told. If review asks for a way to report content, that becomes its own change.

### Data safety

Every answer must match the privacy page (`src/pages/PrivacyPage.tsx`); change both together.

- **Collected, not shared** with third parties. Render (hosting) and Resend (e-mail) work for Questpin and do not count
  as sharing; neither do OpenFreeMap's map pieces, which the phone asks for without anything about the person.
- **Not collected:** the phone's own location (GPS). The map uses it on the phone only.
- **Collected, optional:** a home someone puts on the map and shares with friends or a crew. It is a place they pick by
  hand, not the phone's location, but it is where they live, so it counts as both precise location and address. A home
  only they see stays on the phone and is not collected.
- **Encrypted in transit**: yes. **Deletion can be requested**: yes, in the app under the profile, and with the web link
  `https://www.questpin.nl/privacy` ("Your choice").
- **No** advertising, analytics or crash reporting, so no "App info and performance".
- **Firebase Cloud Messaging** delivers notifications for Questpin, so it is a service provider, not sharing.

| Data type | Required | Purpose |
|---|---|---|
| Personal info: name | Yes | App functionality (shown to the crews someone is in, and to their friends) |
| Personal info: email address | No (only to keep the account) | Account management, app functionality (quest mails, which can be switched off) |
| App activity: other user-generated content | Yes | App functionality (quests with their place on the map, crews, friends, who completed what, points) |
| Personal info: address | No (only a home someone shares) | App functionality (friends and crews they pick see their home) |
| Location: precise location | No (only a home someone shares) | App functionality (the same home, exactly or as a circle) |
| Device or other IDs | No (only when notifications are allowed) | App functionality (the push token for notifications) |

A passkey or an authenticator app adds no data type: Questpin keeps a passkey's public key and a device name, and an
encrypted secret for the app; a fingerprint or face never leaves the phone.

## Store listing

### English (United Kingdom), the default

**App name** (30 characters at most)

> Questpin: real-life quests

**Short description** (80 characters at most)

> Drop a quest on the map for someone you love, and see it done.

**Full description**

> Bring her flowers. Get the good coffee. Pick up the cake. Questpin turns little favours into quests on a real map.
>
> How it works
> • Drop a pin where it happens and say what to do.
> • Choose who sees it: your whole crew, or only the people you pick.
> • Done once, or by everyone: "Get the groceries" is done when one person does it, "Ride the roller coaster" by
>   each of you, for points of your own.
>
> Crews
> Make a crew for your family, your friends or your weekend away, and share its link. Everyone who opens it joins. Each
> crew has its own leaderboard, so you see who does the most.
>
> Start in seconds
> All you need is a name. Add your e-mail address later to keep your account and sign in on another phone, with a code
> by e-mail or from an authenticator app.
>
> Never miss a quest
> Get a notification when someone makes a quest for you, and when someone does yours. Tap it and the quest opens on the
> map.
>
> Free
> Questpin is free and does not track you. Your location stays on your phone: it only opens the map where you are.
> Questpin also works in your browser at questpin.nl.
>
> Made by Mikapp in the Netherlands.

### Dutch (nl-NL)

**App name**

> Questpin: echte quests

**Short description**

> Zet een quest op de kaart voor iemand van wie je houdt, en zie hem voltooid.

**Full description**

> Neem bloemen mee. Haal de lekkere koffie. Haal de taart op. Questpin maakt van kleine gunsten quests op een echte
> kaart.
>
> Zo werkt het
> • Zet een pin waar het gebeurt en zeg wat er moet gebeuren.
> • Kies wie hem ziet: je hele crew, of alleen wie jij kiest.
> • Eén keer of door iedereen: "Haal boodschappen" is klaar als één iemand het doet, "Een rondje in de achtbaan"
>   doet ieder van jullie, voor eigen punten.
>
> Crews
> Maak een crew voor je gezin, je vrienden of je weekendje weg, en deel de link. Iedereen die hem opent, doet mee. Elke
> crew heeft een eigen ranglijst, dus je ziet wie het meest doet.
>
> Zo begonnen
> Je hebt alleen een naam nodig. Voeg later je e-mailadres toe om je account te bewaren en op een andere telefoon in te
> loggen, met een code per e-mail of uit een authenticator-app.
>
> Mis geen quest
> Je krijgt een melding als iemand een quest voor je maakt, en als iemand de jouwe doet. Tik erop en de quest opent op
> de kaart.
>
> Gratis
> Questpin is gratis en volgt je niet. Je locatie blijft op je telefoon: die opent alleen de kaart waar je bent.
> Questpin werkt ook in je browser op questpin.nl.
>
> Gemaakt door Mikapp in Nederland.

### Images (project files, `quest-map/google-play/`)

| Play asks for | File |
|---|---|
| App icon, 512 × 512 PNG | `app-icon-512.png` (the same pin as the launcher icon) |
| Feature graphic, 1024 × 500 | `en-feature-graphic.png`, `nl-feature-graphic.png` |
| Phone screenshots, 1080 × 1920 | `en-screenshot-1.png` to `-4`, `nl-screenshot-1.png` to `-4` |

The screenshots are the real app with made-up people (Jess, Sam, Noor and Daan) in Amsterdam. Make new ones when the
screens they show change.

## Later store releases

1. Raise `versionCode` (always) and `versionName` (when native parts changed) in `quests.web/android/app/build.gradle`,
   and update `native/nativeVersion.test.ts`.
2. `npm run app:build`, then Generate Signed App Bundle in Android Studio with the same upload key.
3. Upload to internal testing, check it on your phone, promote to production.
