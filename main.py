"""Erlencup Wanderpokal Tracker: FastAPI-Backend plus gebautes React-Frontend.

Start: python -m uvicorn main:app --port 8000
"""
import logging

from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles

import data
import sheet

logger = logging.getLogger("uvicorn.error")
DIST_DIR = data.BASE_DIR / "frontend" / "dist"

app = FastAPI(title="Erlencup Wanderpokal Tracker")


@app.get("/api/data")
def get_data():
    """Alle Spiele. `source` zeigt, ob sie live oder aus dem Cache stammen."""
    try:
        source, rows = "database", data.load_from_db()
    except Exception as exc:
        logger.warning("Externe DB nicht nutzbar, verwende lokalen Cache: %s", exc)
        source, rows = "cache", data.load_from_cache()
    return {"success": True, "source": source, "data": rows,
            "sheets": sheet.check_all(rows)}


if DIST_DIR.is_dir():
    app.mount("/", StaticFiles(directory=DIST_DIR, html=True), name="frontend")
else:
    logger.warning("frontend/dist fehlt: zuerst 'npm run build' in frontend/ ausfuehren")
