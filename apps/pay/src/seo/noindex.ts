/*
 * The noindex experiment of Cuenta Horas (plans/growth/experimento-noindex-cuenta-horas.md): after
 * the November 2026 core update demoted the whole portfolio, the templated page families (one
 * template filled from a table) leave the index here, and the other four sites stay as they are as
 * the control. A noindexed page is still built, served and linked: its head says `noindex, follow`
 * (`./head.ts`), its canonical stays its own, and the sitemap leaves it out (`./sitemap.ts`).
 *
 * Imports only the route tables with no import of their own, so the browser suites of
 * `tooling/site-browser/e2e-pay` read it without the workspace install.
 */
import { LONG_TAIL_JOBS, pathOf, type LongTailJob } from '../long-tail/routes.ts';
import { COUNTDOWNS, countdownPathOf } from '../dates/routes.ts';
import { MILITARY_TIME_ROUTES } from '../military/routes.ts';
import { STATE_ROUTES } from '../states/routes.ts';

/** A family of pages built from one template and a table. */
export type TemplatedFamily = LongTailJob['kind'] | 'military-times' | 'countdowns' | 'states';

const longTail = (kind: LongTailJob['kind']): readonly string[] =>
  LONG_TAIL_JOBS.filter((job) => job.kind === kind).flatMap((job) => [
    pathOf(job, 'en'),
    pathOf(job, 'es'),
  ]);

/** The pages of each templated family, in every language it has. */
export const FAMILY_PATHS: Readonly<Record<TemplatedFamily, readonly string[]>> = {
  convert: longTail('convert'),
  overtime: longTail('overtime'),
  shift: longTail('shift'),
  pto: longTail('pto'),
  minutes: longTail('minutes'),
  double: longTail('double'),
  differential: longTail('differential'),
  tipped: longTail('tipped'),
  days: longTail('days'),
  'time-offset': longTail('time-offset'),
  until: longTail('until'),
  'days-from': longTail('days-from'),
  weeks: longTail('weeks'),
  'military-times': MILITARY_TIME_ROUTES.flatMap(({ en, es }) =>
    es === undefined ? [en] : [en, es],
  ),
  countdowns: COUNTDOWNS.map(countdownPathOf),
  states: STATE_ROUTES.flatMap(({ en, es }) => [en, es]),
};

/**
 * THE SWITCH: the families out of the index. Remove a family to put it back (the sitemap and the
 * head follow); an empty set ends the experiment.
 */
export const NOINDEX_FAMILIES: ReadonlySet<TemplatedFamily> = new Set<TemplatedFamily>([
  'convert',
  'overtime',
  'shift',
  'pto',
  'minutes',
  'double',
  'differential',
  'tipped',
  'days',
  'time-offset',
  'until',
  'days-from',
  'weeks',
  'military-times',
  'countdowns',
  'states',
]);

/** Every page out of the index: the pages of the families of the switch. */
export const NOINDEX_PATHS: ReadonlySet<string> = new Set(
  [...NOINDEX_FAMILIES].flatMap((family) => FAMILY_PATHS[family]),
);
