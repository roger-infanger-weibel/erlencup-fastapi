import { ErlencupRow } from "./types";

export type Player = "P" | "R";
export const NAMES: Record<Player, string> = { P: "Patrick", R: "Roger" };
export const COLORS: Record<Player, string> = { P: "#E11D48", R: "#1D4ED8" };

/** Saison, für die die Prognose gilt. */
export const FORECAST_YEAR = 2027;
/** 2012 war ein Probejahr mit 5 Spielen: kein Titel, nicht im Trend. */
export const FIRST_SEASON = 2013;

export interface Season {
  year: number;
  P: number;
  R: number;
  lead: number; // positiv = Patrick vorn
  trend?: number;
}

export const points = (rows: ErlencupRow[], player: Player) =>
  rows.reduce((sum, r) => sum + (r.Win === player ? r.Winpoint : 0), 0);

export const leaderOf = (lead: number): Player | null => (lead > 0 ? "P" : lead < 0 ? "R" : null);

/** Lineare Trendlinie (kleinste Quadrate). */
function fitLine(xs: number[], ys: number[]) {
  const mean = (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length;
  const mx = mean(xs);
  const my = mean(ys);
  const slope = xs.reduce((a, x, i) => a + (x - mx) * (ys[i] - my), 0) / xs.reduce((a, x) => a + (x - mx) ** 2, 0);
  return { slope, at: (x: number) => Number((my + slope * (x - mx)).toFixed(2)) };
}

/** Saisons samt Trendlinie über den Vorsprung. */
export function seasonsOf(rows: ErlencupRow[]): { seasons: Season[]; slope: number | null } {
  const years = [...new Set(rows.map(r => r.Year))].sort((a, b) => a - b);
  const seasons: Season[] = years.map(year => {
    const own = rows.filter(r => r.Year === year);
    const P = points(own, "P");
    const R = points(own, "R");
    return { year, P, R, lead: P - R };
  });
  const base = seasons.filter(s => s.year >= FIRST_SEASON);
  if (base.length < 3) return { seasons, slope: null };
  const line = fitLine(base.map(s => s.year), base.map(s => s.lead));
  base.forEach(s => { s.trend = line.at(s.year); });
  return { seasons, slope: line.slope };
}

/** Vorsprung nach jedem Spieltag, bei einer einzelnen Saison mit Trendlinie. Die API liefert die Zeilen chronologisch. */
export function runningLead(rows: ErlencupRow[]) {
  const days: { date: string; year: number; P: number; R: number; lead: number; trend?: number }[] = [];
  let P = 0;
  let R = 0;
  for (const row of rows) {
    if (row.Win === "P") P += row.Winpoint;
    if (row.Win === "R") R += row.Winpoint;
    const day = { date: row.Date, year: row.Year, P, R, lead: P - R };
    if (days[days.length - 1]?.date === row.Date) days[days.length - 1] = day;
    else days.push(day);
  }
  if (days.length >= 3 && days[0].year === days[days.length - 1].year) {
    const line = fitLine(days.map((_, i) => i), days.map(d => d.lead));
    days.forEach((d, i) => { d.trend = line.at(i); });
  }
  return days;
}

/** Siege in Folge bis zum letzten Spiel. */
export function currentStreak(rows: ErlencupRow[]) {
  const player = rows[rows.length - 1]?.Win as Player | undefined;
  let count = 0;
  for (let i = rows.length - 1; i >= 0 && rows[i].Win === player; i--) count++;
  return { player, count };
}

export type ForecastMode = "trend" | "historic" | "custom";

export function forecast(data: ErlencupRow[], mode: ForecastMode, custom: number) {
  const past = data.filter(r => r.Year < FORECAST_YEAR);
  const current = data.filter(r => r.Year === FORECAST_YEAR);
  const played = current.length;
  const nowP = points(current, "P");
  const nowR = points(current, "R");

  const regular = past.filter(r => r.Year >= FIRST_SEASON);
  const seasonCount = new Set(regular.map(r => r.Year)).size;
  const average = seasonCount ? Math.round(regular.length / seasonCount) : 59;

  const today = new Date();
  const start = new Date(FORECAST_YEAR, 0, 1).getTime();
  const end = new Date(FORECAST_YEAR + 1, 0, 1).getTime();
  const elapsed = Math.min(1, Math.max(0.05, (today.getTime() - start) / (end - start)));
  const extrapolated = played > 0 ? Math.max(played + 5, Math.round(played / elapsed)) : average;

  const total = mode === "trend" ? extrapolated : Math.max(played + 1, mode === "historic" ? average : custom);
  const remaining = total - played;

  // Langjährige Quote, mit wachsender Spielzahl bis zu 50 % aktuelle Form.
  const share = (rows: ErlencupRow[]) => rows.filter(r => r.Win === "P").length / rows.length;
  const base = past.length ? share(past) : 0.5;
  const weight = Math.min(0.5, played / 30);
  const matchP = base * (1 - weight) + (played ? share(current) : base) * weight;

  const runs = 15000;
  let seasonsP = 0;
  for (let i = 0; i < runs; i++) {
    let lead = nowP - nowR;
    for (let j = 0; j < remaining; j++) lead += Math.random() < matchP ? 1 : -1;
    while (lead === 0) lead += Math.random() < matchP ? 1 : -1; // kein Unentschieden
    if (lead > 0) seasonsP++;
  }
  const winP = (seasonsP / runs) * 100;
  return {
    played, total, average, extrapolated,
    now: { P: nowP, R: nowR },
    match: { P: matchP * 100, R: (1 - matchP) * 100 },
    win: { P: winP, R: 100 - winP },
  };
}
export type Forecast = ReturnType<typeof forecast>;
