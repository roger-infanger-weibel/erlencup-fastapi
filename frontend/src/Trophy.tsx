import { useMemo } from "react";
import { COLORS, FIRST_SEASON, FORECAST_YEAR, leaderOf, NAMES, Player, seasonsOf } from "./stats";
import { ErlencupRow } from "./types";
import { Card, PlayerTag } from "./ui";

const ENGRAVING = "#3b2a05";

function Cup({ wins }: { wins: Record<Player, number> }) {
  const line = (player: Player, y: number) => (
    <g textAnchor="middle" fill={ENGRAVING}>
      <text x="120" y={y} fontSize="15" fontWeight="700">{NAMES[player]}</text>
      {/* Sterne werden kleiner, damit auch viele Siege auf den Pokal passen. */}
      <text x="120" y={y + 17} fontSize={Math.min(15, 122 / Math.max(1, wins[player]))}>{"★".repeat(wins[player])}</text>
    </g>
  );
  return (
    <svg viewBox="0 0 240 262" className="mx-auto w-56" role="img" aria-label={`Pokal: Patrick ${wins.P} Saisonsiege, Roger ${wins.R} Saisonsiege`}>
      <defs>
        <linearGradient id="gold" x1="0" x2="1">
          <stop offset="0" stopColor="#e0a526" /><stop offset="0.4" stopColor="#fbdc7a" /><stop offset="1" stopColor="#dc9f1f" />
        </linearGradient>
      </defs>
      <g fill="none" stroke="#dc9f1f" strokeWidth="10" strokeLinecap="round">
        <path d="M46 40H28c-14 0-16 14-13 28 5 24 22 38 43 42" />
        <path d="M194 40h18c14 0 16 14 13 28-5 24-22 38-43 42" />
      </g>
      <path d="M42 18h156v58c0 54-32 86-78 92-46-6-78-38-78-92z" fill="url(#gold)" />
      <rect x="36" y="10" width="168" height="14" rx="7" fill="#dc9f1f" />
      <path d="M108 166h24l5 38h-34z" fill="url(#gold)" />
      <rect x="84" y="202" width="72" height="13" rx="5" fill="#dc9f1f" />
      <rect x="66" y="215" width="108" height="38" rx="6" fill="#1e293b" />
      <text x="120" y="239" textAnchor="middle" fontSize="14" fontWeight="700" fill="#fbdc7a">Erlencup</text>
      {line("P", 54)}
      {line("R", 98)}
    </svg>
  );
}

/** Ewige Siegerliste, unabhängig vom Jahresfilter. */
export default function Trophy({ data }: { data: ErlencupRow[] }) {
  const years = useMemo(() => {
    const won: Record<Player, number[]> = { P: [], R: [] };
    for (const season of seasonsOf(data).seasons) {
      const winner = leaderOf(season.lead);
      if (winner && season.year >= FIRST_SEASON && season.year < FORECAST_YEAR) won[winner].push(season.year);
    }
    return won;
  }, [data]);

  const side = (player: Player) => (
    <div className="min-w-0">
      <div className="font-medium text-slate-700"><PlayerTag player={player} /></div>
      <div className="mt-1 text-2xl font-bold text-slate-900">{years[player].length} {years[player].length === 1 ? "Saisonsieg" : "Saisonsiege"}</div>
      <ul className="mt-3 grid grid-cols-[repeat(auto-fill,minmax(4.5rem,1fr))] gap-2">
        {years[player].map(year => (
          <li key={year} className="rounded-lg bg-slate-50 px-2 py-1.5 text-center text-sm font-bold whitespace-nowrap text-slate-900" style={{ borderBottom: `3px solid ${COLORS[player]}` }}>
            <span className="text-amber-500" aria-hidden="true">★</span> {year}
          </li>
        ))}
      </ul>
    </div>
  );

  return (
    <Card title="Wanderpokal" hint="Ein Stern pro Saisonsieg, alle Saisons seit 2013.">
      <div className="grid grid-cols-2 items-center gap-5 md:grid-cols-[1fr_auto_1fr] md:gap-8">
        <div className="col-span-2 md:order-2 md:col-span-1"><Cup wins={{ P: years.P.length, R: years.R.length }} /></div>
        <div className="self-start md:order-1 md:self-center">{side("P")}</div>
        <div className="self-start md:order-3 md:self-center">{side("R")}</div>
      </div>
    </Card>
  );
}
