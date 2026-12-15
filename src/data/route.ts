/**
 * Route types ("The Road to Dead God"). The data is generated with
 * `npm run build:route` from docs/sources/road-to-dead-god.txt → src/data/route.json.
 */
import type { MarkId } from './characters.ts';
import type { GameVersion } from '../parser/save.ts';

export interface Reward {
  name: string;
  /** Achievements for this reward (empty = not an achievement, e.g. "The Forgotten Quest"). */
  achievements: number[];
}

export interface StepBoss {
  /** Label as written in the infographic (Isaac, Corpse, Home, Mega Satan…). */
  label: string;
  /** Character mark for this boss, if any. */
  mark: MarkId | null;
  /** Minimum mark level: 2 for Greedier, 1 otherwise. */
  minLevel: 1 | 2;
}

export type StepKind = 'character' | 'challenge' | 'other';

export interface RouteStep {
  n: number;
  kind: StepKind;
  /** Route text as written: "Isaac → Satan → The Lamb". */
  route: string;
  note: string;
  /** Character index in CHARACTERS (kind = character only). */
  character: number | null;
  challenge: number | null;
  bosses: StepBoss[];
  rewards: Reward[];
  /** Highlighted notice the infographic shows right after the step. */
  banner: { title: string; text: string } | null;
  /** Checklist text (final step), with no achievements. */
  verify: string | null;
  /** "Progress" steps (e.g. "Kid's Drawing 2 of 4 bosses"): the achievement they build towards. */
  progressOf: number[];
}

export interface SideItem {
  /** Full original text. */
  text: string;
  /** Goal name ("Plum Flute") or tip title ("DOWNPOUR II"). */
  label: string | null;
  /** Condition or explanation ("Let Baby Plum escape"). */
  detail: string;
  /** Amount or threshold ("10", "31 attempts", "Heart 16"). */
  amount: string | null;
  achievements: number[];
}

export interface SidePanel {
  title: string;
  description?: string;
  items: SideItem[];
  /** True when no item maps to an achievement: shown as tips. */
  notesOnly: boolean;
  /** Only shown for this game version. */
  onlyVersion?: GameVersion;
}

export interface RouteSection {
  id: string;
  title: string;
  description: string;
  steps: RouteStep[];
  side: SidePanel[];
}

export interface RouteData {
  source: { title: string; author: string; authorUrl: string; postUrl: string; image: string; note: string };
  sections: RouteSection[];
}
