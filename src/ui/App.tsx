import { useCallback, useEffect, useMemo, useRef, useState, type DragEvent } from 'react';
import { CHARACTERS, MARKS } from '../data/characters.ts';
import routeJson from '../data/route.json';
import type { RouteData } from '../data/route.ts';
import { unlockedByTicks } from '../engine/route.ts';
import {
  countHardMarks,
  countTaintedUnlocked,
  emptySnapshot,
  snapshotFromFile,
  withUnlocked,
  type MarkLevel,
  type ProgressSnapshot,
} from '../parser/progress.ts';
import { SaveParseError, type GameVersion, type SaveParseErrorCode } from '../parser/save.ts';
import { STRINGS, detectLang, type Lang, type Strings } from './i18n.ts';
import { Collection } from './Collection.tsx';
import { RouteView } from './RouteView.tsx';
import { loadLang, loadManual, loadSnapshot, saveLang, saveManual, saveSnapshot } from './storage.ts';
import { UnlockSearch, useWiki, WikiAttribution } from './wiki-ui.tsx';

/** Real saves are ~15 KB; anything far bigger is not a save and is rejected before reading it. */
const MAX_SAVE_BYTES = 5 * 1024 * 1024;

type UploadError = SaveParseErrorCode | 'too-large' | 'unknown';

export function App() {
  const [lang, setLang] = useState<Lang>(() => detectLang(loadLang()));
  const [snapshot, setSnapshot] = useState<ProgressSnapshot | null>(() => loadSnapshot());
  const [manual, setManual] = useState<ReadonlySet<number>>(() => loadManual());
  // The error is stored as a code so it follows language changes.
  const [error, setError] = useState<UploadError | null>(null);
  const t = STRINGS[lang];

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const toggleStep = (n: number) => {
    setManual((prev) => {
      const next = new Set(prev);
      if (next.has(n)) next.delete(n);
      else next.add(n);
      saveManual(next);
      return next;
    });
  };

  const changeLang = (next: Lang) => {
    setLang(next);
    saveLang(next);
  };

  const handleFile = useCallback(async (file: File) => {
    setError(null);
    if (file.size > MAX_SAVE_BYTES) {
      setError('too-large');
      return;
    }
    try {
      const snap = snapshotFromFile(new Uint8Array(await file.arrayBuffer()));
      setSnapshot(snap);
      saveSnapshot(snap);
    } catch (e) {
      setError(e instanceof SaveParseError ? e.code : 'unknown');
    }
  }, []);

  /** Plan without a save: a fresh game with nothing unlocked. */
  const startFresh = (version: GameVersion) => {
    const snap = emptySnapshot(version);
    setError(null);
    setSnapshot(snap);
    saveSnapshot(snap);
  };

  /** "Forget this save": also drops the manual ticks, which belong to that save. */
  const clear = () => {
    setSnapshot(null);
    saveSnapshot(null);
    setManual(new Set());
    saveManual(new Set());
    setError(null);
  };

  return (
    <div className="page">
      <header className="top">
        <div>
          <h1>Isaac Route Planner</h1>
          <p className="muted">{t.tagline}</p>
        </div>
        <div className="lang" role="group" aria-label={t.languageLabel}>
          {(['en', 'es'] as const).map((l) => (
            <button
              key={l}
              className={l === lang ? 'active' : ''}
              aria-pressed={l === lang}
              lang={l}
              onClick={() => changeLang(l)}
            >
              {l.toUpperCase()}
            </button>
          ))}
        </div>
      </header>

      {!snapshot && <Upload t={t} onFile={handleFile} onStartFresh={startFresh} />}
      {error && (
        <p className="error" role="alert">
          {errorMessage(error, t)}
        </p>
      )}
      {snapshot && (
        <Dashboard
          lang={lang}
          t={t}
          snapshot={snapshot}
          manual={manual}
          onToggle={toggleStep}
          onFile={handleFile}
          onClear={clear}
        />
      )}

      <footer className="muted small">
        <p>{t.footer}</p>
        <p>
          <WikiAttribution t={t} />
        </p>
        <p>
          <a href="https://github.com/carlosm/isaac-route-planner" target="_blank" rel="noreferrer">
            {t.sourceCode}
          </a>
        </p>
      </footer>
    </div>
  );
}

