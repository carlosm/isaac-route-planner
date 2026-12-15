import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { CHARACTERS } from '../data/characters.ts';
import routeJson from '../data/route.json';
import type { RouteData } from '../data/route.ts';
import { buildSnapshot, emptySnapshot, snapshotFromFile } from '../parser/progress.ts';
import { parseSave } from '../parser/save.ts';
import { buildFakeSave } from '../parser/testing.ts';
import { evaluateRoute, unlockedByTicks } from './route.ts';

const route = routeJson as RouteData;
const steps = route.sections.flatMap((s) => s.steps);

/** Synthetic save with those achievements unlocked. */
function snapshotWith(achievements: number[], header = 'ISAACNGSAVE10R') {
  const bytes: Record<number, number> = {};
  for (const a of achievements) bytes[a] = 1;
  return buildSnapshot(parseSave(buildFakeSave({ header, bytes: { 1: bytes } })));
}

describe('route.json', () => {
  it('has the 274 steps in order', () => {
    expect(steps.map((s) => s.n)).toEqual(Array.from({ length: 274 }, (_, i) => i + 1));
  });

  it('every reward has an achievement except the known exceptions', () => {
    const missing = steps.flatMap((s) => s.rewards.filter((r) => r.achievements.length === 0).map((r) => r.name));
    expect(missing).toEqual(['The Forgotten Quest']);
    const ids = steps.flatMap((s) => s.rewards.flatMap((r) => r.achievements));
    expect(ids.every((id) => id >= 1 && id <= 641)).toBe(true);
  });

  it('recognises characters and challenges', () => {
    const s1 = steps[0]!;
    expect(s1.kind).toBe('character');
    expect(CHARACTERS[s1.character!]!.id).toBe('isaac');
    const s2 = steps[1]!;
    expect(s2.kind).toBe('challenge');
    expect(s2.challenge).toBe(2);
  });
});

