import { describe, expect, it } from 'vitest';
import { MEXICO_ROUTES } from '../mexico/routes.ts';
import { pathsOfRoute, ROUTES } from '../routes.ts';
import { SCHOOL_YEAR_PATH } from '../long-tail/routes.ts';
import { STATES_INDEX_PATHS } from '../states/routes.ts';
import { FAMILY_PATHS, NOINDEX_FAMILIES, NOINDEX_PATHS } from './noindex.ts';

const ALL = new Set(ROUTES.flatMap(pathsOfRoute));

describe('the noindex experiment (plans/growth/experimento-noindex-cuenta-horas.md)', () => {
  it('keeps every templated family out of the index, and nothing else', () => {
    expect([...NOINDEX_FAMILIES].sort()).toEqual(
      [
        'convert',
        'countdowns',
        'days',
        'days-from',
        'differential',
        'double',
        'military-times',
        'minutes',
        'overtime',
        'pto',
        'shift',
        'states',
        'time-offset',
        'tipped',
        'until',
        'weeks',
      ].sort(),
    );
  });

  it('noindexes every page of a family in each of its languages', () => {
    expect(FAMILY_PATHS.shift).toContain('/pay/how-many-hours-is-9am-to-5pm');
    expect(FAMILY_PATHS.shift).toContain('/es/pago/cuantas-horas-son-de-9-am-a-5-pm');
    expect(FAMILY_PATHS.states).toContain('/states/texas');
    expect(FAMILY_PATHS.states).toContain('/es/estados/texas');
    expect(FAMILY_PATHS['military-times']).toContain('/military-time/1500');
    expect(FAMILY_PATHS.countdowns.every((path) => path.startsWith('/es/fechas/'))).toBe(true);
    for (const paths of Object.values(FAMILY_PATHS))
      for (const path of paths) expect(NOINDEX_PATHS.has(path), path).toBe(true);
  });

  it('names only pages of the route table, each in one family', () => {
    const named = Object.values(FAMILY_PATHS).flat();
    expect(new Set(named).size).toBe(named.length);
    for (const path of named) expect(ALL.has(path), path).toBe(true);
  });

  it('counts 844 noindexed pages of 940, leaving 96 indexed', () => {
    expect(ALL.size).toBe(940);
    expect(NOINDEX_PATHS.size).toBe(844);
    expect([...ALL].filter((path) => !NOINDEX_PATHS.has(path))).toHaveLength(96);
  });

  it('keeps the homes, the calculators, the guides, the hubs and the hand-written pages indexed', () => {
    const kept = [
      '/',
      '/es',
      '/time-card-calculator',
      '/es/calculadora-de-horas-trabajadas',
      '/methodology',
      '/military-time-converter',
      SCHOOL_YEAR_PATH,
      STATES_INDEX_PATHS.en,
      STATES_INDEX_PATHS.es,
      ...MEXICO_ROUTES.map(({ es }) => es),
      ...ROUTES.filter(({ kind }) => kind !== 'article').flatMap(pathsOfRoute),
      ...ROUTES.filter(({ id }) => id.endsWith('-guide')).flatMap(pathsOfRoute),
    ];
    for (const path of kept) expect(NOINDEX_PATHS.has(path), path).toBe(false);
  });
});
