import { useEffect, useMemo, useState } from 'react';
import routeJson from '../data/route.json';
import type { RouteData } from '../data/route.ts';
import { evaluateRoute, type SideState, type StepState } from '../engine/route.ts';
import type { ProgressSnapshot } from '../parser/progress.ts';
import type { Lang, Strings } from './i18n.ts';
import { translateSection, translateSideItem, translateSidePanel, translateStep } from './route-es.ts';
import { WikiTip, type WikiContext } from './wiki-ui.tsx';

const ROUTE = routeJson as RouteData;
const NEXT_INITIAL = 3;
const NEXT_STEP = 5;

interface Props {
  lang: Lang;
  t: Strings;
  snapshot: ProgressSnapshot;
  manual: ReadonlySet<number>;
  onToggle: (step: number) => void;
  /** Wiki data for hover cards (null while loading). */
  wiki: WikiContext | null;
}

export function RouteView({ lang, t, snapshot, manual, onToggle, wiki }: Props) {
  const [showDone, setShowDone] = useState(false);
  const [nextVisible, setNextVisible] = useState(NEXT_INITIAL);
  // Every available step in order; the "next steps" list shows the first `nextVisible`.
  const state = useMemo(() => evaluateRoute(ROUTE, snapshot, manual, Infinity), [snapshot, manual]);
  const nextShown = state.next.slice(0, nextVisible);
  const remaining = state.next.length - nextShown.length;
  const firstNext = state.next[0]?.step.n;
  const nextSectionId = state.sections.find((sec) => sec.steps.some((s) => s.step.n === firstNext))?.section.id;

  // Open sections are tracked in state (the section with the next step starts open), so ticking steps
  // never snaps a section the user opened or closed.
  const [openSections, setOpenSections] = useState<ReadonlySet<string>>(
    () => new Set(nextSectionId ? [nextSectionId] : []),
  );
  useEffect(() => {
    if (nextSectionId) setOpenSections((prev) => (prev.has(nextSectionId) ? prev : new Set(prev).add(nextSectionId)));
  }, [nextSectionId]);
  const setSectionOpen = (id: string, open: boolean) =>
    setOpenSections((prev) => {
      if (prev.has(id) === open) return prev;
      const next = new Set(prev);
      if (open) next.add(id);
      else next.delete(id);
      return next;
    });

  return (
    <section className="route">
      <div className="route-head">
        <h2>{t.routeTitle}</h2>
        <div className="route-progress">
          <strong>
            {state.done} / {state.total}
          </strong>{' '}
          <span className="muted">{t.stepsDone}</span>
          <progress className="bar" value={state.done} max={state.total} aria-label={t.stepsDone} />
        </div>
      </div>

      <h3>{t.nextSteps}</h3>
      {state.next.length === 0 ? (
        <p className="notice">{t.allDone}</p>
      ) : (
        <>
          <ol className="steps next">
            {nextShown.map((s) => (
              <StepItem key={s.step.n} lang={lang} t={t} s={s} onToggle={onToggle} wiki={wiki} />
            ))}
          </ol>
          <div className="more">
            {remaining > 0 && (
              <button onClick={() => setNextVisible((v) => v + NEXT_STEP)}>
                {t.showMore.replace('{n}', String(Math.min(NEXT_STEP, remaining)))}{' '}
                <span className="muted">({t.remaining.replace('{n}', String(remaining))})</span>
              </button>
            )}
            {nextVisible > NEXT_INITIAL && (
              <button className="ghost" onClick={() => setNextVisible(NEXT_INITIAL)}>
                {t.showLess}
              </button>
            )}
          </div>
        </>
      )}
      {state.blocked.length > 0 && (
        <p className="muted small">
          {t.blockedNote}{' '}
          {state.blocked
            .slice(0, NEXT_INITIAL)
            .map((s) => `#${s.step.n} (${s.blockedBy})`)
            .join(' · ')}
          {state.blocked.length > NEXT_INITIAL ? ' …' : ''}
        </p>
      )}
      <p className="muted small">{t.manualHint}</p>

      <label className="toggle small">
        <input type="checkbox" checked={showDone} onChange={(e) => setShowDone(e.target.checked)} /> {t.showDone}
      </label>

      {/* Every "while you play" goal from the infographic together, in section order. */}
      {(() => {
        const panels = state.sections.flatMap((s) => s.side.filter((p) => !p.panel.notesOnly));
        const pendingItems = panels.reduce((n, p) => n + (p.total - p.done), 0);
        const shown = panels.filter((p) => showDone || p.done < p.total);
        const hiddenComplete = panels.length - shown.length;
        return (
          <details className="while-playing" open>
            <summary>
              <span className="section-title">{t.whilePlaying}</span>{' '}
              <span className="muted small">{t.pendingCount.replace('{n}', String(pendingItems))}</span>
            </summary>
            <div className="side-grid">
              {shown.map((p) => (
                <ChecklistCard key={p.panel.title} lang={lang} t={t} p={p} showDone={showDone} wiki={wiki} />
              ))}
            </div>
            {hiddenComplete > 0 && (
              <p className="muted small ok-text">
                ✓ {t.completePanels.replace('{n}', String(hiddenComplete))}
              </p>
            )}
          </details>
        );
      })()}


      {state.sections.map((sec) => {
        const visible = sec.steps.filter((s) => showDone || s.status !== 'done');
        const secText = translateSection(sec.section.id, sec.section.title, sec.section.description, lang);
        return (
          <details
            key={sec.section.id}
            className="section"
            open={openSections.has(sec.section.id)}
            onToggle={(e) => setSectionOpen(sec.section.id, e.currentTarget.open)}
          >
            <summary>
              <span className="section-title">{secText.title}</span>
              <span className="muted small">
                {' '}
                {sec.done}/{sec.total}
              </span>
            </summary>
            <p className="muted small">{secText.description}</p>
            {visible.length > 0 && (
              <ol className="steps">
                {visible.map((s) => (
                  <StepItem key={s.step.n} lang={lang} t={t} s={s} onToggle={onToggle} wiki={wiki} />
                ))}
              </ol>
            )}
            {sec.side.some((p) => p.panel.notesOnly) && (
              <div className="side">
                <h4>{t.tips}</h4>
                <div className="side-grid">
                  {sec.side
                    .filter((p) => p.panel.notesOnly)
                    .map((p) => (
                      <TipsCard key={p.panel.title} lang={lang} p={p} />
                    ))}
                </div>
              </div>
            )}
          </details>
        );
      })}

      <p className="muted small">
        {t.routeSource} “{ROUTE.source.title}” {t.by}{' '}
        <a href={ROUTE.source.authorUrl} target="_blank" rel="noreferrer">
          {ROUTE.source.author}
        </a>{' '}
        (
        <a href={ROUTE.source.postUrl} target="_blank" rel="noreferrer">
          {t.routePost}
        </a>
        ), {t.routeSourceNote}
      </p>
    </section>
  );
}

