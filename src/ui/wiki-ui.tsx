/**
 * Wiki-powered UI: hover cards for unlockables and the search box with unlock chains.
 * Wiki data is a separate chunk of this site (no request to the wiki itself); it is loaded once
 * when a save is shown.
 */
import { useCallback, useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import routeJson from '../data/route.json';
import type { RouteData } from '../data/route.ts';
import { loadWiki, wikiPageUrl, WIKI_URL, type WikiData, type WikiEntity } from '../data/wiki.ts';
import {
  buildUnlockIndex,
  challengeUnlockedBy,
  entityForAchievement,
  entityStatus,
  isSearchable,
  searchEntities,
  unlockChain,
  unlockKind,
  type UnlockIndex,
} from '../engine/unlock.ts';
import type { ProgressSnapshot } from '../parser/progress.ts';
import type { Strings } from './i18n.ts';

export interface WikiContext {
  wiki: WikiData;
  index: UnlockIndex;
}

export interface WikiState {
  ctx: WikiContext | null;
  failed: boolean;
  retry: () => void;
}

/** Loads the wiki data once and builds the unlock index. `ctx` is null while loading or after a failure. */
export function useWiki(): WikiState {
  const [ctx, setCtx] = useState<WikiContext | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let alive = true;
    setFailed(false);
    loadWiki()
      .then((wiki) => alive && setCtx({ wiki, index: buildUnlockIndex(wiki, routeJson as RouteData) }))
      .catch(() => alive && setFailed(true));
    return () => {
      alive = false;
    };
  }, [attempt]);
  const retry = useCallback(() => setAttempt((n) => n + 1), []);
  return { ctx, failed, retry };
}

interface TipPosition {
  left: number;
  top: number;
  width: number;
  above: boolean;
}

const TIP_WIDTH = 320;
const TIP_MARGIN = 8;

/**
 * Generic hover card: opens on hover, keyboard focus or tap; closes on leave, blur, Escape or a second tap.
 * The card is positioned in the viewport so it never overflows the screen, and stays open while the
 * pointer or focus moves into it (so links inside can be used).
 */
export function HoverCard({
  label,
  card,
  className = 'wtip',
  focusable = true,
}: {
  label: ReactNode;
  card: () => ReactNode;
  className?: string;
  /** False for dense grids, where hundreds of tab stops would get in the way. */
  focusable?: boolean;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const id = useId();
  const [pos, setPos] = useState<TipPosition | null>(null);
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const cancelHide = useCallback(() => {
    if (hideTimer.current) clearTimeout(hideTimer.current);
    hideTimer.current = null;
  }, []);
  const show = useCallback(() => {
    cancelHide();
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const width = Math.min(TIP_WIDTH, window.innerWidth - 2 * TIP_MARGIN);
    const left = Math.min(Math.max(TIP_MARGIN, r.left), window.innerWidth - width - TIP_MARGIN);
    const above = r.bottom + 240 > window.innerHeight && r.top > 240;
    setPos({ left, width, above, top: above ? r.top - 4 : r.bottom + 4 });
  }, [cancelHide]);
  const hide = useCallback(() => {
    cancelHide();
    setPos(null);
  }, [cancelHide]);
  // Small delay so the pointer can travel from the label into the card (to click a link).
  const scheduleHide = useCallback(() => {
    cancelHide();
    hideTimer.current = setTimeout(() => setPos(null), 250);
  }, [cancelHide]);
  useEffect(() => cancelHide, [cancelHide]);

  // Close on scroll/resize: the card is positioned against the viewport.
  useEffect(() => {
    if (!pos) return;
    window.addEventListener('scroll', hide, { passive: true, capture: true });
    window.addEventListener('resize', hide);
    return () => {
      window.removeEventListener('scroll', hide, { capture: true });
      window.removeEventListener('resize', hide);
    };
  }, [pos, hide]);

  return (
    <span
      ref={ref}
      className={className}
      tabIndex={focusable ? 0 : -1}
      aria-describedby={pos ? id : undefined}
      onMouseEnter={show}
      onMouseLeave={scheduleHide}
      onFocus={show}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget as Node | null) && hide()}
      onClick={() => (pos ? hide() : show())}
      onKeyDown={(e) => e.key === 'Escape' && hide()}
    >
      {label}
      {pos && (
        <span
          id={id}
          className="wtip-box"
          onMouseEnter={cancelHide}
          onClick={(e) => e.stopPropagation()}
          style={{
            left: pos.left,
            top: pos.top,
            width: pos.width,
            transform: pos.above ? 'translateY(-100%)' : undefined,
          }}
        >
          {card()}
        </span>
      )}
    </span>
  );
}

