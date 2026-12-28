import { ErlencupRow, SheetDay, Sheets } from "./types";

type Player = "P" | "R";
const PLAYERS: { id: Player; name: string }[] = [
  { id: "P", name: "Patrick" },
  { id: "R", name: "Roger" },
];
const INK = "#1e3a8a";

/** Ein Strichbündel; bei `crossed` ist der letzte Strich der Querstrich. */
function Strokes({ count, crossed }: { count: number; crossed: boolean }) {
  const upright = crossed ? count - 1 : count;
  const width = upright * 6 + 6;
  return (
    <svg width={width * 0.8} height={17.6} viewBox={`0 0 ${width} 22`} stroke={INK} strokeWidth={2} strokeLinecap="round" aria-hidden="true">
      {Array.from({ length: upright }, (_, i) => (
        <line key={i} x1={7 + i * 6} y1={3} x2={5 + i * 6} y2={19} />
      ))}
      {crossed && <line x1={1} y1={14} x2={width - 1} y2={8} />}
    </svg>
  );
}

function Total({ points }: { points: number }) {
  const fives = Math.floor(points / 5);
  const rest = points % 5;
  return (
    <div className="flex flex-wrap items-center gap-x-1 gap-y-0.5">
      {Array.from({ length: fives }, (_, i) => <Strokes key={i} count={5} crossed />)}
      {rest > 0 && <Strokes count={rest} crossed={false} />}
      <span className="ml-1 font-mono text-xs font-bold">{points}</span>
    </div>
  );
}

function Game({ game, index, player, day }: { game: ErlencupRow; index: number; player: Player; day?: SheetDay }) {
  const target = game.Type === "First" ? 3 : 5;
  if (game.Win === player) {
    return <span role="img" aria-label={`${target} Sätze, Sieg`}><Strokes count={target} crossed /></span>;
  }
  // Die Sätze des Verlierers stehen nicht in der DB, nur auf dem Blatt.
  const other = player === "P" ? "R" : "P";
  const sheetAgrees = day && index < 2 && day[other][index] > day[player][index];
  const lost = game.Specials === "?" ? 0 : sheetAgrees ? day[player][index] : undefined;
  if (lost === undefined) {
    return <span className="text-neutral-400" title="Sätze nicht erfasst">–</span>;
  }
  if (lost === 0) {
    return <span className="text-sm font-bold" style={{ color: INK }} title="Zu null">?</span>;
  }
  return <span role="img" aria-label={`${lost} Sätze`}><Strokes count={lost} crossed={false} /></span>;
}

function Cell({ rows, player, day }: { rows: ErlencupRow[]; player: Player; day?: SheetDay }) {
  const games = rows.filter(r => r.Type !== "Bonus");
  // Fehlt das erste Spiel, bleibt seine Spalte leer.
  const slots: (ErlencupRow | null)[] = games[0]?.Type === "First" ? games : [null, ...games];
  const bonus = rows.filter(r => r.Type === "Bonus" && r.Win === player);
  const specials = rows.filter(r => r.Win === player && r.Specials && r.Specials !== "?").map(r => r.Specials);
  return (
    <td className="border border-[#1e3a8a]/60 px-2 py-0.5">
      <div className="flex items-center gap-1">
        {slots.map((game, i) => (
          <span key={i} className={`inline-flex items-center shrink-0 ${i === 0 ? "w-6" : "w-8"}`}>
            {game && <Game game={game} index={i} player={player} day={day} />}
          </span>
        ))}
        {bonus.map((_, i) => (
          <span key={i} title="Bonusspiel" className="inline-flex shrink-0 w-5 h-5 items-center justify-center rounded-full border-[1.5px] text-[11px] font-bold" style={{ borderColor: INK, color: INK }}>B</span>
        ))}
        {specials.length > 0 && (
          <span className="ml-auto pl-2 font-mono text-xs font-bold" style={{ color: INK }}>{specials.join(" ")}</span>
        )}
      </div>
    </td>
  );
}

export default function TallyView({ rows, sheets }: { rows: ErlencupRow[]; sheets: Sheets }) {
  const years = [...new Set(rows.map(r => r.Year))].sort((a, b) => b - a);
  return (
    <div className="space-y-4">
      <p className="text-sm text-slate-600">
        1. Spiel auf 3, 2. Spiel auf 5, B = Bonusspiel, je 1 Punkt. «?» = zu null, «–» = Sätze nicht erfasst.
      </p>
      <div className="grid items-start gap-4 lg:grid-cols-2">
      {years.map(year => {
        const yearRows = rows.filter(r => r.Year === year);
        const dates = [...new Set(yearRows.map(r => r.Date))];
        const sheet = sheets[year];
        const points = (p: Player) => yearRows.reduce((sum, r) => sum + (r.Win === p ? r.Winpoint : 0), 0);
        return (
          <section key={year} className="min-w-0 rounded-2xl bg-white p-3 shadow-sm ring-1 ring-slate-200">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-sm">
                <thead>
                  <tr className="text-left text-base" style={{ color: INK }}>
                    <th className="border border-[#1e3a8a]/60 px-2 py-1">{year}</th>
                    {PLAYERS.map(p => <th key={p.id} className="border border-[#1e3a8a]/60 px-2 py-1 w-[44%]">{p.name}</th>)}
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <th className="border border-[#1e3a8a]/60 px-2 py-1 text-left" style={{ color: INK }}>Total</th>
                    {PLAYERS.map(p => <td key={p.id} className="border border-[#1e3a8a]/60 px-2 py-1"><Total points={points(p.id)} /></td>)}
                  </tr>
                  {dates.map(date => {
                    const day = sheet?.days.find(d => d.date === date);
                    const dayRows = yearRows.filter(r => r.Date === date);
                    return (
                      <tr key={date}>
                        <th className="border border-[#1e3a8a]/60 px-2 py-0.5 text-left font-mono font-medium text-xs whitespace-nowrap" style={{ color: INK }}>{date.replace(/\d{4}$/, "")}</th>
                        {PLAYERS.map(p => <Cell key={p.id} rows={dayRows} player={p.id} day={day} />)}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        );
      })}
      </div>
    </div>
  );
}
