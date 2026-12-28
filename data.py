"""Liest die Erlencup-Daten aus der externen MariaDB (nur SELECT)."""
import json
import os
import re
from datetime import date
from pathlib import Path

import pymysql
import pymysql.cursors
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent
CACHE_FILE = BASE_DIR / "data_fallback" / "erlencup_cache.json"

load_dotenv(BASE_DIR / ".env")

TYPE_LABELS = {
    "F": "First",
    "S": "Second",
    "T": "Third",
    "V": "Fourth",
    "B": "Bonus",
    # Kein Spieltyp, sondern eine Anmerkung (*45). Am 25.06.2025 steht sie in
    # der DB beim Bonusspiel als Typ.
    "45": "Bonus",
    "von 0:4 auf 5:4": "Bonus",
    "9": "9-Ball",
    "10": "10-Ball",
    "CO": "Colorotto",
}


def _pick(row: dict, *names, default=None):
    """Erste vorhandene Spalte; deckt neues und alte DB-Schemas ab."""
    for name in names:
        if name in row:
            return row[name]
    return default


def _to_int(value):
    """Wie parseInt() im Original: fuehrende Ganzzahl oder None."""
    match = re.match(r"\s*([+-]?\d+)", str(value))
    return int(match.group(1)) if match else None


def _year_from_text(text: str):
    parts = text.split(".")
    if len(parts) == 3:
        return _to_int(parts[2])
    parts = text.split("-")
    if len(parts) >= 3:
        return _to_int(parts[0] if len(parts[0]) == 4 else parts[2])
    return None


def normalize_row(row: dict) -> dict:
    raw_date = _pick(row, "play_date", "Date", "date")
    year = None
    if isinstance(raw_date, date):  # datetime ist eine Unterklasse von date
        year = raw_date.year
        date_text = raw_date.strftime("%d.%m.%Y")
    elif raw_date is None:
        date_text = ""
    else:
        date_text = str(raw_date)
        year = _year_from_text(date_text)

    column_year = _to_int(_pick(row, "play_year", "Year", "year"))
    if column_year is not None:
        year = column_year

    raw_type = _pick(row, "game_type", "Type", "type", default="")
    winpoint = _to_int(_pick(row, "winpoint", "Winpoint", "winpoint_val", default=1))

    return {
        "Date": date_text,
        "Year": 2012 if year is None else year,
        "Quarter": _pick(row, "quarter", "Quarter", default=""),
        "TypeRaw": raw_type,
        "Type": TYPE_LABELS.get(str(raw_type), raw_type),
        "Win": _pick(row, "win", "Win", default=""),
        "Specials": _pick(row, "specials", "Specials", default=""),
        "Winpoint": 1 if winpoint is None else winpoint,
    }


def _sort_key(row: dict):
    parts = row["Date"].split(".")
    if len(parts) == 3:
        iso = f"{parts[2]}-{parts[1].zfill(2)}-{parts[0].zfill(2)}"
    else:
        iso = row["Date"]
    # Innerhalb eines Tages: erstes Spiel, weitere Spiele, Bonus.
    return row["Year"], iso, {"First": 0, "Bonus": 2}.get(row["Type"], 1)


def load_from_db() -> list[dict]:
    conn = pymysql.connect(
        host=os.getenv("DB_HOST") or "localhost",
        port=int(os.getenv("DB_PORT") or 3306),
        user=os.getenv("DB_USER") or "",
        password=os.getenv("DB_PASSWORD") or "",
        database=os.getenv("DB_NAME") or "erlencup",
        charset="utf8mb4",
        cursorclass=pymysql.cursors.DictCursor,
        connect_timeout=5,
        read_timeout=15,
    )
    try:
        with conn.cursor() as cursor:
            cursor.execute("SELECT * FROM `erlencup_data`")
            rows = cursor.fetchall()
    finally:
        conn.close()
    return sorted((normalize_row(r) for r in rows), key=_sort_key)


def load_from_cache() -> list[dict]:
    return json.loads(CACHE_FILE.read_text(encoding="utf-8"))
