import { Forecast, ForecastMode, FORECAST_YEAR, Player } from "./stats";
import { Card, PlayerTag, Segmented, SplitBar } from "./ui";

const RULES = [
  { badge: "8", title: "8-Ball", text: "Gespielt auf 3 Siege." },
  { badge: "10", title: "10-Ball", text: "Gespielt auf 5 Siege." },
  { badge: "B", title: "Bonusspiel", text: "1–15 Pool (Full Rack)." },
  { badge: "?", title: "Fragezeichen", text: "Gewinnt jemand im 8-Ball oder 10-Ball zu null (3:0 oder 5:0), zählt der Sieg doppelt: 2 Punkte." },
];

export default function ForecastView({ prognosis: f, mode, setMode, custom, setCustom }: {
  prognosis: Forecast; mode: ForecastMode; setMode: (m: ForecastMode) => void; custom: number; setCustom: (n: number) => void;
}) {
  const odds = (n: number) => (n > 0 ? (100 / n).toFixed(2) : "–");
  const side = (player: Player) => (
    <div className={player === "R" ? "text-right" : ""}>
      <div className="font-medium text-slate-700"><PlayerTag player={player} /></div>
      <div className="text-4xl font-bold text-slate-900 md:text-5xl">{f.win[player].toFixed(1)} %</div>
      <div className="mt-1 text-sm text-slate-600">Quote {odds(f.win[player])}</div>
      <div className="text-sm text-slate-600">Pro Spiel {f.match[player].toFixed(1)} %</div>
      <div className="text-sm text-slate-600">Aktuell {f.now[player]} {f.now[player] === 1 ? "Punkt" : "Punkte"}</div>
    </div>
  );
  return (
    <div className="grid gap-5 lg:grid-cols-5">
      <div className="lg:col-span-3">
        <Card title={`Wer gewinnt ${FORECAST_YEAR}?`} hint={`${f.played} von voraussichtlich ${f.total} Spielen gespielt`}>
          <div className="mb-4 flex justify-between gap-4">{side("P")}{side("R")}</div>
          <SplitBar p={f.win.P} r={f.win.R} />
          <div className="mt-6 space-y-3">
            <div className="text-sm font-medium text-slate-700">Erwartete Anzahl Spiele</div>
            <Segmented label="Erwartete Anzahl Spiele" value={mode} onChange={setMode} options={[
              { id: "historic", label: `Durchschnitt (${f.average})` },
              { id: "trend", label: `Hochrechnung (${f.extrapolated})` },
              { id: "custom", label: "Manuell" },
            ]} />
            {mode === "custom" && (
              <label className="block text-sm text-slate-700">
                {f.total} Spiele
                <input type="range" min={f.played + 1} max={120} value={custom} onChange={e => setCustom(Number(e.target.value))} className="mt-2 block w-full cursor-pointer accent-slate-900" />
              </label>
            )}
          </div>
          <p className="mt-5 text-sm text-slate-600">
            Aus 15'000 simulierten Saisons, basierend auf allen bisherigen Spielen. Bei Gleichstand wird bis zur Entscheidung weitergespielt.
          </p>
        </Card>
      </div>
      <div className="lg:col-span-2">
        <Card title={`Regeln ${FORECAST_YEAR}`}>
          <ul className="space-y-4">
            {RULES.map(rule => (
              <li key={rule.title} className="flex gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-900 text-sm font-bold text-white">{rule.badge}</span>
                <div>
                  <div className="font-bold text-slate-900">{rule.title}</div>
                  <div className="text-sm text-slate-600">{rule.text}</div>
                </div>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}
