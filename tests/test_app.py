import sys
from datetime import date
from pathlib import Path

import pymysql
from fastapi.testclient import TestClient

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

import data
import main
import sheet

client = TestClient(main.app)


class FakeConn:
    def __init__(self, rows):
        self.rows = rows

    def cursor(self):
        return self

    def __enter__(self):
        return self

    def __exit__(self, *args):
        pass

    def execute(self, sql):
        assert sql.startswith("SELECT")

    def fetchall(self):
        return self.rows

    def close(self):
        pass


def test_new_schema():
    row = data.normalize_row({
        "play_date": date(2026, 7, 5), "play_year": 2026, "quarter": "2026/Q3",
        "game_type": "10", "win": "R", "specials": "", "winpoint": 2,
    })
    assert row == {
        "Date": "05.07.2026", "Year": 2026, "Quarter": "2026/Q3", "TypeRaw": "10",
        "Type": "10-Ball", "Win": "R", "Specials": "", "Winpoint": 2,
    }


def test_old_schema_and_defaults():
    row = data.normalize_row({"Date": "01.09.2013", "Type": "F", "Win": "P"})
    assert (row["Year"], row["Type"], row["Winpoint"]) == (2013, "First", 1)
    assert data.normalize_row({"date": "2014-02-03"})["Year"] == 2014
    assert data.normalize_row({"date": None})["Year"] == 2012


def test_api_reads_and_sorts_db(monkeypatch):
    rows = [{"play_date": date(2020, 2, 1)}, {"play_date": date(2020, 1, 31)},
            {"play_date": date(2019, 12, 1)}]
    monkeypatch.setattr(pymysql, "connect", lambda **kw: FakeConn(rows))
    body = client.get("/api/data").json()
    assert body["source"] == "database"
    assert [r["Date"] for r in body["data"]] == ["01.12.2019", "31.01.2020", "01.02.2020"]


def test_api_falls_back_to_cache(monkeypatch):
    def fail(**kw):
        raise pymysql.err.OperationalError(2003, "nicht erreichbar")
    monkeypatch.setattr(pymysql, "connect", fail)
    body = client.get("/api/data").json()
    assert body["source"] == "cache"
    assert len(body["data"]) > 0


def db_rows_from_sheet():
    rows = []
    for day in sheet.load_sheets()[2026]:
        for i, kind in enumerate(("First", "10-Ball")):
            win = "P" if day["P"][i] > day["R"][i] else "R"
            zero = min(day["P"][i], day["R"][i]) == 0
            rows.append({"Date": day["date"], "Year": 2026, "Type": kind, "Win": win,
                         "Specials": "?" if zero else "", "Winpoint": 1})
        for win in day["bonus"]:
            rows.append({"Date": day["date"], "Year": 2026, "Type": "Bonus", "Win": win,
                         "Specials": day["special"], "Winpoint": 1})
    return rows


def test_sheet_total_matches_paper():
    result = sheet.check_all(db_rows_from_sheet())["2026"]
    assert result["sheetTotal"] == result["dbTotal"] == {"P": 36, "R": 33}
    assert result["differences"] == []


def test_sheet_reports_differences():
    rows = db_rows_from_sheet()
    rows[0]["Win"] = "R"                                        # falscher Sieger
    rows = [r for r in rows if r["Date"] != "23.12.2026"]      # fehlender Tag
    rows.append({**rows[-1], "Date": "24.12.2026"})            # zusaetzlicher Tag
    diffs = sheet.check_all(rows)["2026"]["differences"]
    assert [d["date"] for d in diffs] == ["07.01.2026", "23.12.2026", "24.12.2026"]
    assert diffs[1]["db"] == diffs[2]["sheet"] == "fehlt"


def test_games_of_a_day_are_ordered(monkeypatch):
    rows = [{"play_date": date(2026, 8, 5), "game_type": t} for t in ("10", "B", "F")]
    monkeypatch.setattr(pymysql, "connect", lambda **kw: FakeConn(rows))
    assert [r["TypeRaw"] for r in data.load_from_db()] == ["F", "10", "B"]


def test_note_is_not_a_game_type():
    for raw in ("45", "von 0:4 auf 5:4"):
        assert data.normalize_row({"Date": "25.06.2025", "Type": raw})["Type"] == "Bonus"
