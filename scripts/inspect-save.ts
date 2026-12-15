/**
 * Prints a save summary in the terminal.
 * Usage: npm run inspect -- path/to/persistentgamedata1.dat
 */
import { readFileSync } from 'node:fs';
import { CHARACTERS, MARKS } from '../src/data/characters.ts';
import type { RouteData } from '../src/data/route.ts';
import { evaluateRoute } from '../src/engine/route.ts';
import { countHardMarks, snapshotFromFile } from '../src/parser/progress.ts';

const file = process.argv[2];
if (!file) {
  console.error('Usage: npm run inspect -- <persistentgamedata.dat>');
  process.exit(1);
}

const snap = snapshotFromFile(readFileSync(file));
const pct = (a: number, b: number) => `${a}/${b} (${((a / b) * 100).toFixed(1)}%)`;

console.log(`Version:      ${snap.gameVersion}`);
console.log(`Achievements: ${pct(snap.achievements.unlocked.length, snap.achievements.total)}`);
console.log(`Challenges:   ${pct(snap.challenges.completed.length, snap.challenges.total)}`);
console.log(`Items:        ${pct(snap.collectibles.touched.length, snap.collectibles.total)}`);
console.log('');
console.log(`${''.padEnd(18)} ${MARKS.map((m) => m.id.slice(0, 3).padEnd(3)).join(' ')}  Hard`);
const symbol = ['·', 'N', 'H'];
let totalHard = 0;
snap.characters.forEach((c, i) => {
  const hard = countHardMarks(c);
  totalHard += hard;
  const lock = c.unlocked === false ? ' (locked)' : '';
  const row = MARKS.map((m) => ` ${symbol[c.marks[m.id]!]} `).join(' ');
  console.log(`${CHARACTERS[i]!.name.padEnd(18)} ${row}  ${String(hard).padStart(2)}/12${lock}`);
});
console.log(`\nHard marks: ${totalHard}/408`);

const route = JSON.parse(readFileSync(new URL('../src/data/route.json', import.meta.url), 'utf8')) as RouteData;
const state = evaluateRoute(route, snap);
console.log(`\nRoute "${route.source.title}": ${state.done}/${state.total} steps done`);
console.log('Next steps:');
for (const s of state.next) {
  const partial = s.status === 'partial' ? ' (partly done)' : '';
  console.log(`  ${s.step.n}. ${s.step.route}${partial} — ${s.step.rewards.map((r) => r.name).join(', ')}`);
}
if (state.blocked.length) {
  console.log(`Skipped (character locked): ${state.blocked.map((s) => `#${s.step.n} ${s.blockedBy}`).join(' · ')}`);
}
