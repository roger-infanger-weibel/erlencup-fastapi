# Erlencup Wanderpokal Tracker (FastAPI)

FastAPI ersetzt den bisherigen Node/Express-Server. Das React-Frontend ist
unverändert, die MariaDB bleibt extern und wird nur gelesen.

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