function errorMessage(code: UploadError, t: Strings): string {
  switch (code) {
    case 'not-isaac-save':
      return t.errorNotSave;
    case 'unsupported-version':
      return t.errorVersion;
    case 'truncated':
      return t.errorTruncated;
    case 'too-large':
      return t.errorTooLarge;
    default:
      return t.errorUnknown;
  }
}

/** Hidden file input + the props a drop target needs. */
function useSaveFilePicker(onFile: (f: File) => void) {
  const input = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const dropProps = {
    onDragOver: (e: DragEvent) => {
      e.preventDefault();
      setDragging(true);
    },
    // Ignore leaving towards a child element (it would make the highlight flicker).
    onDragLeave: (e: DragEvent) => {
      if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDragging(false);
    },
    onDrop: (e: DragEvent) => {
      e.preventDefault();
      setDragging(false);
      const file = e.dataTransfer.files[0];
      if (file) onFile(file);
    },
  };
  const fileInput = (
    <input
      ref={input}
      type="file"
      accept=".dat"
      hidden
      onChange={(e) => {
        const file = e.target.files?.[0];
        if (file) onFile(file);
        e.target.value = '';
      }}
    />
  );
  return { open: () => input.current?.click(), dragging, dropProps, fileInput };
}

function Upload({
  t,
  onFile,
  onStartFresh,
}: {
  t: Strings;
  onFile: (f: File) => void;
  onStartFresh: (version: GameVersion) => void;
}) {
  const picker = useSaveFilePicker(onFile);
  const [version, setVersion] = useState<GameVersion>('repentance+');
  return (
    <section>
      <div className={`drop ${picker.dragging ? 'dragging' : ''}`} {...picker.dropProps}>
        <p className="drop-title">{t.dropTitle}</p>
        <p className="muted">{t.dropOr}</p>
        <button className="primary" onClick={picker.open}>
          {t.dropButton}
        </button>
        {picker.fileInput}
        <p className="muted small">{t.privacy}</p>
      </div>

      <div className="fresh">
        <p>
          <strong>{t.noSaveTitle}</strong> <span className="muted">{t.noSaveHint}</span>
        </p>
        <div className="fresh-actions">
          <label className="small">
            {t.gameVersion}{' '}
            <select value={version} onChange={(e) => setVersion(e.target.value as GameVersion)}>
              <option value="repentance+">Repentance+</option>
              <option value="repentance">Repentance</option>
            </select>
          </label>
          <button onClick={() => onStartFresh(version)}>{t.startFresh}</button>
        </div>
      </div>

      <details className="where">
        <summary>{t.whereIsMySave}</summary>
        <dl>
          <dt>{t.whereSteam}</dt>
          <dd>
            <code>C:\Program Files (x86)\Steam\userdata\&lt;id&gt;\250900\remote\rep+persistentgamedata1.dat</code>
          </dd>
          <dt>{t.whereNonSteam}</dt>
          <dd>
            <code>Documents\My Games\Binding of Isaac Repentance+\persistentgamedata1.dat</code>
          </dd>
          <dt>{t.whereLinux}</dt>
          <dd>
            <code>~/.local/share/Steam/userdata/&lt;id&gt;/250900/remote/</code>
          </dd>
        </dl>
        <p className="muted small">{t.whereNote}</p>
      </details>
    </section>
  );
}

