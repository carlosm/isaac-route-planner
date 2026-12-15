/**
 * One-off download of the structured data (Cargo tables) from the Isaac wiki:
 * https://bindingofisaacrebirth.wiki.gg — content under CC BY-SA 4.0.
 *
 * Usage: npm run fetch:wiki   (run by a person when the data needs refreshing; not a crawler)
 *
 * Stores the raw responses in .cache/wiki/<table>.json (git-ignored).
 * Then `npm run build:wiki` cleans them and generates src/data/wiki/wiki.json.
 * Tables already in the cache are not requested again (delete the file to refresh it).
 */
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const API = 'https://bindingofisaacrebirth.wiki.gg/api.php';
const USER_AGENT = 'isaac-route-planner/0.1 (open-source fan tool; one-off build-time data fetch)';
const CACHE = join(import.meta.dirname, '..', '.cache', 'wiki');
const PAGE_SIZE = 500;
const DELAY_MS = 1500;

/** Tables used by the app (wiki names). */
const TABLES = [
  'collectible',
  'collectible_quote',
  'collectible_quality',
  'trinket',
  'trinket_quote',
  'pickup',
  'pickup_quote',
  'achievement',
  'challenge',
  'entity',
  'entity_name',
];

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function api(params: Record<string, string>): Promise<unknown> {
  const url = `${API}?${new URLSearchParams({ format: 'json', ...params })}`;
  const res = await fetch(url, { headers: { 'User-Agent': USER_AGENT } });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  const json = (await res.json()) as { error?: { info?: string } };
  if (json.error) throw new Error(`API error: ${json.error.info ?? JSON.stringify(json.error)}`);
  await sleep(DELAY_MS);
  return json;
}

async function fetchTable(table: string): Promise<Record<string, string>[]> {
  const fieldsJson = (await api({ action: 'cargofields', table })) as { cargofields: Record<string, unknown> };
  const fields = ['_pageName=page', ...Object.keys(fieldsJson.cargofields)].join(',');
  const rows: Record<string, string>[] = [];
  for (let offset = 0; ; offset += PAGE_SIZE) {
    const json = (await api({
      action: 'cargoquery',
      tables: table,
      fields,
      limit: String(PAGE_SIZE),
      offset: String(offset),
    })) as { cargoquery: { title: Record<string, string> }[] };
    const page = json.cargoquery.map((r) => r.title);
    rows.push(...page);
    process.stdout.write(`  ${table}: ${rows.length} rows\r`);
    if (page.length < PAGE_SIZE) break;
  }
  process.stdout.write('\n');
  return rows;
}

mkdirSync(CACHE, { recursive: true });
for (const table of TABLES) {
  const file = join(CACHE, `${table}.json`);
  if (existsSync(file)) {
    console.log(`  ${table}: already cached, skipped`);
    continue;
  }
  const rows = await fetchTable(table);
  writeFileSync(
    file,
    JSON.stringify({ source: `${API} (cargo table ${table})`, license: 'CC BY-SA 4.0', fetchedAt: new Date().toISOString(), rows }, null, 1),
  );
}
console.log(`Done. Raw data in ${CACHE}`);
