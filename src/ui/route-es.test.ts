import { describe, expect, it } from 'vitest';
import routeJson from '../data/route.json';
import type { RouteData } from '../data/route.ts';
import { translateSection, translateSideItem, translateSidePanel, translateStep } from './route-es.ts';

const ROUTE = routeJson as RouteData;

describe('Spanish route translations', () => {
  it('returns original text when language is English', () => {
    const sec = ROUTE.sections[0]!;
    expect(translateSection(sec.id, sec.title, sec.description, 'en')).toEqual({
      title: sec.title,
      description: sec.description,
    });
    const step14 = ROUTE.sections[1]!.steps[0]!;
    expect(translateStep(step14, 'en').note).toBe(step14.note);
  });

  it('explains UP and DOWN steps clearly in Spanish', () => {
    const openRoutes = ROUTE.sections.find((s) => s.id === 'open-the-routes')!;
    const upStep = openRoutes.steps.find((s) => s.n === 14)!;
    const downStep = openRoutes.steps.find((s) => s.n === 15)!;
    expect(translateStep(upStep, 'es').note).toContain('Cathedral');
    expect(translateStep(downStep, 'es').note).toContain('Sheol');
  });

  it('translates every section title and description', () => {
    for (const sec of ROUTE.sections) {
      const es = translateSection(sec.id, sec.title, sec.description, 'es');
      expect(es.title).not.toBe(sec.title);
      expect(es.description).not.toBe(sec.description);
    }
  });

  it('translates side panel descriptions and non-numeric amounts', () => {
    for (const sec of ROUTE.sections) {
      for (const panel of sec.side) {
        const esPanel = translateSidePanel(panel, 'es');
        if (panel.description) expect(esPanel.description).not.toBe(panel.description);
        for (const item of panel.items) {
          const esItem = translateSideItem(item, 'es');
          if (item.amount && !/^\d+$/.test(item.amount)) {
            expect(esItem.amount).not.toBe(item.amount);
          }
        }
      }
    }
  });
});