function Dashboard({
  lang,
  t,
  snapshot,
  manual,
  onToggle,
  onFile,
  onClear,
}: {
  lang: Lang;
  t: Strings;
  snapshot: ProgressSnapshot;
  manual: ReadonlySet<number>;
  onToggle: (n: number) => void;
  onFile: (f: File) => void;
  onClear: () => void;
}) {
  const picker = useSaveFilePicker(onFile);
  const hard = useMemo(() => snapshot.characters.reduce((n, c) => n + countHardMarks(c), 0), [snapshot]);
  const taintedUnlocked = countTaintedUnlocked(snapshot);
  const wiki = useWiki();
  // Steps ticked by hand count as unlocked for the search and its unlock chains.
  const effective = useMemo(
    () => withUnlocked(snapshot, unlockedByTicks(routeJson as RouteData, manual)),
    [snapshot, manual],
  );
  const simulated = snapshot.simulated === true;

  return (
    // A new save can be dropped anywhere on the dashboard.
    <section className={picker.dragging ? 'dashboard dragging' : 'dashboard'} {...picker.dropProps}>
      <div className="toolbar">
        <button onClick={picker.open}>{t.uploadUpdated}</button>
        <span className="tag">
          {t.version}: {snapshot.gameVersion === 'repentance+' ? 'Repentance+' : 'Repentance'}
        </span>
        <span className="muted small">{snapshot.gameVersion === 'repentance+' ? t.repPlusNote : t.repNote}</span>
        {picker.fileInput}
      </div>

      {simulated && <p className="notice">{t.simulatedNote}</p>}

      <UnlockSearch t={t} wiki={wiki} snapshot={effective} />

      {!simulated && (
      <div className="stats">
        <Stat label={t.achievements} value={snapshot.achievements.unlocked.length} total={snapshot.achievements.total} />
        <Stat label={t.hardMarks} value={hard} total={CHARACTERS.length * MARKS.length} />
        <Stat label={t.challenges} value={snapshot.challenges.completed.length} total={snapshot.challenges.total} />
        <Stat label={t.items} value={snapshot.collectibles.touched.length} total={snapshot.collectibles.total} />
        <Stat label={t.taintedUnlocked} value={taintedUnlocked} total={17} />
      </div>
      )}

      <RouteView lang={lang} t={t} snapshot={snapshot} manual={manual} onToggle={onToggle} wiki={wiki.ctx} />

      {!simulated && <Collection t={t} snapshot={snapshot} wiki={wiki.ctx} />}

      {!simulated && (
      <details className="section">
        <summary>
          <span className="section-title">{t.marksTitle}</span>{' '}
          <span className="muted small">
            {hard}/{CHARACTERS.length * MARKS.length}
          </span>
        </summary>
        <MarksGrid t={t} snapshot={snapshot} tainted={false} />
        <MarksGrid t={t} snapshot={snapshot} tainted={true} />
        <div className="legend small">
          <span className="cell h">H</span> {t.legendHard}
          <span className="cell n">N</span> {t.legendNormal}
          <span className="cell o" /> {t.legendNone}
        </div>
      </details>
      )}

      <div className="actions">
        <button onClick={picker.open}>{t.loadAnother}</button>
        <button className="ghost" onClick={onClear}>
          {simulated ? t.clearSimulation : t.clear}
        </button>
      </div>
    </section>
  );
}

function Stat({ label, value, total }: { label: string; value: number; total: number }) {
  return (
    <div className="stat">
      <div className="stat-label">{label}</div>
      <div className="stat-value">
        {value}
        <span className="muted"> / {total}</span>
      </div>
      <progress className="bar" value={value} max={Math.max(total, 1)} aria-label={label} />
    </div>
  );
}

const CELL_CLASS: Record<MarkLevel, string> = { 0: 'o', 1: 'n', 2: 'h' };
const CELL_LETTER: Record<MarkLevel, string> = { 0: '', 1: 'N', 2: 'H' };

function MarksGrid({ t, snapshot, tainted }: { t: Strings; snapshot: ProgressSnapshot; tainted: boolean }) {
  const rows = CHARACTERS.map((c, i) => ({ c, p: snapshot.characters[i]! })).filter(({ c }) => c.tainted === tainted);
  return (
    <div className="grid-wrap">
      <h3>
        {t.marksTitle} · {tainted ? t.tainted : t.regular}
      </h3>
      <div className="scroll">
        <table className="marks">
          <thead>
            <tr>
              <th />
              {MARKS.map((m) => (
                <th key={m.id} title={m.name}>
                  <span className="vertical">{m.name}</span>
                </th>
              ))}
              <th>{t.legendHard}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ c, p }) => (
              <tr key={c.id} className={p.unlocked === false ? 'locked' : ''}>
                <th scope="row">
                  {c.name}
                  {p.unlocked === false && <span className="muted small"> · {t.locked}</span>}
                </th>
                {MARKS.map((m) => {
                  const level = p.marks[m.id] ?? 0;
                  const label = `${c.name} — ${m.name}: ${t.markLevel[level]}`;
                  return (
                    <td key={m.id}>
                      <span className={`cell ${CELL_CLASS[level]}`} title={label} role="img" aria-label={label}>
                        {CELL_LETTER[level]}
                      </span>
                    </td>
                  );
                })}
                <td className="hard-count">{countHardMarks(p)}/12</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
