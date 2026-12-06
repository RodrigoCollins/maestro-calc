// Checks the built `dist` of Cuenta Horas: the byte budgets (`@maestro-calc/site-kit/check-site`),
// then the rules that make each embed safe to frame and invisible to search (`.../embed`), and the
// internal links of every page of the sitemap (`../src/site-check/links.ts`), and what search reads
// of every page: its title, description, link preview, JSON-LD, hreflang pair and sitemap entry
// (`../src/site-check/seo.ts`), and the byline of the editorial team under the h1 of every guide,
// table and state page (`../src/site-check/byline.ts`).
// Usage: node apps/pay/scripts/check-site.ts [dist-directory]
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { canonicalUrl } from '@maestro-calc/site-kit/canonical';
import { affiliateLinkProblems } from '@maestro-calc/site-kit/affiliate';
import { checkSite } from '@maestro-calc/site-kit/check-site';
import { embedPageProblems, moduleScriptsOf } from '@maestro-calc/site-kit/embed';
import { imageProblems } from '@maestro-calc/site-kit/seo-check';
import { BYLINE_PAGES } from '../src/editorial/bylines.ts';
import { LONG_TAIL_ROUTES, SCHOOL_YEAR_PATH } from '../src/long-tail/routes.ts';
import { COUNTDOWNS, countdownPathOf } from '../src/dates/routes.ts';
import { MILITARY_TIME_ROUTES } from '../src/military/routes.ts';
import { pathsOfRoute, ROUTES } from '../src/routes.ts';
import { EMBEDS } from '../src/embed/embeds.ts';
import {
  DATA_RULES,
  GUIDE_RULES,
  HUBS,
  LONG_TAIL_RULES,
  COUNTDOWN_RULES,
  MILITARY_CHART_RULES,
  MEXICO_RULES,
  MILITARY_RULES,
  SITEMAP_PATHS,
  STATE_RULES,
  STATE_RULES_OF_TABLES,
} from '../src/site-check/link-rules.ts';
import { bylineProblems } from '../src/site-check/byline.ts';
import { inboundOf, linkProblems } from '../src/site-check/links.ts';
import { siteSeoProblems } from '../src/site-check/seo.ts';
import { NOINDEX_PATHS } from '../src/seo/noindex.ts';
import { shareProblems } from '../src/site-check/share.ts';
import { STATE_ROUTES } from '../src/states/routes.ts';
import { CALCULATOR_PAGES } from '../src/site-check/pages.ts';
import { SITE } from '../src/site.config.ts';

const given = process.argv[2];
const dist = given === undefined ? resolve(import.meta.dirname, '../dist') : resolve(given);
const { pages, problems } = checkSite(dist, CALCULATOR_PAGES);
const read = (path: string): string | undefined => {
  const file = join(dist, path === '/' ? 'index.html' : `${path.slice(1)}.html`);
  return existsSync(file) ? readFileSync(file, 'utf8') : undefined;
};
const sitemapPages = new Map(
  SITEMAP_PATHS.flatMap((path) => {
    const html = read(path);
    return html === undefined ? [] : [[path, html] as const];
  }),
);
const inbound = inboundOf(sitemapPages, SITE.origin);
const html = new Map(pages.map(({ file }) => [file, readFileSync(join(dist, file), 'utf8')]));
const sitemapFile = join(dist, 'sitemap.xml');
const image = join(dist, 'og.png');
const all = [
  ...problems,
  // every sponsored link sits in the recommendation block, next to its disclosure
  ...[...html].flatMap(([file, text]) => affiliateLinkProblems(file, text)),
  ...siteSeoProblems({
    origin: SITE.origin,
    routes: ROUTES,
    pages: html,
    sitemap: existsSync(sitemapFile) ? readFileSync(sitemapFile, 'utf8') : '',
    longTail: [
      ...LONG_TAIL_ROUTES.flatMap(({ en, es }) => [en, es]),
      SCHOOL_YEAR_PATH,
      ...MILITARY_TIME_ROUTES.flatMap(pathsOfRoute),
      ...COUNTDOWNS.map(countdownPathOf),
    ],
    noindexed: NOINDEX_PATHS,
  }),
  ...bylineProblems(read, BYLINE_PAGES),
  ...imageProblems('og.png', existsSync(image) ? readFileSync(image) : undefined),
  ...SITEMAP_PATHS.filter((path) => !sitemapPages.has(path)).map(
    (path) => `${path}: a page of the sitemap the build does not hold`,
  ),
  ...linkProblems({
    origin: SITE.origin,
    pages: sitemapPages,
    longTail: [...LONG_TAIL_RULES, ...MILITARY_RULES, ...COUNTDOWN_RULES],
    guides: [
      ...GUIDE_RULES,
      ...DATA_RULES,
      ...STATE_RULES,
      ...STATE_RULES_OF_TABLES,
      ...MILITARY_CHART_RULES,
      ...MEXICO_RULES,
    ],
    hubs: HUBS,
  }),
  // every calculator and every state page shares itself on WhatsApp, with no script
  ...shareProblems(
    sitemapPages,
    SITE.origin,
    [...ROUTES.filter(({ kind }) => kind === 'calculator'), ...STATE_ROUTES].flatMap(pathsOfRoute),
  ),
  ...EMBEDS.flatMap(({ path, page, other }) => {
    const html = read(path);
    if (html === undefined) return [`${path}: an embed the build does not hold`];
    return embedPageProblems(html, {
      canonical: canonicalUrl(page, SITE.origin),
      scripts: moduleScriptsOf(read(page) ?? ''),
      other,
    }).map((message) => `${path}: ${message}`);
  }),
];
for (const { file, bytes } of pages) console.log(`${file}: ${bytes.toLocaleString('en-US')} B`);
const fewest = [...inbound].sort(([, a], [, b]) => a - b).slice(0, 3);
console.log(
  `check:site: inbound links, fewest ${fewest.map(([path, count]) => `${path} ${String(count)}`).join(', ')}`,
);
// `exitCode`, never `process.exit`: exiting drops what a full pipe still has queued.
if (all.length > 0) {
  console.error(all.join('\n'));
  process.exitCode = 1;
} else {
  console.log(
    `check:site: ${String(pages.length)} pages within budget, each with its search head, ${String(EMBEDS.length)} embeds, ${String(sitemapPages.size)} pages linked as the rules say`,
  );
}
