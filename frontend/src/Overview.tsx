import { useMemo } from "react";
import { Bar, CartesianGrid, Cell, ComposedChart, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { COLORS, currentStreak, FIRST_SEASON, Forecast, FORECAST_YEAR, leaderOf, NAMES, points, runningLead, seasonsOf } from "./stats";
import { ErlencupRow } from "./types";
import { AXIS, Card, PlayerTag, SplitBar, TipBox } from "./ui";

const leadText = (lead: number) => {
  const leader = leaderOf(lead);
  return leader ? `${NAMES[leader]} +${Math.abs(lead)}` : "Gleichstand";
};

function Tile({ label, value, note }: { label: string; value: string; note: string }) {
  return (
    <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200 sm:p-5">
      <div className="text-sm text-slate-600">{label}</div>
      <div className="mt-1 text-2xl font-bold text-slate-900">{value}</div>
      <div className="mt-1 text-sm text-slate-600">{note}</div>
    </div>
  );
}

function TrendKey() {
  return (
    <>
      <svg width="22" height="4" aria-hidden="true"><line x1="0" y1="2" x2="22" y2="2" stroke="#0f172a" strokeWidth="2" strokeDasharray="5 4" /></svg>
      Trendlinie
    </>
  );
}

function ScoreTip({ active, payload }: any) {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload;
  return (
    <TipBox title={d.date ?? d.year}>
      <div><PlayerTag player="P" /> {d.P}</div>
      <div><PlayerTag player="R" /> {d.R}</div>
      <div className="mt-1">Vorsprung: {leadText(d.lead)}</div>
      {d.trend !== undefined && <div>Trend: {d.trend > 0 ? "+" : ""}{d.trend.toFixed(1)}</div>}
    </TipBox>
  );
}

export default function Overview({ rows, prognosis }: { rows: ErlencupRow[]; prognosis: Forecast }) {
  const { seasons, slope } = useMemo(() => seasonsOf(rows), [rows]);
  const days = useMemo(() => runningLead(rows), [rows]);
  const streak = useMemo(() => currentStreak(rows), [rows]);
  const p = points(rows, "P");
  const r = points(rows, "R");
  const last = seasons[seasons.length - 1];
  const decided = seasons.filter(s => s.year >= FIRST_SEASON && s.year < FORECAST_YEAR);
  const titles = (lead: 1 | -1) => decided.filter(s => Math.sign(s.lead) === lead).length;
  const favourite = prognosis.win.P >= 50 ? "P" : "R";
  const pct = (n: number) => `${((n / (p + r || 1)) * 100).toFixed(1)} %`;
  const yearTicks = seasons.length > 1 ? seasons.map(s => days.find(d => d.year === s.year)!.date) : undefined;
  const trendText = slope === null
    ? "Für eine Trendlinie braucht es mindestens 3 Saisons ab 2013."
    : Math.abs(slope) < 0.05
      ? "Die Trendlinie ist praktisch flach."
      : `Trend: ${Math.abs(slope).toFixed(1)} Punkte pro Saison zugunsten von ${slope > 0 ? "Patrick" : "Roger"}.`;

  return (
    <div className="space-y-5">
      <Card>
        <div className="flex items-end justify-between gap-4">
          <div>
            <div className="font-medium text-slate-700"><PlayerTag player="P" /></div>
            <div className="text-5xl font-bold text-slate-900 md:text-6xl">{p}</div>
            <div className="text-sm text-slate-600">{pct(p)}</div>
          </div>
          <div className="pb-1 text-center">
            <div className="text-sm text-slate-600">Vorsprung</div>
            <div className="text-lg font-bold text-slate-900 md:text-2xl">{leadText(p - r)}</div>
          </div>
          <div className="text-right">
            <div className="font-medium text-slate-700"><PlayerTag player="R" /></div>
            <div className="text-5xl font-bold text-slate-900 md:text-6xl">{r}</div>
            <div className="text-sm text-slate-600">{pct(r)}</div>
          </div>
        </div>
        <div className="mt-4"><SplitBar p={p} r={r} /></div>
      </Card>

      <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
        <Tile label={`Saison ${last.year}`} value={`${last.P} : ${last.R}`} note={leadText(last.lead)} />
        <Tile label="Saisonsiege" value={`${titles(1)} : ${titles(-1)}`} note="Patrick : Roger" />
        <Tile label="Aktuelle Serie" value={`${streak.count} ${streak.count === 1 ? "Sieg" : "Siege"}`} note={`${streak.player ? NAMES[streak.player] : "–"}, bis ${rows[rows.length - 1].Date}`} />
        <Tile label={`Prognose ${FORECAST_YEAR}`} value={`${NAMES[favourite]} ${prognosis.win[favourite].toFixed(0)} %`} note="Chance auf den Saisonsieg" />
      </div>

      {seasons.length > 1 && <Card
        title="Vorsprung pro Saison"
        hint={trendText}
        action={
          <div className="flex flex-wrap gap-4 text-sm text-slate-700">
            <PlayerTag player="P" /><PlayerTag player="R" />
            {slope !== null && (
              <span className="inline-flex items-center gap-2">
                <TrendKey />
              </span>
            )}
          </div>
        }
      >
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={seasons} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
              <CartesianGrid vertical={false} stroke="#e2e8f0" />
              <XAxis dataKey="year" {...AXIS} />
              <YAxis {...AXIS} allowDecimals={false} tickFormatter={v => String(Math.abs(v))} />
              <Tooltip content={<ScoreTip />} cursor={{ fill: "#f1f5f9" }} />
              <ReferenceLine y={0} stroke="#94a3b8" />
              <Bar dataKey="lead" radius={[4, 4, 0, 0]} maxBarSize={36} isAnimationActive={false}>
                {seasons.map(s => <Cell key={s.year} fill={COLORS[leaderOf(s.lead) ?? "P"]} />)}
              </Bar>
              <Line dataKey="trend" stroke="#0f172a" strokeWidth={2} strokeDasharray="6 5" dot={false} activeDot={false} isAnimationActive={false} />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
        <p className="mt-2 text-sm text-slate-600">Balken nach oben: Patrick vorn. Nach unten: Roger vorn.</p>
        <div className="mt-4 grid grid-cols-[repeat(auto-fit,minmax(3.75rem,1fr))] gap-1.5">
          {seasons.map(s => {
            const leader = leaderOf(s.lead);
            return (
              <div key={s.year} className="rounded-lg bg-slate-50 px-1 py-2 text-center" style={{ borderTop: `3px solid ${leader ? COLORS[leader] : "#94a3b8"}` }}>
                <div className="text-xs text-slate-600">{s.year}</div>
                <div className="font-bold text-slate-900 whitespace-nowrap">{s.P}:{s.R}</div>
                <div className="text-xs text-slate-600">{leader ? NAMES[leader] : "–"}</div>
              </div>
            );
          })}
        </div>
      </Card>}

      <Card
        title="Verlauf des Vorsprungs"
        hint="Aufsummiert über alle Spieltage im gewählten Zeitraum. Über 0 liegt Patrick vorn, darunter Roger."
        action={days[0].trend !== undefined && <span className="inline-flex items-center gap-2 text-sm text-slate-700"><TrendKey /></span>}
      >
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={days} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
              <CartesianGrid vertical={false} stroke="#e2e8f0" />
              <XAxis dataKey="date" {...AXIS} ticks={yearTicks} minTickGap={24} tickFormatter={d => (yearTicks ? d.slice(-4) : d.slice(0, 6))} />
              <YAxis {...AXIS} allowDecimals={false} tickFormatter={v => String(Math.abs(v))} />
              <Tooltip content={<ScoreTip />} />
              <ReferenceLine y={0} stroke="#94a3b8" />
              <Line dataKey="lead" stroke="#0f172a" strokeWidth={2} dot={false} activeDot={{ r: 5 }} isAnimationActive={false} />
              <Line dataKey="trend" stroke="#0f172a" strokeWidth={2} strokeDasharray="6 5" dot={false} activeDot={false} isAnimationActive={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </Card>
    </div>
  );
}