/**
 * Wraps a reward label with a card: the item's description when it is an item/trinket/card/rune,
 * otherwise what kind of unlock it is; always how to get it and a link to the wiki.
 */
export function WikiTip({
  t,
  ctx,
  achievement,
  children,
}: {
  t: Strings;
  ctx: WikiContext | null;
  achievement: number | undefined;
  children: ReactNode;
}) {
  const info = ctx && achievement !== undefined ? ctx.wiki.achievements[achievement] : undefined;
  if (!ctx || !info || achievement === undefined) return <>{children}</>;
  const entity = entityForAchievement(achievement, ctx.index);
  const kind = unlockKind(achievement, ctx.index);
  const challenge = kind === 'challenge' ? challengeUnlockedBy(achievement, ctx.index) : null;
  const kindNote =
    kind === 'challenge' && challenge
      ? t.kindNote.challenge.replace('{n}', String(challenge.number)).replace('{name}', challenge.name)
      : kind in t.kindNote
        ? t.kindNote[kind as keyof Strings['kindNote']]
        : null;
  const wikiPage = entity?.page ?? info.page ?? 'Achievements';

  return (
    <HoverCard
      label={children}
      card={() => (
        <>
          {entity ? (
            <EntitySummary t={t} entity={entity} />
          ) : (
            <>
              <span className="wtip-head">
                <strong>{info.name}</strong>
                <span className="muted">{t.unlockKind[kind]}</span>
              </span>
              {kindNote && <span className="wtip-desc">{kindNote}</span>}
            </>
          )}
          {info.requirement && (
            <span className="wtip-how">
              <span className="muted">{t.howToGet}: </span>
              {info.requirement}
            </span>
          )}
          <WikiLink t={t} page={wikiPage} />
        </>
      )}
    />
  );
}

export function WikiLink({ t, page }: { t: Strings; page: string }) {
  return (
    <a className="wtip-link" href={wikiPageUrl(page)} target="_blank" rel="noreferrer">
      {t.openInWiki} ↗
    </a>
  );
}

export function EntitySummary({ t, entity }: { t: Strings; entity: WikiEntity }) {
  return (
    <>
      <span className="wtip-head">
        <strong>{entity.name}</strong>
        <span className="muted">
          {t.entityKind[entity.kind]}
          {entity.quality !== null ? ` · ${t.qualityShort}${entity.quality}` : ''}
        </span>
      </span>
      {entity.quote && <em className="wtip-quote">“{entity.quote}”</em>}
      {entity.description && <span className="wtip-desc">{entity.description}</span>}
    </>
  );
}

