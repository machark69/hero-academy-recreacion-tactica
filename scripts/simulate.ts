// Simulaciones IA vs IA en paralelo (worker_threads).
// Uso: npm run simulate -- --games 512 --diff medium --workers 4 --maxTurns 240 --report docs/BALANCE.md
import { writeFileSync } from 'node:fs';
import { cpus } from 'node:os';
import { fileURLToPath } from 'node:url';
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads';
import { applyAction, FACTIONS, MAPS, newGame, type PlayerId } from '../src/engine';
import { planTurn, type Difficulty } from '../src/ai/ai';

interface Job {
  id: number;
  factions: [string, string];
  mapId: string;
  seed: number;
  first: PlayerId;
  diffs: [Difficulty, Difficulty];
  maxTurns: number;
}

interface Result {
  id: number;
  factions: [string, string];
  mapId: string;
  first: PlayerId;
  winner: PlayerId | null;
  reason: string | null;
  turns: number;
  ms: number;
  error?: string;
  idleStreak: number;
}

function play(j: Job): Result {
  const t0 = Date.now();
  let s = newGame({ factions: j.factions, mapId: j.mapId, seed: j.seed, first: j.first });
  let idle = 0;
  let maxIdle = 0;
  try {
    while (s.winner === null && s.turn <= j.maxTurns) {
      const plan = planTurn(s, j.diffs[s.current], j.seed + s.turn);
      if (plan.length <= 1) idle++;
      else idle = 0;
      maxIdle = Math.max(maxIdle, idle);
      for (const a of plan) {
        s = applyAction(s, a).state; // con validación: la IA nunca debe proponer acciones ilegales
        if (s.winner !== null) break;
      }
    }
  } catch (e) {
    return { id: j.id, factions: j.factions, mapId: j.mapId, first: j.first, winner: null, reason: null, turns: s.turn, ms: Date.now() - t0, error: String(e), idleStreak: maxIdle };
  }
  return { id: j.id, factions: j.factions, mapId: j.mapId, first: j.first, winner: s.winner, reason: s.winReason, turns: s.turn, ms: Date.now() - t0, idleStreak: maxIdle };
}

function arg(name: string, def: string): string {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? process.argv[i + 1] : def;
}

