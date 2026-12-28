import { useEffect, useMemo, useState } from "react";
import { Download, RefreshCw } from "lucide-react";
import Analysis from "./Analysis";
import logo from "./assets/images/billiard_10_ball_1784558833469.jpg";
import DataView from "./DataView";
import ForecastView from "./ForecastView";
import Overview from "./Overview";
import { forecast, ForecastMode } from "./stats";
import TallyView from "./TallyView";
import { ErlencupRow, Sheets } from "./types";
import { Segmented, selectClass } from "./ui";

const TABS = [
  { id: "overview", label: "Übersicht" },
  { id: "tally", label: "Strichliste" },
  { id: "analysis", label: "Auswertung" },
  { id: "forecast", label: "Prognose & Regeln" },
  { id: "data", label: "Daten" },
] as const;
type Tab = (typeof TABS)[number]["id"];

function downloadCSV(rows: ErlencupRow[], name: string) {
  const fields = ["Date", "Year", "Quarter", "Type", "Win", "Specials", "Winpoint"] as const;
  const quote = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const csv = [fields.join(","), ...rows.map(r => fields.map(f => quote(r[f])).join(","))].join("\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  URL.revokeObjectURL(url);
}

export default function App() {
  const [data, setData] = useState<ErlencupRow[]>([]);
  const [sheets, setSheets] = useState<Sheets>({});
  const [source, setSource] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [tab, setTab] = useState<Tab>("overview");
  const [range, setRange] = useState<[number, number] | null>(null); // null = alle Jahre
  const [mode, setMode] = useState<ForecastMode>("historic");
  const [custom, setCustom] = useState(59);

  const load = async () => {
    setLoading(true);
    setError(false);
    try {
      const response = await fetch("/api/data");
      const json = await response.json();
      if (!json.data) throw new Error("Antwort ohne Daten");
      setData(json.data);
      setSheets(json.sheets ?? {});
      setSource(json.source ?? "");
    } catch (err) {
      console.error(err);
      setError(true);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { load(); }, []);

  const years = useMemo(() => [...new Set(data.map(r => r.Year))].sort((a, b) => a - b), [data]);
  const first = years[0];
  const last = years[years.length - 1];
  const [from, to] = range ?? [first, last];
  const rows = useMemo(() => data.filter(r => r.Year >= from && r.Year <= to), [data, from, to]);
  const prognosis = useMemo(() => forecast(data, mode, custom), [data, mode, custom]);

  const preset = from === first && to === last ? "all" : to === last && from === last - 4 ? "five" : from === last && to === last ? "last" : "";
  const choose = (id: string) => setRange(id === "all" ? null : id === "five" ? [Math.max(first, last - 4), last] : [last, last]);
  const iconButton = "inline-flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-slate-700 ring-1 ring-slate-300 hover:bg-slate-50 disabled:opacity-50";

  return (
    <div className="min-h-screen bg-slate-100 font-sans text-slate-900 antialiased">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 pt-5 pb-4">
          <div className="flex items-center gap-3">
            <img src={logo} alt="" className="h-12 w-12 rounded-full object-cover" />
            <div>
              <h1 className="text-2xl font-bold leading-tight">Erlencup</h1>
              <p className="text-sm text-slate-600">Wanderpokal, Patrick gegen Roger</p>
            </div>
          </div>
          <div className="flex gap-2">
            <button className={iconButton} disabled={!rows.length} onClick={() => downloadCSV(rows, `erlencup_${from}_bis_${to}.csv`)}>
              <Download className="h-4 w-4" /> CSV
            </button>
            <button className={iconButton} disabled={loading} onClick={load}>
              <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} /> Aktualisieren
            </button>
          </div>
        </div>
        <nav aria-label="Bereiche" className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-4">
          {TABS.map(t => (
            <button
              key={t.id} onClick={() => setTab(t.id)} aria-current={tab === t.id ? "page" : undefined}
              className={`cursor-pointer whitespace-nowrap border-b-2 px-3 py-3 text-sm font-medium ${
                tab === t.id ? "border-slate-900 text-slate-900" : "border-transparent text-slate-600 hover:text-slate-900"}`}
            >
              {t.label}
            </button>
          ))}
        </nav>
      </header>

      <main className="mx-auto max-w-6xl space-y-5 px-4 py-6">
        {error && <p role="alert" className="rounded-xl bg-amber-50 p-4 text-sm text-amber-900 ring-1 ring-amber-300">Die Daten konnten nicht geladen werden. Versuche es mit «Aktualisieren» nochmals.</p>}
        {source === "cache" && <p role="status" className="rounded-xl bg-amber-50 p-4 text-sm text-amber-900 ring-1 ring-amber-300">Die Datenbank ist nicht erreichbar. Du siehst eine ältere Kopie der Daten.</p>}

        {data.length > 0 && tab !== "forecast" && (
          <div className="flex flex-wrap items-center gap-3">
            <Segmented label="Zeitraum" value={preset} onChange={choose} options={[
              { id: "all", label: "Alle Jahre" }, { id: "five", label: "Letzte 5" }, { id: "last", label: String(last) },
            ]} />
            <div className="flex items-center gap-2 text-sm text-slate-600">
              <select aria-label="Von Jahr" className={selectClass} value={from} onChange={e => { const y = Number(e.target.value); setRange([y, Math.max(y, to)]); }}>
                {years.map(y => <option key={y}>{y}</option>)}
              </select>
              bis
              <select aria-label="Bis Jahr" className={selectClass} value={to} onChange={e => { const y = Number(e.target.value); setRange([Math.min(y, from), y]); }}>
                {years.map(y => <option key={y}>{y}</option>)}
              </select>
            </div>
          </div>
        )}

        {data.length === 0 ? (
          loading && <p className="py-24 text-center text-slate-600">Daten werden geladen …</p>
        ) : tab === "forecast" ? (
          <ForecastView prognosis={prognosis} mode={mode} setMode={setMode} custom={custom} setCustom={setCustom} />
        ) : rows.length === 0 ? (
          <p className="py-24 text-center text-slate-600">Keine Spiele in diesem Zeitraum.</p>
        ) : tab === "overview" ? (
          <Overview rows={rows} prognosis={prognosis} />
        ) : tab === "tally" ? (
          <TallyView rows={rows} sheets={sheets} source={source} />
        ) : tab === "analysis" ? (
          <Analysis rows={rows} />
        ) : (
          <DataView rows={rows} />
        )}
      </main>
    </div>
  );
}