describe('evaluateRoute', () => {
  it('with an empty save the first step is step 1', () => {
    const state = evaluateRoute(route, snapshotWith([]));
    expect(state.done).toBe(0);
    expect(state.next.map((s) => s.step.n)).toEqual([1, 2, 3]);
  });

  it('skips steps of locked characters', () => {
    const state = evaluateRoute(route, snapshotWith([]), new Set(), 300);
    expect(state.next.some((s) => s.step.n === 7)).toBe(false); // Azazel is locked
    expect(state.blocked[0]?.blockedBy).toBe('Azazel');
  });

  it('marks a step as done when the save has all its rewards', () => {
    const step3 = steps[2]!;
    const ids = step3.rewards.flatMap((r) => r.achievements);
    const partial = evaluateRoute(route, snapshotWith(ids.slice(0, 1)));
    const full = evaluateRoute(route, snapshotWith(ids));
    const find = (st: ReturnType<typeof evaluateRoute>) => st.sections[0]!.steps[2]!;
    expect(find(partial).status).toBe('partial');
    expect(find(full).status).toBe('done');
    expect(find(full).autoDone).toBe(true);
  });

  it('manual ticks count as done', () => {
    const state = evaluateRoute(route, snapshotWith([]), new Set([1]));
    expect(state.sections[0]!.steps[0]!.status).toBe('done');
    expect(state.next[0]!.step.n).toBe(2);
  });

  it('with every achievement only the final check step is left', () => {
    const all = Array.from({ length: 641 }, (_, i) => i + 1);
    const state = evaluateRoute(route, snapshotWith(all));
    const open = state.sections.flatMap((s) => s.steps).filter((s) => s.status !== 'done');
    expect(open.map((s) => s.step.n)).toEqual([273]);
  });

  it('the Repentance+ panel only shows for Repentance+ saves', () => {
    const titles = (header: string) =>
      evaluateRoute(route, snapshotWith([], header)).sections.flatMap((s) => s.side.map((p) => p.panel.title));
    expect(titles('ISAACNGSAVE10R')).toContain('Repentance+');
    expect(titles('ISAACNGSAVE09R')).not.toContain('Repentance+');
  });

  it('a manual tick on a locked character is done, not blocked', () => {
    // Step 7 is Azazel's; Azazel is locked in an empty save.
    const ticked = evaluateRoute(route, snapshotWith([]), new Set([7]), 300);
    const step7 = ticked.sections.flatMap((s) => s.steps).find((s) => s.step.n === 7)!;
    expect(step7.status).toBe('done');
    expect(step7.blockedBy).toBeNull();
    expect(ticked.blocked.some((s) => s.step.n === 7)).toBe(false);
  });

  it('a fresh game starts at step 1 with only Isaac unlocked', () => {
    const fresh = emptySnapshot('repentance+');
    expect(fresh.simulated).toBe(true);
    expect(fresh.achievements).toEqual({ unlocked: [], total: 641 });
    expect(fresh.characters.filter((c) => c.unlocked)).toHaveLength(1);
    expect(evaluateRoute(route, fresh).next[0]!.step.n).toBe(1);
    expect(emptySnapshot('repentance').achievements.total).toBe(637);
  });

  it('ticking the step that unlocks a character unblocks that character\'s steps', () => {
    // Step 6 unlocks Azazel; step 7 is Azazel → Ultra Greed.
    const fresh = emptySnapshot('repentance+');
    const step7 = (manual: Set<number>) =>
      evaluateRoute(route, fresh, manual, 300).sections.flatMap((s) => s.steps).find((s) => s.step.n === 7)!;
    expect(step7(new Set()).blockedBy).toBe('Azazel');
    expect(step7(new Set([6])).blockedBy).toBeNull();
    expect(unlockedByTicks(route, new Set([6]))).toContain(79);
  });

  it('a challenge step is done when the challenge is completed', () => {
    const challengeStep = steps.find((s) => s.kind === 'challenge')!;
    const snap = buildSnapshot(parseSave(buildFakeSave({ bytes: { 7: { [challengeStep.challenge!]: 1 } } })));
    const state = evaluateRoute(route, snap);
    expect(state.sections.flatMap((s) => s.steps).find((s) => s.step.n === challengeStep.n)!.status).toBe('done');
  });

  it('a progress step is done once its final achievement is unlocked', () => {
    const progressStep = steps.find((s) => s.progressOf.length > 0)!;
    const state = evaluateRoute(route, snapshotWith(progressStep.progressOf));
    expect(state.sections.flatMap((s) => s.steps).find((s) => s.step.n === progressStep.n)!.status).toBe('done');
  });

  it('step 48 checks "Something Wicked This Way Comes+!" (347), not the version without "+" (346)', () => {
    const step48 = steps.find((s) => s.n === 48)!;
    expect(step48.rewards.find((r) => r.name === 'Something Wicked This Way Comes+!')!.achievements).toEqual([347]);
  });

  it('every achievement belongs to at most one step, unless it is listed twice on purpose', () => {
    const seen = new Map<number, number[]>();
    for (const s of steps) for (const id of s.rewards.flatMap((r) => r.achievements)) seen.set(id, [...(seen.get(id) ?? []), s.n]);
    const repeated = [...seen].filter(([, ns]) => ns.length > 1);
    expect(repeated).toEqual([]);
  });
});

/** Real saves: every .dat file in tests/fixtures/private/ (git-ignored). Skipped when there are none. */
const PRIVATE_DIR = join(import.meta.dirname, '../../tests/fixtures/private');
const privateSaves = existsSync(PRIVATE_DIR) ? readdirSync(PRIVATE_DIR).filter((f) => f.endsWith('.dat')) : [];
describe.skipIf(privateSaves.length === 0)('route with real saves', () => {
  it.each(privateSaves)('%s: character steps agree with the character marks', (file) => {
    const snap = snapshotFromFile(readFileSync(join(PRIVATE_DIR, file)));
    const state = evaluateRoute(route, snap);
    for (const s of state.sections.flatMap((x) => x.steps)) {
      // If the save says the step is done, every boss with a mark should be done too.
      if (s.autoDone && s.step.kind === 'character') {
        expect(s.bossDone.filter((d) => d === false), `step ${s.step.n}`).toEqual([]);
      }
    }
  });
});
