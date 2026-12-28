import { ReactNode } from "react";
import { COLORS, NAMES, Player } from "./stats";

export function Card({ title, hint, action, children }: { title?: string; hint?: ReactNode; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200 min-w-0">
      {(title || action) && (
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div>
            {title && <h2 className="text-lg font-bold text-slate-900">{title}</h2>}
            {hint && <p className="mt-0.5 text-sm text-slate-600">{hint}</p>}
          </div>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function Segmented<T extends string>({ value, options, onChange, label }: {
  value: T; options: { id: T; label: string }[]; onChange: (v: T) => void; label: string;
}) {
  return (
    <div role="group" aria-label={label} className="inline-flex flex-wrap gap-1 rounded-xl bg-slate-100 p-1">
      {options.map(o => (
        <button
          key={o.id}
          onClick={() => onChange(o.id)}
          aria-pressed={value === o.id}
          className={`cursor-pointer rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
            value === o.id ? "bg-white text-slate-900 shadow-sm" : "text-slate-600 hover:text-slate-900"}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function PlayerTag({ player }: { player: Player }) {
  return (
    <span className="inline-flex items-center gap-2">
      <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: COLORS[player] }} />
      {NAMES[player]}
    </span>
  );
}

/** Geteilter Balken Patrick / Roger. */
export function SplitBar({ p, r }: { p: number; r: number }) {
  return (
    <div className="flex h-3 gap-0.5 overflow-hidden rounded-full" aria-hidden="true">
      <div style={{ flexGrow: p, backgroundColor: COLORS.P }} />
      <div style={{ flexGrow: r, backgroundColor: COLORS.R }} />
    </div>
  );
}

export function TipBox({ title, children }: { title: ReactNode; children: ReactNode }) {
  return (
    <div className="rounded-xl bg-white px-3 py-2 text-sm text-slate-700 shadow-lg ring-1 ring-slate-200">
      <div className="mb-1 font-bold text-slate-900">{title}</div>
      {children}
    </div>
  );
}

export const selectClass =
  "rounded-lg bg-white px-3 py-2 text-sm font-medium text-slate-900 ring-1 ring-slate-300 cursor-pointer";
export const AXIS = { stroke: "#64748b", fontSize: 12, tickLine: false, axisLine: false } as const;
