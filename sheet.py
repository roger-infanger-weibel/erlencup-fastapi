"""Vergleicht die abgeschriebenen Papierblaetter (sheets/<Jahr>.json) mit der DB.

Aufruf: python sheet.py
"""
import json
from collections import Counter, defaultdict

import data

SHEET_DIR = data.BASE_DIR / "sheets"
SLOTS = {"First": "1. Spiel", "Bonus": "Bonus"}  # alles andere ist das 2. Spiel


def load_sheets() -> dict[int, list[dict]]:
    return {int(f.stem): json.loads(f.read_text(encoding="utf-8"))
            for f in sorted(SHEET_DIR.glob("*.json"))}


def _sheet_games(day: dict) -> Counter:
    games = Counter()
    for i, slot in enumerate(("1. Spiel", "2. Spiel")):
        p, r = day["P"][i], day["R"][i]
        games[(slot, "P" if p > r else "R", "?" if min(p, r) == 0 else "")] += 1
    for winner in day["bonus"]:
        games[("Bonus", winner, day["special"])] += 1
    return games


def _describe(games: Counter) -> str:
    return ", ".join(" ".join(filter(None, g)) for g in sorted(games.elements())) or "fehlt"


def _compare(days: list[dict], rows: list[dict]) -> dict:
    paper = {day["date"]: _sheet_games(day) for day in days}
    db = defaultdict(Counter)
    db_total = Counter()
    for row in rows:
        slot = SLOTS.get(row["Type"], "2. Spiel")
        db[row["Date"]][(slot, row["Win"], row["Specials"] or "")] += 1
        db_total[row["Win"]] += row["Winpoint"]
    sheet_total = Counter()
    for games in paper.values():
        for (_, winner, _), count in games.items():
            sheet_total[winner] += count

    dates = sorted(paper.keys() | db.keys(), key=lambda d: d.split(".")[::-1])
    return {
        "days": days,
        "sheetTotal": {w: sheet_total[w] for w in "PR"},
        "dbTotal": {w: db_total[w] for w in "PR"},
        "differences": [
            {"date": d, "sheet": _describe(paper.get(d, Counter())),
             "db": _describe(db.get(d, Counter()))}
            for d in dates if paper.get(d) != db.get(d)
        ],
    }


def check_all(rows: list[dict]) -> dict[str, dict]:
    return {str(year): _compare(days, [r for r in rows if r["Year"] == year])
            for year, days in load_sheets().items()}


if __name__ == "__main__":
    try:
        label, all_rows = "DB", data.load_from_db()
    except Exception as exc:
        print(f"ACHTUNG: DB nicht lesbar ({exc}). Vergleich nur mit dem Cache.\n")
        label, all_rows = "Cache", data.load_from_cache()
    for year, result in check_all(all_rows).items():
        for name, total in (("Blatt", result["sheetTotal"]), (label, result["dbTotal"])):
            print(f"{year} {name}: Patrick {total['P']}, Roger {total['R']}")
        for diff in result["differences"]:
            print(f"  {diff['date']}\n    Blatt: {diff['sheet']}\n    {label}: {diff['db']}")
        if not result["differences"]:
            print("  Keine Abweichungen.")
