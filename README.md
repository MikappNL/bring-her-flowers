# Side Quests

Send someone on a real-life side quest: drop a pin on the map, say what to do, and see it done. Free, in English and
Dutch. "Side Quests" is a working title.

The plan for v1: https://claude.ai/artifact/L8LsXdFNDCU6H58hNGeppd

## Run it locally

You need the .NET 10 SDK, Node 22 or newer, and PostgreSQL.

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
site). It starts on Render's free plans, where the API sleeps after 15 minutes without visitors and the database
expires after 30 days; see the comment at the top of the file.

## Map data

The map uses vector tiles from [OpenFreeMap](https://openfreemap.org), with data © OpenStreetMap contributors.