if (!isMainThread) {
  const jobs = workerData as Job[];
  for (const j of jobs) parentPort!.postMessage(play(j));
} else {
  const games = Number(arg('games', '512'));
  const diffArg = arg('diff', 'medium');
  const diffs = (diffArg.includes(',') ? diffArg.split(',') : [diffArg, diffArg]) as [Difficulty, Difficulty];
  const workers = Number(arg('workers', String(Math.max(1, cpus().length))));
  const maxTurns = Number(arg('maxTurns', '240'));
  const report = arg('report', '');
  const seedBase = Number(arg('seed', '1000'));
  const ids = FACTIONS.map((f) => f.id);
  const pairs: [string, string][] = [];
  for (const a of ids) for (const b of ids) pairs.push([a, b]);
  const jobs: Job[] = [];
  for (let i = 0; i < games; i++) {
    const pair = pairs[i % pairs.length];
    const round = Math.floor(i / pairs.length);
    jobs.push({
      id: i, factions: pair, mapId: MAPS[(i + round) % MAPS.length].id, seed: seedBase + i * 7919,
      first: (round % 2) as PlayerId, diffs, maxTurns,
    });
  }
  const results: Result[] = [];
  const t0 = Date.now();
  const chunks: Job[][] = Array.from({ length: workers }, () => []);
  jobs.forEach((j, i) => chunks[i % workers].push(j));
  await Promise.all(
    chunks.map(
      (chunk) =>
        new Promise<void>((resolve, reject) => {
          const w = new Worker(fileURLToPath(import.meta.url), { workerData: chunk, execArgv: ['--import', 'tsx'] });
          w.on('message', (r: Result) => {
            results.push(r);
            if (results.length % 50 === 0) process.stderr.write(`  ${results.length}/${games} partidas…\n`);
          });
          w.on('error', reject);
          w.on('exit', () => resolve());
        }),
    ),
  );
  const secs = (Date.now() - t0) / 1000;
  const errors = results.filter((r) => r.error);
  const draws = results.filter((r) => !r.error && r.winner === null);
  const name = (id: string) => FACTIONS.find((f) => f.id === id)!.name;
  const lines: string[] = [];
  lines.push(`Partidas: ${results.length} · IA: ${diffs.join(' vs ')} · límite ${maxTurns} turnos · ${secs.toFixed(1)} s`);
  lines.push(`Errores: ${errors.length} · Sin terminar (límite de turnos): ${draws.length}`);
  const turns = results.filter((r) => r.winner !== null).map((r) => r.turns);
  turns.sort((a, b) => a - b);
  lines.push(`Turnos por partida: media ${(turns.reduce((a, b) => a + b, 0) / Math.max(1, turns.length)).toFixed(1)} · mediana ${turns[Math.floor(turns.length / 2)] ?? '-'} · máx ${turns[turns.length - 1] ?? '-'}`);
  const byReason = { crystals: results.filter((r) => r.reason === 'crystals').length, units: results.filter((r) => r.reason === 'units').length };
  lines.push(`Victorias por cristales: ${byReason.crystals} · por eliminación: ${byReason.units}`);
  const decided = results.filter((r) => r.winner !== null);
  const firstWins = decided.filter((r) => r.winner === r.first).length;
  lines.push(`Gana quien empieza: ${((100 * firstWins) / Math.max(1, decided.length)).toFixed(1)} %`);
  if (diffs[0] !== diffs[1]) {
    const p0 = decided.filter((r) => r.winner === 0).length;
    lines.push(`Gana J1 (${diffs[0]}) contra J2 (${diffs[1]}): ${((100 * p0) / Math.max(1, decided.length)).toFixed(1)} %`);
  }
  lines.push(`Máxima racha de turnos sin acciones: ${Math.max(0, ...results.map((r) => r.idleStreak))}`);
  lines.push('');
  lines.push('| Facción | Partidas (sin espejo) | Victorias | % victorias |');
  lines.push('|---|---|---|---|');
  const pct: Record<string, number> = {};
  for (const f of ids) {
    const rs = results.filter((r) => r.factions[0] !== r.factions[1] && r.factions.includes(f) && !r.error);
    const wins = rs.filter((r) => r.winner !== null && r.factions[r.winner] === f).length;
    const draws2 = rs.filter((r) => r.winner === null).length;
    pct[f] = (100 * (wins + draws2 / 2)) / Math.max(1, rs.length);
    lines.push(`| ${name(f)} | ${rs.length} | ${wins} | ${pct[f].toFixed(1)} % |`);
  }
  lines.push('');
  lines.push('Enfrentamientos (fila contra columna, % de victorias de la fila):');
  lines.push('');
  lines.push(`| | ${ids.map(name).join(' | ')} |`);
  lines.push(`|---|${ids.map(() => '---').join('|')}|`);
  for (const a of ids) {
    const cells = ids.map((b) => {
      if (a === b) return '—';
      const rs = results.filter((r) => (r.factions[0] === a && r.factions[1] === b) || (r.factions[0] === b && r.factions[1] === a));
      const w = rs.filter((r) => r.winner !== null && r.factions[r.winner] === a).length + rs.filter((r) => r.winner === null).length / 2;
      return `${((100 * w) / Math.max(1, rs.length)).toFixed(0)} %`;
    });
    lines.push(`| ${name(a)} | ${cells.join(' | ')} |`);
  }
  if (errors.length) {
    lines.push('');
    lines.push('Errores:');
    for (const e of errors.slice(0, 5)) lines.push(`- partida ${e.id}: ${e.error}`);
  }
  const text = lines.join('\n');
  console.log(text);
  const balanced = ids.every((f) => pct[f] >= 40 && pct[f] <= 60);
  console.log(`\nBALANCE ${balanced ? 'OK' : 'FUERA DE RANGO'} (cada facción entre el 40 y el 60 %; los cruces, a mano en la tabla)`);
  if (report) writeFileSync(report, text + '\n');
}
