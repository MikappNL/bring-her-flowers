# Questpin

Send someone on a real-life side quest: drop a pin on the map, say what to do, and see it done. Free, in English and
Dutch. It lives at https://www.questpin.nl.

The plan for v1: https://claude.ai/artifact/L8LsXdFNDCU6H58hNGeppd

## Run it locally

You need the .NET 10 SDK, Node 24 or newer, and PostgreSQL.

```bash
# API on http://localhost:8080; appsettings.Development.json expects postgres/postgres on localhost:5432
dotnet run --project Quests.Server

# Web app on http://localhost:5173
cd quests.web
npm install
npm run dev
```

## Hosting

`render.yaml` describes everything on Render: the API (Docker), its PostgreSQL database and the web app (a static
site). The API and the database are on Render's cheapest paid plans (`starter` and `basic-256mb`), so the API never
sleeps and the database never expires; the static site is free. See the comment at the top of the file.

Set by hand in the Render dashboard: `App__FrontendUrl` and `CORS__0` (the web app's address), `Email__ApiKey` (from
Resend) and `Email__FromEmail` (an address on a domain verified in Resend), and `VITE_API_URL` on the web app. Locally,
without a Resend key, e-mail codes are written to the API's log.

The domain is questpin.nl: the web app on `www.questpin.nl` (with `questpin.nl` sent there by Render), the API on
`api.questpin.nl`, and e-mail from `noreply@questpin.nl`. With the domain in place the values above are:

| Service | Key | Value |
|---|---|---|
| quests-api | `App__FrontendUrl` | `https://www.questpin.nl` |
| quests-api | `CORS__0` | `https://www.questpin.nl` |
| quests-api | `Email__FromEmail` | `noreply@questpin.nl` |
| quests-web | `VITE_API_URL` | `https://api.questpin.nl` |

## Android app

The same web app in a Capacitor shell (`quests.web/android`), with live updates from questpin.nl: every deploy of the
website also carries the app's web layer, so only changes to native parts need a new store upload. Build it with Node
24 and Android Studio:

```bash
cd quests.web
npm run app:build        # builds with .env.app (the live API) and copies it into android/
```

Then open `quests.web/android` in Android Studio. Releasing on Google Play, step by step, with the store texts:
[`docs/google-play.md`](docs/google-play.md).

## Map data

The map uses vector tiles from [OpenFreeMap](https://openfreemap.org), with data © OpenStreetMap contributors.
