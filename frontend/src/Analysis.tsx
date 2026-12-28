import { useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { COLORS } from "./stats";
import { ErlencupRow } from "./types";
import { AXIS, Card, PlayerTag, Segmented, TipBox } from "./ui";

type Group = "Type" | "Year" | "Quarter" | "Specials";
const GROUPS: { id: Group; label: string }[] = [
  { id: "Type", label: "Spieltyp" },
  { id: "Year", label: "Jahr" },
  { id: "Quarter", label: "Quartal" },
  { id: "Specials", label: "Vermerke" },
];

function Tip({ active, payload }: any) {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload;
  const pct = (n: number) => `${Math.round((n / (d.P + d.R || 1)) * 100)} %`;
  return (
    <TipBox title={d.name}>
      <div><PlayerTag player="P" /> {d.P} ({pct(d.P)})</div>
      <div><PlayerTag player="R" /> {d.R} ({pct(d.R)})</div>
    </TipBox>
  );
}

export default function Analysis({ rows }: { rows: ErlencupRow[] }) {
  const [group, setGroup] = useState<Group>("Type");
  const [scale, setScale] = useState<"count" | "percent">("count");
  const chart = useMemo(() => {
    const groups = new Map<string, { name: string; P: number; R: number }>();
    for (const row of rows) {
      const name = String(row[group] ?? "");
      if (!name) continue;
      const entry = groups.get(name) ?? { name, P: 0, R: 0 };
      if (row.Win === "P" || row.Win === "R") entry[row.Win] += row.Winpoint;
      groups.set(name, entry);
    }
    const list = [...groups.values()];
    return group === "Type" || group === "Specials"
      ? list.sort((a, b) => b.P + b.R - a.P - a.R)
      : list.sort((a, b) => a.name.localeCompare(b.name));
  }, [rows, group]);

  return (
    <Card
      title="Punkte im Vergleich"
      hint="Fahre über einen Balken, um die genauen Werte zu sehen."
      action={<div className="flex gap-4 text-sm text-slate-700"><PlayerTag player="P" /><PlayerTag player="R" /></div>}
    >
      <div className="mb-5 flex flex-wrap gap-3">
        <Segmented<Group> label="Gruppieren nach" value={group} options={GROUPS} onChange={setGroup} />
        <Segmented<"count" | "percent"> label="Skala" value={scale} options={[{ id: "count", label: "Punkte" }, { id: "percent", label: "Anteil in %" }]} onChange={setScale} />
      </div>
      <div className="h-96">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chart} stackOffset={scale === "percent" ? "expand" : "none"} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
            <CartesianGrid vertical={false} stroke="#e2e8f0" />
            <XAxis dataKey="name" {...AXIS} minTickGap={8} />
            <YAxis {...AXIS} tickFormatter={v => (scale === "percent" ? `${Math.round(v * 100)}%` : v)} />
            <Tooltip content={<Tip />} cursor={{ fill: "#f1f5f9" }} />
            <Bar dataKey="P" stackId="a" fill={COLORS.P} stroke="#fff" strokeWidth={1} maxBarSize={48} isAnimationActive={false} />
            <Bar dataKey="R" stackId="a" fill={COLORS.R} stroke="#fff" strokeWidth={1} maxBarSize={48} radius={[4, 4, 0, 0]} isAnimationActive={false} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
}
