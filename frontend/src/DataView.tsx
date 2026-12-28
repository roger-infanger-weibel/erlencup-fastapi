import { useMemo, useState } from "react";
import { NAMES, Player } from "./stats";
import { ErlencupRow } from "./types";
import { Card, PlayerTag, selectClass } from "./ui";

type Field = "Type" | "Win" | "Year" | "Quarter" | "Specials";
const FIELDS: Record<Field, string> = { Type: "Spieltyp", Win: "Sieger", Year: "Jahr", Quarter: "Quartal", Specials: "Vermerk" };

const isPlayer = (v: string): v is Player => v === "P" || v === "R";
const label = (v: string) => (isPlayer(v) ? NAMES[v] : v || "(leer)");

function FieldSelect({ text, value, onChange }: { text: string; value: Field; onChange: (f: Field) => void }) {
  return (
    <label className="flex items-center gap-2 text-sm text-slate-700">
      {text}
      <select value={value} onChange={e => onChange(e.target.value as Field)} className={selectClass}>
        {Object.entries(FIELDS).map(([id, name]) => <option key={id} value={id}>{name}</option>)}
      </select>
    </label>
  );
}

export default function DataView({ rows }: { rows: ErlencupRow[] }) {
  const [rowField, setRowField] = useState<Field>("Type");
  const [colField, setColField] = useState<Field>("Win");
  const [search, setSearch] = useState("");

  const pivot = useMemo(() => {
    const cells = new Map<string, number>();
    const add = (key: string, n: number) => cells.set(key, (cells.get(key) ?? 0) + n);
    const keys = (field: Field) => [...new Set(rows.map(r => String(r[field] ?? "")))].sort();
    for (const row of rows) {
      const r = String(row[rowField] ?? "");
      const c = String(row[colField] ?? "");
      add(JSON.stringify([r, c]), row.Winpoint);
      add(JSON.stringify(["row", r, 0]), row.Winpoint);
      add(JSON.stringify(["col", c, 0]), row.Winpoint);
      add("total", row.Winpoint);
    }
    return { rows: keys(rowField), cols: keys(colField), get: (...k: (string | number)[]) => cells.get(JSON.stringify(k)) ?? 0, total: cells.get("total") ?? 0 };
  }, [rows, rowField, colField]);

  const found = useMemo(() => {
    const term = search.trim().toLowerCase();
    const newestFirst = [...rows].reverse();
    if (!term) return newestFirst;
    return newestFirst.filter(r => [r.Date, r.Year, r.Quarter, r.Type, label(r.Win), r.Specials].some(v => String(v ?? "").toLowerCase().includes(term)));
  }, [rows, search]);

  const th = "px-3 py-2 font-medium text-slate-600 whitespace-nowrap";
  const td = "px-3 py-2 whitespace-nowrap";
  return (
    <div className="space-y-5">
      <Card
        title="Pivot-Tabelle" hint="Summe der Punkte"
        action={<div className="flex flex-wrap gap-3"><FieldSelect text="Zeilen" value={rowField} onChange={setRowField} /><FieldSelect text="Spalten" value={colField} onChange={setColField} /></div>}
      >
        <div className="max-h-[28rem] overflow-auto">
          <table className="w-full text-sm tabular-nums">
            <thead className="sticky top-0 bg-white">
              <tr className="border-b border-slate-200">
                <th className={`${th} text-left`}>{FIELDS[rowField]}</th>
                {pivot.cols.map(c => <th key={c} className={`${th} text-right`}>{label(c)}</th>)}
                <th className={`${th} text-right`}>Total</th>
              </tr>
            </thead>
            <tbody>
              {pivot.rows.map(r => (
                <tr key={r} className="border-b border-slate-100 hover:bg-slate-50">
                  <th className={`${td} text-left font-medium`}>{label(r)}</th>
                  {pivot.cols.map(c => <td key={c} className={`${td} text-right`}>{pivot.get(r, c) || "–"}</td>)}
                  <td className={`${td} text-right font-bold`}>{pivot.get("row", r, 0)}</td>
                </tr>
              ))}
              <tr className="font-bold">
                <th className={`${td} text-left`}>Total</th>
                {pivot.cols.map(c => <td key={c} className={`${td} text-right`}>{pivot.get("col", c, 0)}</td>)}
                <td className={`${td} text-right`}>{pivot.total}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </Card>

      <Card
        title="Alle Spiele" hint={`${found.length} von ${rows.length} Spielen, neueste zuerst`}
        action={<input type="search" aria-label="Spiele suchen" placeholder="Suchen, z. B. 2026 oder *6" value={search} onChange={e => setSearch(e.target.value)} className={`${selectClass} w-full cursor-text sm:w-64`} />}
      >
        <div className="max-h-[32rem] overflow-auto">
          <table className="w-full text-left text-sm tabular-nums">
            <thead className="sticky top-0 bg-white">
              <tr className="border-b border-slate-200">
                {["Datum", "Quartal", "Spieltyp", "Sieger", "Vermerk", "Punkte"].map(h => <th key={h} className={th}>{h}</th>)}
              </tr>
            </thead>
            <tbody>
              {found.map((r, i) => (
                <tr key={i} className="border-b border-slate-100 hover:bg-slate-50">
                  <td className={`${td} font-medium`}>{r.Date}</td>
                  <td className={td}>{r.Quarter}</td>
                  <td className={td}>{r.Type}</td>
                  <td className={td}>{isPlayer(r.Win) ? <PlayerTag player={r.Win} /> : r.Win}</td>
                  <td className={td}>{r.Specials || "–"}</td>
                  <td className={td}>{r.Winpoint}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
