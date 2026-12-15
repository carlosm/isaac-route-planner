/**
 * Data from the Isaac wiki (https://bindingofisaacrebirth.wiki.gg, CC BY-SA 4.0),
 * generated with `npm run build:wiki`. Loaded on demand so the initial page stays small.
 */

export type WikiEntityKind = 'item' | 'trinket' | 'card' | 'rune' | 'soul' | 'pickup';

export interface WikiEntity {
  kind: WikiEntityKind;
  /** Game id within its kind (item ids match the save). */
  id: number;
  name: string;
  /** Wiki page. */
  page: string;
  quote: string;
  description: string;
  /** Quality 0–4 (items only). */
  quality: number | null;
  /** Achievement that unlocks it; null = available from the start. */
  unlockedBy: number | null;
}

export interface WikiAchievement {
  name: string;
  /** Page of what it unlocks (item, character…), if any. */
  page: string | null;
  /** How to get it, as text. */
  requirement: string;
}

export interface WikiChallenge {
  number: number;
  name: string;
  /** Achievement that makes the challenge available (null = available from the start). */
  unlockedBy: number | null;
  /** Achievement granted for completing it. */
  unlocks: number | null;
}

export interface WikiEnemy {
  /** "type.variant", the same key the save's bestiary uses. */
  key: string;
  name: string;
  kind: 'monster' | 'boss' | 'mini-boss';
  page: string;
  /** What it does, as text. */
  behavior: string;
}

export interface WikiData {
  source: string;
  license: string;
  entities: WikiEntity[];
  achievements: Record<string, WikiAchievement>;
  challenges: WikiChallenge[];
  /** Monsters, mini-bosses and bosses that exist in Repentance / Repentance+. */
  enemies: WikiEnemy[];
}

export const WIKI_URL = 'https://bindingofisaacrebirth.wiki.gg';
export const wikiPageUrl = (page: string) => `${WIKI_URL}/wiki/${encodeURIComponent(page.replace(/ /g, '_'))}`;

let cache: Promise<WikiData> | null = null;

/**
 * Loads wiki.json as a separate file (dynamic import → Vite splits it from the main bundle).
 * A failed load (network error, stale deploy) is not cached, so it can be retried.
 */
export function loadWiki(): Promise<WikiData> {
  cache ??= import('./wiki/wiki.json')
    .then((m) => m.default as unknown as WikiData)
    .catch((error: unknown) => {
      cache = null;
      throw error;
    });
  return cache;
}
