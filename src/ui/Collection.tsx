/**
 * "What's missing": items (a grid like the in-game collection page, "?" for items never picked up),
 * challenges, achievements and a note about the bestiary.
 */
import { useMemo, useState } from 'react';
import { ACHIEVEMENTS, COLLECTIBLES } from '../data/game.ts';
import type { WikiEntity } from '../data/wiki.ts';
import type { ProgressSnapshot } from '../parser/progress.ts';
import type { Strings } from './i18n.ts';
import { BestiaryTab } from './Bestiary.tsx';
import { EntitySummary, HoverCard, WikiLink, WikiTip, type WikiContext } from './wiki-ui.tsx';

type Tab = 'items' | 'challenges' | 'achievements' | 'bestiary';

export function Collection({ t, snapshot, wiki }: { t: Strings; snapshot: ProgressSnapshot; wiki: WikiContext | null }) {
  const [tab, setTab] = useState<Tab>('items');
  const collected = useMemo(() => new Set(snapshot.collectibles.touched), [snapshot]);
  const unlocked = useMemo(() => new Set(snapshot.achievements.unlocked), [snapshot]);
  const completed = useMemo(() => new Set(snapshot.challenges.completed), [snapshot]);

  const tabs: { id: Tab; label: string; count?: string }[] = [
    { id: 'items', label: t.tabItems, count: `${collected.size}/${snapshot.collectibles.total}` },
    { id: 'challenges', label: t.tabChallenges, count: `${completed.size}/${snapshot.challenges.total}` },
    { id: 'achievements', label: t.tabAchievements, count: `${unlocked.size}/${snapshot.achievements.total}` },
    {
      id: 'bestiary',
      label: t.tabBestiary,
      count: snapshot.bestiary ? String(Object.keys(snapshot.bestiary.encountered).length) : undefined,
    },
  ];

  return (
    <details className="section collection">
      <summary>
        <span className="section-title">{t.collectionTitle}</span>
      </summary>
      <div className="tabs" role="tablist">
        {tabs.map((x) => (
          <button
            key={x.id}
            role="tab"
            aria-selected={tab === x.id}
            className={tab === x.id ? 'active' : ''}
            onClick={() => setTab(x.id)}
          >
            {x.label}
            {x.count && <span className="muted small"> {x.count}</span>}
          </button>
        ))}
      </div>
      <div role="tabpanel">
        {tab === 'items' && <ItemsGrid t={t} collected={collected} unlocked={unlocked} wiki={wiki} />}
        {tab === 'challenges' && <ChallengeList t={t} completed={completed} unlocked={unlocked} wiki={wiki} />}
        {tab === 'achievements' && (
          <AchievementList t={t} unlocked={unlocked} total={snapshot.achievements.total} wiki={wiki} />
        )}
        {tab === 'bestiary' && <BestiaryTab t={t} snapshot={snapshot} wiki={wiki} />}
      </div>
    </details>
  );
}

/** collected = picked up at least once; toFind = unlocked but never picked up; toUnlock = still locked. */
type ItemState = 'collected' | 'toFind' | 'toUnlock';
type ItemFilter = 'all' | 'missing' | 'toFind' | 'toUnlock';
const STATE_MARK: Record<ItemState, string> = { collected: '', toFind: '?', toUnlock: '🔒' };