/** Search box (combobox): find an item, trinket or card and see how to unlock it with this save. */
export function UnlockSearch({ t, wiki, snapshot }: { t: Strings; wiki: WikiState; snapshot: ProgressSnapshot }) {
  const { ctx } = wiki;
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<WikiEntity | null>(null);
  const [active, setActive] = useState(0);
  const listId = useId();
  const results = useMemo(() => (ctx ? searchEntities(ctx.wiki, query) : []), [ctx, query]);
  const open = Boolean(ctx) && !selected && isSearchable(query);

  const choose = (e: WikiEntity) => {
    setSelected(e);
    setActive(0);
  };
  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      setQuery('');
      setSelected(null);
    } else if (open && results.length > 0) {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActive((i) => (i + 1) % results.length);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActive((i) => (i - 1 + results.length) % results.length);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        choose(results[Math.min(active, results.length - 1)]!);
      }
    }
  };

  return (
    <section className="search">
      <input
        type="search"
        className="search-input"
        role="combobox"
        aria-expanded={open}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={open && results[active] ? `${listId}-${active}` : undefined}
        placeholder={ctx ? t.searchPlaceholder : t.searchLoading}
        disabled={!ctx}
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setSelected(null);
          setActive(0);
        }}
        onKeyDown={onKeyDown}
        aria-label={t.searchPlaceholder}
      />
      {wiki.failed && (
        <p className="error small" role="alert">
          {t.wikiLoadFailed}{' '}
          <button className="ghost" onClick={wiki.retry}>
            {t.retry}
          </button>
        </p>
      )}
      {open && (
        <ul className="search-results" id={listId} role="listbox">
          {results.length === 0 && <li className="muted small">{t.searchNoResults}</li>}
          {results.map((e, i) => {
            const status = entityStatus(e, snapshot);
            return (
              <li key={`${e.kind}-${e.id}`} id={`${listId}-${i}`} role="option" aria-selected={i === active}>
                <button className={`result${i === active ? ' active' : ''}`} tabIndex={-1} onClick={() => choose(e)}>
                  <span className="result-name">{e.name}</span>
                  <span className="muted small">{t.entityKind[e.kind]}</span>
                  <span className={`status ${status}`}>{t.status[status]}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {ctx && selected && (
        <EntityDetail
          t={t}
          ctx={ctx}
          entity={selected}
          snapshot={snapshot}
          onClose={() => {
            setSelected(null);
            setQuery('');
          }}
        />
      )}
    </section>
  );
}

function EntityDetail({
  t,
  ctx,
  entity,
  snapshot,
  onClose,
}: {
  t: Strings;
  ctx: WikiContext;
  entity: WikiEntity;
  snapshot: ProgressSnapshot;
  onClose: () => void;
}) {
  const status = entityStatus(entity, snapshot);
  const chain = entity.unlockedBy !== null ? unlockChain(entity.unlockedBy, ctx.index, snapshot) : [];
  return (
    <article className="detail" onKeyDown={(e) => e.key === 'Escape' && onClose()}>
      <header className="detail-head">
        <div>
          <h2 className="detail-title">{entity.name}</h2>
          <span className="muted small">
            {t.entityKind[entity.kind]}
            {entity.quality !== null ? ` · ${t.quality} ${entity.quality}` : ''}
          </span>
        </div>
        <span className={`status ${status}`}>{t.status[status]}</span>
        <button className="ghost" onClick={onClose} aria-label={t.close}>
          ✕
        </button>
      </header>
      {entity.quote && <p className="wtip-quote">“{entity.quote}”</p>}
      {entity.description && <p>{entity.description}</p>}

      {entity.unlockedBy === null && <p className="ok-text">{t.availableFromStart}</p>}
      {entity.unlockedBy !== null && chain.length === 0 && <p className="ok-text">✓ {t.alreadyUnlocked}</p>}
      {chain.length > 0 && (
        <>
          <h3>{t.howToUnlock}</h3>
          <ol className="chain">
            {chain.map((step) => (
              <li key={step.achievement}>
                <strong>{step.name}</strong>
                {step.challenge !== null && (
                  <span className="tag">{t.challengeLabel.replace('{n}', String(step.challenge))}</span>
                )}
                {step.routeStep !== null && (
                  <span className="chip">{t.routeStepLabel.replace('{n}', String(step.routeStep))}</span>
                )}
                {step.how && <div className="muted small">{step.how}</div>}
              </li>
            ))}
          </ol>
        </>
      )}
      <p className="muted small">
        <a href={wikiPageUrl(entity.page)} target="_blank" rel="noreferrer">
          {t.openInWiki}
        </a>
      </p>
    </article>
  );
}

/** Attribution required by the wiki's CC BY-SA 4.0 licence (the data is adapted). */
export function WikiAttribution({ t }: { t: Strings }) {
  return (
    <>
      {t.wikiCredit}{' '}
      <a href={WIKI_URL} target="_blank" rel="noreferrer">
        The Binding of Isaac: Rebirth Wiki
      </a>{' '}
      {t.wikiContributors} (
      <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noreferrer">
        CC BY-SA 4.0
      </a>
      ).
    </>
  );
}
