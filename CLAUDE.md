# Questpin: repository guide

## What this is

A web app to send someone on a real-life side quest: drop a pin on a map, say what to do ("Bring her flowers"),
choose who sees it, and the one who does it ticks it off and earns points. It looks like a game's city map, with
dark mission cards and one pink accent, but it is our own design: never use a game's name, logo, characters, fonts,
images or sounds (also required for App Store review later). The app is Questpin, at www.questpin.nl (the name lives in `src/lib/app.ts`).

It is a project of Mikapp (Mika Schmitz) for fun, free for everyone. English first, Dutch second; made for the
Netherlands but it works anywhere. The plan for v1: https://claude.ai/artifact/L8LsXdFNDCU6H58hNGeppd

- `Quests.Server/`: ASP.NET Core 10 minimal API, EF Core 10, PostgreSQL. The structure follows Ooitlijst.
- `Quests.Server.Tests/`: xUnit v3 (Microsoft.Testing.Platform, selected in `global.json`).
- `quests.web/`: React 19, TypeScript, Vite, Tailwind 4, MapLibre GL.

## Language

| Context | Language |
|---|---|
| Code, comments, commit messages, README, CLAUDE.md | English |
| Everything a person reads (UI, API error messages, e-mails) | English and Dutch |
| Pull request titles and descriptions | Dutch, about what changes for the person using the app |

- Comments explain **why** (a constraint, a workaround, a choice), never what the code does.
- No em dash (—) in text people read. The en dash in ranges is fine.
- Dutch addresses the reader with `je`. Write short, plain sentences: say what someone gets and what to do next.
- Web: every text is `Localized<T>` through `localized({ en, nl })` (`src/i18n/locale.ts`); TypeScript refuses a
  missing language. The language follows the device until someone picks one.
- API: every message is a `Text(En, Nl)` (`Helpers/Localization`), read in the language of the request's
  `Accept-Language`. The server runs without ICU (`InvariantGlobalization`), so never use `CultureInfo` for this.

## Design

- Colours only as tokens in `src/index.css` (the default Tailwind palette is off); a token used for text gets a pair
  in `theme.contrast.test.ts`. The map's colours live in `src/map/palette.ts`, because MapLibre paints them itself;
  `mapStyle.test.ts` refuses any colour that is not in the palette.
  Each map theme (`mapThemes`: the city map, "Old map", our own parchment look, and "North", our own snowy northern look with
  dark icon tiles) is a palette with the same keys, the colours of the icon tiles included;
  the choice stays on the device (`lib/mapTheme.ts`) and switches under the profile.
