/**
 * Cleans the Isaac wiki's wikitext (used by scripts/build-wiki.ts).
 * The wiki marks version-specific text with "Dlc … indicator" icons and a cf-val-N mask
 * (8 = Repentance, 16 = Repentance+). We keep the Repentance+ text.
 */

const REPENTANCE_PLUS = 16;
const DROPPED = '\u0000';
const keepVersion = (val: string) => (Number(val) & REPENTANCE_PLUS) !== 0;

export function cleanWikitext(input: string): string {
  // Category tags sit between version alternatives ("[[Category:…]][[File:Dlc …]] 3 / …"): drop them first.
  let s = input.replace(/\[\[Category:[^\]]*\]\]/g, '');
  // 1. Version alternatives inside <span class="cf-context-alt">…</span>.
  s = s.replace(/<span class="cf-context-alt[^"]*">((?:(?!<\/span>)[\s\S])*?)<\/span>/g, (_, inner: string) => {
    const val = /cf-val-(\d+)/.exec(inner)?.[1];
    return val && !keepVersion(val) ? DROPPED : inner;
  });
  // 1b. Inline alternatives: "[[File:Dlc …cf-val-1…]] 6 / [[File:Dlc …cf-val-24…]] 12" → keep the Repentance+ value.
  const ALT = String.raw`\[\[File:Dlc [^\]]*?cf-val-(\d+)[^\]]*\]\]\s*([^\s/\[]+)`;
  s = s.replace(new RegExp(String.raw`${ALT}(?:\s*/\s*${ALT})+`, 'g'), (run: string) => {
    const options = [...run.matchAll(new RegExp(ALT, 'g'))].map((m) => ({ val: m[1]!, value: m[2]! }));
    return (options.find((o) => keepVersion(o.val)) ?? options.at(-1)!).value;
  });
  // 2. Lines (<br>) that start with a version indicator.
  s = s
    .split(/<br\s*\/?>/)
    .filter((line) => {
      const m = /^\s*\[\[File:Dlc [a-z+]+ indicator\.png\|[^\]]*cf-val-(\d+)/.exec(line);
      return !m || keepVersion(m[1]!);
    })
    .join('\n');
  // 3. " / " separators left next to a dropped alternative.
  s = s.replace(new RegExp(`${DROPPED}\\s*/\\s*|\\s*/\\s*${DROPPED}|${DROPPED}`, 'g'), '');
  // 4. Files, categories and links.
  s = s.replace(/\[\[(?:File|Category):[^\]]*\]\]/g, '');
  s = s.replace(/\[\[:?([^\]|]+)\|([^\]]*)\]\]/g, '$2');
  s = s.replace(/\[\[:?([^\]]+)\]\]/g, (_, target: string) => target.split('#')[0]!);
  // 5. HTML, entities and formatting.
  s = s.replace(/<[^>]+>/g, '');
  s = s
    .replace(/&zwj;/g, '')
    .replace(/&#32;|&nbsp;/g, ' ')
    .replace(/&apos;|&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');
  s = s.replace(/'''?/g, '');
  // 6. Whitespace.
  return s
    .split('\n')
    .map((l) => l.replace(/\s+/g, ' ').replace(/\s+([.,;:)])/g, '$1').replace(/\(\s+/g, '(').trim())
    .filter(Boolean)
    .join('\n');
}