function ItemsGrid({
  t,
  collected,
  unlocked,
  wiki,
}: {
  t: Strings;
  collected: ReadonlySet<number>;
  unlocked: ReadonlySet<number>;
  wiki: WikiContext | null;
}) {
  const [filter, setFilter] = useState<ItemFilter>('all');
  const [view, setView] = useState<'grid' | 'list'>('grid');
  const byId = useMemo(() => {
    const m = new Map<number, WikiEntity>();
    for (const e of wiki?.wiki.entities ?? []) if (e.kind === 'item') m.set(e.id, e);
    return m;
  }, [wiki]);

  const stateOf = (id: number): ItemState => {
    if (collected.has(id)) return 'collected';
    const unlockedBy = byId.get(id)?.unlockedBy ?? null;
    return unlockedBy === null || unlocked.has(unlockedBy) ? 'toFind' : 'toUnlock';
  };
  const all = COLLECTIBLES.filter((c) => !c.missing).map((c) => ({ ...c, state: stateOf(c.id) }));
  const counts = { collected: 0, toFind: 0, toUnlock: 0 };
  for (const c of all) counts[c.state]++;
  const items = all.filter(
    (c) => filter === 'all' || (filter === 'missing' ? c.state !== 'collected' : c.state === filter),
  );

  const card = (id: number, name: string, state: ItemState) => () => {
    const entity = byId.get(id);
    const how = entity?.unlockedBy != null ? wiki?.wiki.achievements[String(entity.unlockedBy)] : undefined;
    return (
      <>
        {entity ? <EntitySummary t={t} entity={entity} /> : <strong>{name}</strong>}
        <span className={state === 'collected' ? 'ok-text' : 'warn'}>
          #{id} · {t.itemState[state]}
        </span>
        {state === 'toUnlock' && how && (
          <span className="wtip-how">
            <span className="muted">{t.howToUnlock}: </span>
            <strong>{how.name}</strong> — {how.requirement}
          </span>
        )}
        {state === 'toFind' && <span className="wtip-desc muted">{t.toFindHint}</span>}
        <WikiLink t={t} page={entity?.page ?? name} />
      </>
    );
  };

  return (
    <>
      <p className="muted small">{t.itemsHint}</p>
      <p className="legend small">
        <span className="tile-sample have">1</span> {t.itemState.collected}: {counts.collected}
        <span className="tile-sample toFind">?</span> {t.itemState.toFind}: {counts.toFind}
        <span className="tile-sample toUnlock">🔒</span> {t.itemState.toUnlock}: {counts.toUnlock}
      </p>
      <div className="collection-controls">
        <label className="small">
          {t.show}{' '}
          <select value={filter} onChange={(e) => setFilter(e.target.value as ItemFilter)}>
            <option value="all">{t.itemFilter.all}</option>
            <option value="missing">{t.itemFilter.missing}</option>
            <option value="toFind">{t.itemFilter.toFind}</option>
            <option value="toUnlock">{t.itemFilter.toUnlock}</option>
          </select>
        </label>
        <div className="lang" role="group" aria-label={t.tabItems}>
          <button className={view === 'grid' ? 'active' : ''} aria-pressed={view === 'grid'} onClick={() => setView('grid')}>
            {t.viewGrid}
          </button>
          <button className={view === 'list' ? 'active' : ''} aria-pressed={view === 'list'} onClick={() => setView('list')}>
            {t.viewList}
          </button>
        </div>
      </div>
      {items.length === 0 ? (
        <p className="ok-text">✓ {t.nothingMissing}</p>
      ) : view === 'grid' ? (
        // Tiles are not tab stops (700+ of them); keyboard users can use the list view.
        <div className="item-grid">
          {items.map((c) => (
            <HoverCard
              key={c.id}
              className={`tile ${c.state === 'collected' ? 'have' : c.state}`}
              focusable={false}
              label={
                <span aria-label={`${c.name}: ${t.itemState[c.state]}`}>
                  {c.state === 'collected' ? c.id : STATE_MARK[c.state]}
                </span>
              }
              card={card(c.id, c.name, c.state)}
            />
          ))}
        </div>
      ) : (
        <ul className="plain-list">
          {items.map((c) => (
            <li key={c.id}>
              <span className={c.state === 'collected' ? 'ok-text' : 'warn'} aria-hidden>
                {c.state === 'collected' ? '✓' : STATE_MARK[c.state]}
              </span>{' '}
              <HoverCard label={<span>{c.name}</span>} card={card(c.id, c.name, c.state)} />{' '}
              <span className="muted small">
                #{c.id} · {t.itemState[c.state]}
              </span>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function ChallengeList({
  t,
  completed,
  unlocked,
  wiki,
}: {
  t: Strings;
  completed: ReadonlySet<number>;
  unlocked: ReadonlySet<number>;
  wiki: WikiContext | null;
}) {
  if (!wiki) return <p className="muted small">{t.searchLoading}</p>;
  const name = (id: number) => wiki.wiki.achievements[String(id)]?.name ?? `#${id}`;
  return (
    <ul className="plain-list challenges">
      {wiki.wiki.challenges.map((c) => {
        const done = completed.has(c.number);
        const available = c.unlockedBy === null || unlocked.has(c.unlockedBy);
        return (
          <li key={c.number} className={done ? 'done' : ''}>
            <span className={done ? 'ok-text' : 'warn'} aria-hidden>
              {done ? '✓' : '?'}
            </span>{' '}
            <strong>#{c.number}</strong> {c.name}{' '}
            <span className="muted small">
              {done ? t.challengeDone : available ? t.challengeAvailable : t.challengeLocked}
            </span>
            {!done && !available && c.unlockedBy !== null && (
              <span className="small">
                {' '}
                — {t.needs}{' '}
                <WikiTip t={t} ctx={wiki} achievement={c.unlockedBy}>
                  <span>{name(c.unlockedBy)}</span>
                </WikiTip>
              </span>
            )}
            {c.unlocks !== null && (
              <div className="small">
                <span className="muted">{t.unlocks}: </span>
                <WikiTip t={t} ctx={wiki} achievement={c.unlocks}>
                  <span>{name(c.unlocks)}</span>
                </WikiTip>
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

function AchievementList({
  t,
  unlocked,
  total,
  wiki,
}: {
  t: Strings;
  unlocked: ReadonlySet<number>;
  total: number;
  wiki: WikiContext | null;
}) {
  const [filter, setFilter] = useState('');
  const [onlyMissing, setOnlyMissing] = useState(true);
  const q = filter.trim().toLowerCase();
  const list = ACHIEVEMENTS.filter((a) => a.id <= total)
    .filter((a) => !onlyMissing || !unlocked.has(a.id))
    .filter((a) => {
      if (!q) return true;
      const req = wiki?.wiki.achievements[String(a.id)]?.requirement ?? '';
      return a.name.toLowerCase().includes(q) || req.toLowerCase().includes(q);
    });

  return (
    <>
      <div className="collection-controls">
        <input
          type="search"
          className="search-input small-input"
          placeholder={t.filterPlaceholder}
          aria-label={t.filterPlaceholder}
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        />
        <label className="toggle small">
          <input type="checkbox" checked={onlyMissing} onChange={(e) => setOnlyMissing(e.target.checked)} />{' '}
          {t.onlyMissing}
        </label>
      </div>
      {list.length === 0 ? (
        <p className="ok-text">✓ {t.nothingMissing}</p>
      ) : (
        <ul className="plain-list achievements">
          {list.map((a) => {
            const have = unlocked.has(a.id);
            return (
              <li key={a.id}>
                <span className={have ? 'ok-text' : 'warn'} aria-hidden>
                  {have ? '✓' : '?'}
                </span>{' '}
                <WikiTip t={t} ctx={wiki} achievement={a.id}>
                  <span>{a.name}</span>
                </WikiTip>{' '}
                <span className="muted small">
                  #{a.id}
                  {wiki?.wiki.achievements[String(a.id)]?.requirement
                    ? ` · ${wiki.wiki.achievements[String(a.id)]!.requirement}`
                    : ''}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