function StepItem({
  lang,
  t,
  s,
  onToggle,
  wiki,
}: {
  lang: Lang;
  t: Strings;
  s: StepState;
  onToggle: (n: number) => void;
  wiki: WikiContext | null;
}) {
  const { step } = s;
  const text = translateStep(step, lang);
  const hasNormalOnly = step.bosses.some((b, i) => b.mark && s.bossLevel[i] === 1 && b.minLevel === 1);
  const badge =
    s.status === 'done'
      ? s.autoDone
        ? t.statusAuto
        : t.statusManual
      : s.status === 'partial'
        ? t.statusPartial
        : s.status === 'manual'
          ? t.statusCheck
          : null;

  return (
    <li className={`step ${s.status}${s.blockedBy ? ' blocked' : ''}`}>
      <input
        type="checkbox"
        aria-label={t.stepCheckbox.replace('{n}', String(step.n)).replace('{route}', text.route)}
        checked={s.status === 'done'}
        disabled={s.autoDone}
        onChange={() => onToggle(step.n)}
      />
      <div className="step-body">
        <div className="step-head">
          <span className="num">{step.n}</span>
          {step.challenge !== null && (
            <span className="tag">{t.challengeLabel.replace('{n}', String(step.challenge))}</span>
          )}
          <span className="step-route">
            {step.challenge !== null ? text.route.replace(/^Challenge #\d+ → /, '') : text.route}
          </span>
          {badge && <span className={`badge ${s.status}`}>{badge}</span>}
        </div>

        {step.bosses.some((b) => b.mark) && (
          <div className="chips">
            {step.bosses.map((b, i) =>
              b.mark ? (
                <span
                  key={i}
                  className={`chip${s.bossDone[i] ? ' ok' : ''}${s.bossLevel[i] === 1 && b.minLevel === 1 ? ' normal' : ''}`}
                  title={s.bossLevel[i] === 1 && b.minLevel === 1 ? t.normalOnly : undefined}
                >
                  {s.bossDone[i] ? '✓ ' : ''}
                  {b.label}
                  {s.bossLevel[i] === 1 && b.minLevel === 1 ? ' (Normal)' : ''}
                </span>
              ) : null,
            )}
          </div>
        )}
        {hasNormalOnly && <div className="small warn">{t.normalOnly}</div>}

        {text.note && <div className="muted small">{text.note}</div>}
        {s.blockedBy && (
          <div className="small warn">
            {t.needs} {s.blockedBy}
          </div>
        )}

        {step.rewards.length > 0 && (
          <div className="rewards small">
            <span className="muted">{t.unlocks}: </span>
            {step.rewards.map((r, i) => (
              <span key={r.name}>
                <WikiTip t={t} ctx={wiki} achievement={r.achievements[0]}>
                  <span className={s.rewardDone[i] ? 'reward ok' : 'reward'}>{r.name}</span>
                </WikiTip>
                {i < step.rewards.length - 1 ? ', ' : ''}
              </span>
            ))}
          </div>
        )}
        {text.verify && (
          <div className="small">
            <span className="muted">{t.check}: </span>
            {text.verify}
          </div>
        )}
        {text.banner && (
          <div className="banner small">
            <strong>{text.banner.title}</strong> — {text.banner.text}
          </div>
        )}
      </div>
    </li>
  );
}

/** Checklist card with each goal's status from the save. */
function ChecklistCard({
  lang,
  t,
  p,
  showDone,
  wiki,
}: {
  lang: Lang;
  t: Strings;
  p: SideState;
  showDone: boolean;
  wiki: WikiContext | null;
}) {
  const { panel } = p;
  const panelText = translateSidePanel(panel, lang);
  const complete = p.total > 0 && p.done === p.total;
  const items = panel.items.map((item, i) => ({ item, done: p.itemDone[i] }));
  const visible = items.filter(({ done }) => showDone || done !== true);
  return (
    <article className={`side-card${complete ? ' complete' : ''}`}>
      <header className="side-card-head">
        <h4>{panelText.title}</h4>
        <span className={`count${complete ? ' ok' : ''}`}>
          {p.done}/{p.total}
        </span>
      </header>
      {panelText.description && <p className="side-desc">{panelText.description}</p>}
      {visible.length === 0 ? (
        <p className="side-desc ok-text">✓ {t.allDoneShort}</p>
      ) : (
        <ul className="side-items">
          {visible.map(({ item, done }, i) => {
            const it = translateSideItem(item, lang);
            return (
              <li key={i} className={done ? 'done' : ''}>
                <span className={`dot${done ? ' ok' : ''}`} aria-label={done ? t.statusAuto : ''}>
                  {done ? '✓' : ''}
                </span>
                <span className="item-text">
                  <WikiTip t={t} ctx={wiki} achievement={item.achievements[0]}>
                    <span className="item-label">{it.label ?? item.text}</span>
                  </WikiTip>
                  {it.detail && <span className="item-detail">{it.detail}</span>}
                </span>
                {it.amount && <span className="amount">{it.amount}</span>}
              </li>
            );
          })}
        </ul>
      )}
    </article>
  );
}

/** Tips card from the infographic, split into titled blocks. */
function TipsCard({ lang, p }: { lang: Lang; p: SideState }) {
  const { panel } = p;
  const panelText = translateSidePanel(panel, lang);
  return (
    <article className="side-card tips">
      <header className="side-card-head">
        <h4>{panelText.title}</h4>
      </header>
      {panelText.description && <p className="side-desc">{panelText.description}</p>}
      {panel.items.map((item, i) => {
        const it = translateSideItem(item, lang);
        return (
          <div key={i} className="tip">
            {it.label && <div className="tip-label">{it.label}</div>}
            <p className="tip-text">{it.detail}</p>
          </div>
        );
      })}
    </article>
  );
}
