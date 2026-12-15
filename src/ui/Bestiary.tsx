/**
 * Bestiary tab: headline numbers, ranked bar lists (most killed, killed you most, deadliest, hit you most)
 * and the enemies still missing. Data: the save's bestiary counters + the wiki's enemy list.
 */
import { useMemo } from 'react';
import { bestiaryStats, deadliest, topBy, type EnemyStats } from '../engine/bestiary.ts';
import type { ProgressSnapshot } from '../parser/progress.ts';
import type { Strings } from './i18n.ts';
import { HoverCard, WikiLink, type WikiContext } from './wiki-ui.tsx';

const MIN_ENCOUNTERS = 20;

export function BestiaryTab({ t, snapshot, wiki }: { t: Strings; snapshot: ProgressSnapshot; wiki: WikiContext | null }) {
  const stats = useMemo(() => bestiaryStats(snapshot, wiki?.wiki ?? null), [snapshot, wiki]);
  if (!snapshot.bestiary) return <p className="notice">{t.bestiaryReupload}</p>;
  if (!stats || !wiki) return <p className="muted small">{t.searchLoading}</p>;

  const fmt = (n: number) => n.toLocaleString();
  const pct = (x: number) => `${(x * 100).toFixed(x < 0.1 ? 1 : 0)}%`;
  const deadly = deadliest(stats.rows, MIN_ENCOUNTERS);

  return (
    <div className="bestiary">
      <div className="stats">
        <Tile label={t.bestiaryEncountered} value={`${fmt(stats.totals.encountered)} / ${fmt(stats.wikiTotal)}`} />
        <Tile label={t.bestiaryKills} value={fmt(stats.totals.kills)} />
        <Tile label={t.bestiaryHits} value={fmt(stats.totals.hits)} />
        <Tile label={t.bestiaryDeaths} value={fmt(stats.totals.deaths)} />
      </div>

      <div className="chart-grid">
        <BarList
          t={t}
          title={t.chartMostKilled}
          rows={topBy(stats.rows, 'kills').map((r) => ({ row: r, value: r.kills, label: fmt(r.kills) }))}
        />
        <BarList
          t={t}
          title={t.chartKilledYou}
          rows={topBy(stats.rows, 'killedBy').map((r) => ({ row: r, value: r.killedBy, label: fmt(r.killedBy) }))}
        />
        <BarList
          t={t}
          title={t.chartDeadliest}
          subtitle={t.chartDeadliestNote.replace('{n}', String(MIN_ENCOUNTERS))}
          rows={deadly.map((r) => ({ row: r, value: r.rate, label: pct(r.rate) }))}
        />
        <BarList
          t={t}
          title={t.chartHitYou}
          rows={topBy(stats.rows, 'hitBy').map((r) => ({ row: r, value: r.hitBy, label: fmt(r.hitBy) }))}
        />
      </div>

      <h4>{t.bestiaryMissingTitle}</h4>
      <p className="muted small">{t.bestiaryMissingNote}</p>
      <div className="chart-grid">
        <EnemyList
          t={t}
          title={`${t.bestiaryNeverMet} (${stats.neverEncountered.length})`}
          items={stats.neverEncountered.map((e) => ({ key: e.key, name: e.name, kind: e.kind, row: null, enemy: e }))}
        />
        <EnemyList
          t={t}
          title={`${t.bestiaryNeverKilled} (${stats.neverKilled.length})`}
          items={stats.neverKilled.map((r) => ({ key: r.key, name: r.name, kind: r.enemy?.kind ?? null, row: r, enemy: r.enemy }))}
        />
      </div>
    </div>
  );
}

function Tile({ label, value }: { label: string; value: string }) {
  return (
    <div className="stat">
      <div className="stat-label">{label}</div>
      <div className="stat-value">{value}</div>
    </div>
  );
}

/** Ranked horizontal bars, one hue, value as text; hovering a row shows the enemy's full counters. */
function BarList({
  t,
  title,
  subtitle,
  rows,
}: {
  t: Strings;
  title: string;
  subtitle?: string;
  rows: { row: EnemyStats; value: number; label: string }[];
}) {
  const max = Math.max(...rows.map((r) => r.value), 0);
  return (
    <section className="barlist" aria-label={title}>
      <h5>{title}</h5>
      {subtitle && <p className="muted small">{subtitle}</p>}
      {rows.length === 0 ? (
        <p className="muted small">—</p>
      ) : (
        <ol>
          {rows.map(({ row, value, label }) => (
            <li key={row.key}>
              <HoverCard
                className="barrow"
                label={
                  <>
                    <span className="bar-name">
                      {row.name}
                      {/* Bosses can share a name with characters ("Isaac", "???"): say what they are. */}
                      {row.enemy && row.enemy.kind !== 'monster' && (
                        <span className="muted small"> · {t.enemyKind[row.enemy.kind]}</span>
                      )}
                    </span>
                    <span className="bar-track" aria-hidden>
                      <span className="bar-fill" style={{ width: `${max ? (value / max) * 100 : 0}%` }} />
                    </span>
                    <span className="bar-value">{label}</span>
                  </>
                }
                card={() => <EnemyCard t={t} row={row} />}
              />
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

function EnemyCard({
  t,
  row,
  enemy = row?.enemy ?? null,
  name = row?.name ?? '',
}: {
  t: Strings;
  row: EnemyStats | null;
  enemy?: EnemyStats['enemy'];
  name?: string;
}) {
  return (
    <>
      <span className="wtip-head">
        <strong>{enemy?.name ?? name}</strong>
        {enemy && <span className="muted">{t.enemyKind[enemy.kind]}</span>}
      </span>
      {enemy?.behavior && <span className="wtip-desc">{enemy.behavior}</span>}
      {row && (
        <span className="wtip-how">
          {t.bestiaryEncountered}: {row.encountered.toLocaleString()} · {t.bestiaryKills}: {row.kills.toLocaleString()} ·{' '}
          {t.bestiaryHits}: {row.hitBy.toLocaleString()} · {t.bestiaryDeaths}: {row.killedBy.toLocaleString()}
        </span>
      )}
      {enemy && <WikiLink t={t} page={enemy.page} />}
    </>
  );
}

function EnemyList({
  t,
  title,
  items,
}: {
  t: Strings;
  title: string;
  items: { key: string; name: string; kind: string | null; row: EnemyStats | null; enemy: EnemyStats['enemy'] }[];
}) {
  return (
    <section className="barlist">
      <h5>{title}</h5>
      {items.length === 0 ? (
        <p className="ok-text">✓ {t.nothingMissing}</p>
      ) : (
        <ul className="plain-list">
          {items.map((it) => (
            <li key={it.key}>
              <HoverCard
                label={<span>{it.name}</span>}
                card={() => <EnemyCard t={t} row={it.row} enemy={it.enemy} name={it.name} />}
              />{' '}
              {it.kind && <span className="muted small">{t.enemyKind[it.kind as keyof Strings['enemyKind']]}</span>}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