- One accent, pink: the main action, what is new, the maker's letter. On the map pink marks the quests left for you:
  your own are a light drop with a dark icon (`QuestPin`'s `mine`, Mika, 17 December 2026). Cards are night blue with straight corners and
  a pink line on top. One font, Saira (self-hosted, with a width axis): narrow and heavy for titles (`title`), normal
  for reading.
- The North theme also dresses the buttons and cards (`followMapTheme` puts `data-theme` on the page): cold stone,
  bone-white text and frost lines in thin double frames with a small diamond where a frame ends, and lighter, wider
  titles; no pink. Components use `main-action`, `card-line`, `sheet-line` and `map-tile` (`index.css`) for the parts
  that change shape; the other themes keep pink.
- The map style is ours (`src/map/mapStyle.ts`) over OpenFreeMap's vector tiles (OpenStreetMap data, free, no key).
  Keep the attribution visible. It shows only what helps find a quest: no bus stops, banks, offices or road numbers.
  Up close it marks the places people meet at (`map/poi.ts`, by OpenStreetMap's tag) with our own icons
  (`map/poiIcons.ts`, SVG paths drawn as square tiles on a canvas in the theme's colours, added before tiles are
  laid out), adult shops included: Questpin is for adults. Landmarks show first, everyday stops a zoom step later and
  shops last (`poiTiers`), and an icon only shows with its name. Tapping one starts a new quest there
  (`map/tappedPlace.ts`); while placing, a tap anywhere moves the pin.
- At most one moment of motion ("Quest complete"), and none for `prefers-reduced-motion`. That moment has the one
  sound too (`lib/sound.ts`: three notes of our own in Web Audio), which a switch under the profile turns off per
  device; a new sound needs a reason as good as that one.
- Works at 360px wide and on a desktop; tap targets of 44px or more, visible focus.

## Code style

- Readable over clever. No speculative abstractions, feature flags, commented-out code or compatibility shims.
- Validate at the edges (HTTP input, outside services); trust internal code.
- Ask Mika before adding a dependency or doing a large refactor.

## Tests

Every feature starts with a test: write it, watch it fail, then build. Backend rules and edge cases (who may see,
complete or change a quest, points) get unit tests; logic in `src/lib` and `src/map` gets Vitest tests, and
non-trivial components Testing Library tests. When behaviour changes, update the test that asserts it in the same
change.

## Backend conventions

These follow Ooitlijst; read its `CLAUDE.md` for the reasoning.

- Endpoints in `Endpoints/*Endpoints.cs`, one static class per resource under `/api/v1`, handlers that call a
  service, `.Validate<TRequest>()` on every body.
- Responses use the `ApiResponse<T>` envelope (`{ data, isSuccess, errors[] }`) via `ApiResults.Ok`; commands without
  data return 204. Errors are thrown, never swallowed: `EntityNotFoundException` 404 (also for what someone may not
  see, so it does not leak), `ForbiddenException` 403, `RuleException` 400 (never `InvalidOperationException`, which EF Core also throws with
  internals in its message; it answers 500 with a general message).
- Services use `ApplicationDbContext` directly, one `SaveChangesAsync` per operation. Read queries use
  `AsNoTracking()` and project inside the query.
- Migrations run on startup against production. A migration must keep every existing row working: defaults or
  backfills for new non-null columns, never drop or rename what the running app uses. CI runs
  `dotnet ef migrations has-pending-model-changes`.
- **Accounts** start as a guest with only a name (`POST /auth/guest`, rate limited per IP), so whoever opens a shared
  quest can join without a form. A device keeps a random session key and sends it as `Authorization: Bearer`;
  `SessionAuthentication` looks up its SHA-256 hash in `Sessions`, so ending a session ends it at once. A session
  lasts a year from its last use. `ICurrentUser` gives the signed-in user.
- **E-mail codes** (`EmailCodeService`): a guest keeps the account by adding an address with a six-digit code
  (`/me/email`, `/me/email/confirm`), and signs in with it on another device (`/auth/email`, `/auth/email/sign-in`).
  Asking for a code always answers 204, whether the address is free, has an account, is unknown or reached its limit
  (`EmailCodeRules`: past it nothing more goes out), so nobody learns who plays. An address that already has an account
  gets no code from `/me/email` but a note (`AccountMail`, in its owner's language) that says nothing changed and how
  to sign in with it; that note counts towards the address's limit. Codes and notes wait in `MailQueue` and
  `MailSender` sends them after the request through Resend (`ResendEmailClient`), or to the log without
  `Email:ApiKey`, so the answer and its time are the same for every address; a mail that fails is logged, never
  reported to whoever asked. Only a hash of a code is kept. Changing the address is the same flow: the code goes to
  the new one and `AccountMail` tells the old one.
- **Signing in again** has three ways, all next to each other and never a second step, so a mailed code always works:
  the mailed code, a code from an authenticator app (TOTP with Otp.NET, `AuthenticatorService`; the secret encrypted
  with `Authenticator:Key`, wrong app codes capped per account per day on `User`), which `/auth/email/sign-in` takes in
  place of the mailed one, and a passkey (`PasskeyService`, .NET's `PasskeyHandler<User>` without the rest of Identity:
  `PasskeyStore` only reads; the ceremony state goes to the browser sealed with DataProtection for five minutes, and
  the relying party is the website's host). Both need an address first. Every wrong sign-in code gets the same answer,
  so nobody learns who plays or who set up an app. Adding an app or a passkey mails the address.
- **Quest mails**: someone added to a quest gets a short mail (`QuestMail`, in their own language) when they have an
  address and `User.EmailOnNewQuest` is on (the default; a switch under the profile). It waits in `MailQueue` and
  `MailSender` sends it after the request, so a failed mail never undoes the quest; codes go the same way.
- `DELETE /me` removes the account and what it made (`MeService.DeleteAsync`, row by row so tests see the same);
  points others earned stay theirs. The privacy page (`/privacy`) says only what the app really does: a change in
  what is kept or where it goes changes that page in the same PR.
- `PATCH /me` changes only the fields that are sent, so an older app never clears a newer field.
- **Quests** belong to their maker; only the maker changes or removes one (`PUT`/`DELETE /quests/{id}`), and anyone
  else gets 404. The pin is the place; the address is a line to help find it. Points come from `QuestRules.Points`.
- **Crews**: a crew is a named group (`Crew`, `CrewMembership`); someone can be in up to `CrewRules.MaxCrewsPerPerson`,
  each with at most `CrewRules.MaxMembers`. Its captain renames it and takes people out; anyone leaves, which takes
  their quests in that crew and their invitations there along (`CrewMembers.LeaveAsync`, also used when an account
  goes), passes the captaincy to the longest member and ends a crew nobody is left in. Every crew has a secret link
  (`/c/{code}`, `GET /crew-invites/{code}` without login, `POST …/join`) that every member may share. Someone the
  captain took out is remembered (`CrewRemoval`, gone with their account or the crew), and the crew's link and the
  links of its quests, posters included, answer them as if they no longer work (`CrewMembers.WasTakenOutAsync`); they
  are never told. Whoever left on their own may come back.
- **Friends** (`FriendService`): a friendship is two `Friendship` rows, one per side, and both said yes: through a
  friend link (`/f/{code}`, `FriendLink`, works once and for `FriendRules.LinkLifetime`; `GET /friend-links/{code}`
  without login) or a request to someone from a shared crew (`FriendRequest`, `POST /friends/requests`), which they
  accept or decline. A "no", removing a friend and blocking (`UserBlock`) are never told: the asker sees "asked"
  forever, asks after a "no" stay silent for `FriendRules.AskAgainAfter`, and a blocked person's asks go nowhere and
  their links answer as if expired. Limits are in `FriendRules`. A quest for a friend goes to the smallest crew the two share, or
  a new crew for two (`POST /friends/{id}/crew`); friends are not a way to see each other's quests. The Friends tab
  sits beside Crews in one sheet ("Mensen").
- **Home**: someone's own home is kept on the device (`lib/home.ts`, per account, with the address line for
  themselves). While only they see it, it never goes to the API; it shows as a house tile with a lock
  (`components/home/`), set under the profile ("Mijn huis") like a quest's place. Shared, it goes to the API (`Home`,
  `HomeService`, `/home`), only while someone sees it: per friend roughly or exactly, per crew only roughly, since
  later joiners see it too (`HomeShare`). Roughly is a circle of `HomeRules.RoughRadiusMetres` round a random point
  picked once per place on the server (`HomeRules.RoughPoint`), so the app never holds the real place of a home seen
  roughly. With no shares left the server forgets it: unfriending, leaving a crew and deleting the account take their
  shares along (`HomeShares`), and a home seen by nobody goes. After `HomeRules.AskAgainAfter` the sheet asks whether
  it is still right. A device without the home takes it from the API when it is shared. On the map exact homes within
  `sameHomeMetres` share one tile with every name (`lib/homes.ts`: living together is two homes, never one household),
  and rough ones are a faint circle with "X woont hier ergens" in the middle; the two never merge. A tile's card has
  "Nieuwe quest hier": at your own home the form warns that it shows where you live; at a friend's home the quest is
  tied to them (`Quest.AtHomeOfId`), never for a whole crew or a poster, only for people who see that home exactly or
  live there, its pin follows the home and it goes once anyone on it no longer sees it that way (`HomeQuests`, also
  for its link). The privacy page and Data safety say the same.
- **Sharing**: every quest belongs to one crew (`Quest.CrewId`, fixed once made; left out, the first crew the maker
  joined, or a new one named after them). It is for the whole crew (`ForWholeCrew`, also who joins later) or for
  invitees from that crew. A quest's secret link (`/q/{code}`, `ShareCodes`, only the maker gets the code) shows what
  it is without login (`GET /invites/{code}`); joining (`POST /invites/{code}/join`) puts someone in its crew and, for
  a quest for some people, among them.
- **Completing**: the first invitee to tick a quest off earns its points (`POST /quests/{id}/complete`); it is then
  done for everyone who sees it. `Quest.CompletedById` is a concurrency token, so two at once cannot both earn it. The
  maker cannot complete their own quest, and can open it again (`/reopen`), which takes back exactly what was earned
  (`AwardedPoints`). A quest can instead be for everyone on their own (`Quest.EveryoneCompletes`, fixed once made, off
  for every quest from before): each who sees it completes it once (`QuestCompletion`, unique per person) and earns
  its points, `CompletedById` stays empty, and reopening takes back what each earned. Done for the person looking is
  `lib/questDone.ts`. A maker can make a quest **for the spot** (`Quest.OnlyAtSpot`, also later, off by default): it is
  ticked off only within 150 m of the pin, which the phone checks with one fresh fix at that moment (`lib/atSpot.ts`, the
  circle on the map from `MapView`'s `spot`). The location never goes to the API, so the privacy page and Play's Data
  safety keep saying we never receive it; the API cannot check it either, and that is accepted: it is not an anti-cheat
  promise. A **public quest** (`Quest.IsPublic`, fixed once made) hangs behind a QR code on a poster
  (`lib/poster.ts`, drawn on a canvas in the app's colours): it is for the whole crew and everyone does it on their
  own. Whoever opens its link becomes an invitee of that quest only, never of the crew (`InviteService.JoinAsync`), and
  earns points without a place on the crew's leaderboard. Strangers never see each other: `Completions` then holds only
  the crew and the person asking, and `CompletionCount` counts everyone. Points are a sum on `User` and on the `CrewMembership` of the quest's crew (the crew's
  leaderboard), so removing a done quest keeps them. Ranks follow from points in the
  web app (`lib/ranks.ts`), and each crew's leaderboard from the points earned there (`lib/leaderboard.ts`).
- **Times**: a maker may give a quest a start and an end (`Quest.StartsOn`, `Quest.EndsOn`, UTC, both optional, `QuestTimes`
  on the request, which an older app leaves out to keep them). Before the start it shows but the API refuses completing
  it; after the end nobody completes or joins it, and it leaves the list of everyone but the maker and those it is done
  for. Earned points stay. An end that has passed is refused, unless it is the one the quest already has. The app shows
  the device's own time (`lib/questTime.ts`), and the pin's ring becomes a loading bar: filling up from when the quest
  was made to the start, running down from the start (or from when it was made) to the end (`timeProgress`, `useNow`
  moves it every minute and when the app comes back to the front). No mail or notification at the start: that needs a
  timer job.
- **Going** ("Ik ben erbij", Mika, 17 December 2026): on an event, a quest with a start that everyone does on their
  own and no poster (`Quest.IsEvent`, `lib/going.ts`), someone who sees it says they are coming until it starts
  (`PUT`/`DELETE /quests/{id}/going`, a `QuestAttendee` row, `Going` and `GoingByMe` on the quest). Before the start it is
  the card's one pink button (`GoingButton`), with a quiet "Toch niet" to take it back; the card has one line of who is
  in (`goingLine`, the person looking first) until the end, and the maker sees "Nog niemand erbij". It earns nothing,
  sends no mail or notification and shows nothing on the map; after the end "Done by" says who was there, and nobody is
  listed for not coming. It goes with whoever no longer sees the quest, leaves its crew or deletes their account.
- **Notifications** (the Android app only): a phone's Firebase token lives on its `Session` (`PushToken`,
  `PUT /me/push-token`, `PushDevices`), so signing out or deleting the account stops them at once, and a token moves to
  whoever registers it last. `QuestService` queues one in `PushQueue` when a quest is made for someone (no address
  needed) and when someone does a maker's quest (`QuestPush`, in the reader's language); `PushSender` sends after the
  request through `FirebasePushClient` (`Firebase:ServiceAccount`, optional: without it they go to the log) and forgets
  tokens Firebase no longer knows.
- **Mikapp**, the maker, shows in two places: "Bevalt Questpin?" at the bottom of the profile (`MakerNote`), and the same
  note once as a card on the map after three completed quests on the device (`MakerCard`, `lib/makerCard.ts`), until it
  is closed or tapped. Both link to mikapp.nl (`lib/maker.ts`, tagged `utm_source=questpin`) with a quiet button, so the
  map keeps one pink button. On the website both also offer a coffee for Mika (`supportUrl`: bunq.me with 3 euros and
  "Koffie voor Questpin" filled in, a pink cup on a quiet button); the Android app leaves it out (`isApp()`), since
  Google Play refuses payments to a developer outside its billing. Google Play counts the card as an ad, so the app declares "Contains ads" and the store
  text never says it has none (Mika, 17 December 2026). No popups, banners or ad networks.
- **Admin** (`AdminService`, `GET /admin/stats`): counts only, never who someone is, for the one account whose address
  is `Admin:Email`; anyone else gets 404, and the web app shows the chart button only when the counts come back.
- **Address search** goes through our API (`/places`, `PlaceSearch`, rate limited per user) to Photon (komoot), so it
  never sees who searches. When Photon gives nothing (its free server refuses Render at times), PDOK's Locatieserver,
  the Dutch address register, answers instead.
- Configuration that production needs goes into `ConfigurationValidationExtensions.RequiredKeys` and `render.yaml`.

## Web conventions

- MapLibre's stylesheet sits outside Tailwind's layers, so it wins over utilities on its own elements: the map fills a
  wrapper (`MapView`), and `index.css` resets its font. Its worker is pointed at Vite's copy with `setWorkerUrl`.
- API calls live in `src/api/` (`api()` unwraps the envelope and throws `ApiError` with the API's own messages,
  which are already in the person's language). Server state goes through TanStack Query; `useMe` is the signed-in
  person. `src/types/api.ts` mirrors the C# records.
- The session key lives in localStorage (`lib/session.ts`): a guest has no other way back in.
- The app is installable (`public/manifest.webmanifest` and the Apple tags in `index.html`), without a service
  worker: it needs a connection anyway. `/q/*`, `/c/*` and `/f/*` are rewritten to `index.html` in `render.yaml`, with
  `X-Robots-Tag: noindex`, since they are private invitations.
- **Search engines** see the public pages only: `/` and `/privacy`. Each has its own title, description and canonical
  address in `scripts/seo-pages.js`, from which `scripts/build-pages.js` writes `privacy.html` after the build (the host
  rewrites `/privacy` to it); `public/sitemap.xml` lists the same pages and `seo-pages.test.js` keeps the two equal. A
  new public page gets an entry in both and a rewrite in `render.yaml`. One address per page: the language follows the
  device, so no hreflang.
- Map pins are React content in MapLibre markers (`MapView`), so they stay real buttons. Pins that cover each other open as a fan: a
  ring round their spot like a flower, each drop turned to point at it (`--pin-turn`) with its icon upright
  (`map/fan.ts`, worked out again at every new zoom); where you are never moves and is drawn on top; more than `fanRules.maxFan` become one tile with their count that zooms in on a tap, until the map
  cannot zoom further.

## Android app

The same web app in a Capacitor shell (`quests.web/android`, `capacitor.config.ts`, app id `nl.questpin.app`), as
Ooitlijst does it. Releasing and the store texts: [`docs/google-play.md`](docs/google-play.md).

- **One codebase.** No app-only screens; where the app differs, that is a small branch through `isApp()`.
- **Native code stays behind `src/native/`**, each part with the website's own behaviour as fallback: the back button
  (closes the open sheet, else puts the app away), links to other sites (the phone's browser), a quest's "Route" (a `geo:` link, which Android hands to the navigation
  app someone picks; Apple Maps on an iPhone and Google Maps elsewhere on the web, `lib/route.ts`), the share sheet,
  notifications (`native/push.ts`; the status bar icon is `ic_stat_questpin`, and a build needs `google-services.json`).
  Components never import `@capacitor/*` themselves.
- **Live updates** come from questpin.nl: every `npm run build` also builds the app's web layer into `dist/app-update`
  (`scripts/build-live-update.js`), and the app takes one built for its own `versionName` and later than its own
  (`lib/liveUpdate.ts`). So **`versionName` changes with every change to the native parts** (a plugin, Capacitor,
  permissions, icons), and `native/nativeVersion.test.ts` fails until it does; only then is a store upload needed.
- **The API stays compatible with the previous release**, since an older store build may still run older code for a
  moment: within a release no response field is removed or renamed and no new request field becomes required.
- Links people share point to `siteUrl` (`lib/app.ts`) in the app, whose own pages live on `https://localhost`; the
  API allows that origin (`CORS__1`).

## Commands

```bash
dotnet build Quests.slnx                     # API
dotnet test --solution Quests.slnx           # API tests
dotnet run --project Quests.Server           # API on http://localhost:8080 (needs PostgreSQL, see README)

cd quests.web
npm run dev                                   # web app on http://localhost:5173
npm run lint
npm test
npm run build                                 # types, production build and the app's live update
npm run app:build                             # the Android app's web layer, then open android/ in Android Studio
```

CI (`.github/workflows/ci.yml`) runs all of these on every pull request; run them yourself first.

## Git

The default branch is `main`. Work on a short-lived branch and open a pull request; never push to `main`. Small
commits, one subject per pull request.
