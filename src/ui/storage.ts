/**
 * Local storage in the browser. It can fail (private mode, blocked storage),
 * so everything is wrapped in try/catch and the app works the same without it.
 */
import { parseStoredSnapshot, type ProgressSnapshot } from '../parser/progress.ts';

const KEY_SNAPSHOT = 'irp:snapshot';
const KEY_LANG = 'irp:lang';

/** The stored snapshot, or null if there is none or it is invalid (validated so a bad value cannot break the app). */
export function loadSnapshot(): ProgressSnapshot | null {
  try {
    const raw = localStorage.getItem(KEY_SNAPSHOT);
    return raw ? parseStoredSnapshot(raw) : null;
  } catch {
    return null;
  }
}

export function saveSnapshot(snapshot: ProgressSnapshot | null): void {
  try {
    if (snapshot) localStorage.setItem(KEY_SNAPSHOT, JSON.stringify(snapshot));
    else localStorage.removeItem(KEY_SNAPSHOT);
  } catch {
    /* no storage: nothing to do */
  }
}

const KEY_MANUAL = 'irp:manual-steps';

/** Steps ticked by hand (step numbers). */
export function loadManual(): Set<number> {
  try {
    const raw = localStorage.getItem(KEY_MANUAL);
    const list = raw ? (JSON.parse(raw) as unknown) : [];
    return new Set(Array.isArray(list) ? list.filter((n): n is number => typeof n === 'number') : []);
  } catch {
    return new Set();
  }
}

export function saveManual(steps: ReadonlySet<number>): void {
  try {
    localStorage.setItem(KEY_MANUAL, JSON.stringify([...steps].sort((a, b) => a - b)));
  } catch {
    /* no storage: nothing to do */
  }
}

export function loadLang(): string | null {
  try {
    return localStorage.getItem(KEY_LANG);
  } catch {
    return null;
  }
}

export function saveLang(lang: string): void {
  try {
    localStorage.setItem(KEY_LANG, lang);
  } catch {
    /* no storage: nothing to do */
  }
}
