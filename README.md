# Erlencup Wanderpokal Tracker (FastAPI)

Statistik zum Wanderpokal Patrick gegen Roger: Übersicht mit Trendlinie,
Prognose und Regeln, Strichliste pro Jahr, Auswertung und alle Spiele.

Online: https://erlencup.fastapicloud.dev

FastAPI liefert die Daten und das gebaute React-Frontend aus. Die MariaDB
liegt extern und wird nur gelesen.

## Einrichten

1. `pip install -r requirements.txt`
2. `.env.example` nach `.env` kopieren und die Zugangsdaten der DB eintragen
3. In `frontend/`: `npm install`, dann `npm run build`

## Starten

`python -m uvicorn main:app --port 8000`, danach http://localhost:8000 öffnen.
API-Doku: http://localhost:8000/docs

Ist die DB nicht erreichbar, liefert `/api/data` die Daten aus
`data_fallback/erlencup_cache.json`. Das Feld `source` ist dann `cache` statt
`database`, und der Grund steht im Server-Log.

## Strichliste und Abgleich mit dem Blatt

Der Tab «Strichliste» zeigt jedes Jahr im Layout des Papierblatts. Die Siege
kommen aus der DB. Die Sätze des Verlierers stehen dort nicht; sie kommen aus
`sheets/<Jahr>.json`, sofern das Blatt erfasst ist (bisher 2026).

`python sheet.py` listet alle Abweichungen zwischen Blatt und DB auf.

## Frontend entwickeln

FastAPI laufen lassen und in `frontend/` zusätzlich `npm run dev` starten.

Tests: `pip install -r requirements-dev.txt`, dann `python -m pytest`.

## Auf FastAPI Cloud bereitstellen

1. Einmalig anmelden: `fastapi cloud login`
2. Frontend bauen: `npm run build` in `frontend/` (die Cloud baut es nicht selbst)
3. Im Projektordner: `fastapi cloud deploy`

Die `.env` wird nie hochgeladen. `DB_HOST`, `DB_PORT`, `DB_USER`,
`DB_PASSWORD` und `DB_NAME` gehören im Dashboard unter «Environment Variables»
hinein, das Passwort als Secret. Ohne sie zeigt die App die Ersatzkopie.
