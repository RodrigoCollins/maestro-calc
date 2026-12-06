import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { formatViolations } from '../e2e/axe-report.ts';
import { NOINDEX_PATHS } from '../../../apps/pay/src/seo/noindex.ts';
import { PAGES } from './pages.ts';

const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

for (const { path, lang } of PAGES) {
  test.describe(path, () => {
    test('serves the page in its language with no console error', async ({ page }) => {
      const errors: string[] = [];
      page.on('console', (message) => {
        if (message.type() === 'error') errors.push(message.text());
      });
      page.on('pageerror', (error) => errors.push(error.message));
      const response = await page.goto(path);
      expect(response?.status()).toBe(200);
      await expect(page.locator('html')).toHaveAttribute('lang', lang);
      await expect(page.locator('h1')).toHaveCount(1);
      expect(errors).toEqual([]);
    });

    test('fits a phone with no horizontal scroll', async ({ page }) => {
      await page.goto(path);
      const width = await page.evaluate(() => document.documentElement.scrollWidth);
      expect(width).toBeLessThanOrEqual(390);
    });

    test('has no WCAG A or AA violation', async ({ page }) => {
      await page.goto(path);
      const { violations } = await new AxeBuilder({ page }).withTags(TAGS).analyze();
      expect(violations, formatViolations(path, violations)).toEqual([]);
    });

    test('links to the same page in the other language', async ({ page }) => {
      await page.goto(path);
      const other = page.locator('header a.lang');
      const href = await other.getAttribute('href');
      expect(href).not.toBeNull();
      const response = await page.goto(href ?? '');
      expect(response?.status()).toBe(200);
      await expect(page.locator('html')).toHaveAttribute('lang', lang === 'en' ? 'es' : 'en');
    });

    // One load per page and its own test: a loop over every page in one test outgrew the timeout.
    test('describes itself in its head: link preview, structured data and open to search engines', async ({
      page,
    }) => {
      await page.goto(path);
      const meta = (property: string) =>
        page.locator(`meta[property="${property}"]`).getAttribute('content');
      expect(await meta('og:title')).toBe(await page.title());
      expect(await meta('og:description')).toBe(
        await page.locator('meta[name="description"]').getAttribute('content'),
      );
      expect(await meta('og:image')).toBe('https://cuentahoras.com/og.png');
      type LdNode = { '@type'?: string; url?: string };
      const document = JSON.parse(
        (await page.locator('script[type="application/ld+json"]').textContent()) ?? '{}',
      ) as LdNode & { '@graph'?: LdNode[] };
      // a home is one WebSite node; every other page leads a @graph its BreadcrumbList follows
      const data = document['@graph']?.[0] ?? document;
      expect(['WebSite', 'WebApplication', 'Article', 'CollectionPage']).toContain(data['@type']);
      expect(data.url).toBe(await page.locator('link[rel="canonical"]').getAttribute('href'));
      await expect(page.locator('meta[name="robots"]')).toHaveCount(0);
    });
  });
}

test('answers an unknown path with the 404 page', async ({ page }) => {
  const response = await page.goto('/no-such-page');
  expect(response?.status()).toBe(404);
  await expect(page.locator('h1')).toHaveText('Page not found');
});

test('links every live calculator card of the home to a page that answers', async ({ page }) => {
  for (const home of ['/', '/es']) {
    await page.goto(home);
    const hrefs = await page
      .locator('.tools a')
      .evaluateAll((links) => links.map((link) => link.getAttribute('href') ?? ''));
    expect(hrefs.length).toBeGreaterThan(0);
    for (const href of hrefs) expect((await page.request.get(href)).status(), href).toBe(200);
  }
});

test('links every page to the methodology of its language, and it shows the worked examples', async ({
  page,
}) => {
  for (const [path, method] of [
    ['/', '/methodology'],
    ['/es', '/es/metodologia'],
  ] as const) {
    await page.goto(path);
    await page.locator(`footer a[href="${method}"]`).click();
    await expect(page).toHaveURL(new RegExp(`${method}$`));
    // four time card weeks, seven weeks of the overtime calculator, five hours conversions, then
    // four PTO accruals, four shift differential weeks, then six tipped weeks (two in Arizona)
    await expect(page.locator('.examples')).toHaveCount(6);
    await expect(page.locator('.examples').first().locator('li')).toHaveCount(4);
    await expect(page.locator('.examples li').first()).toContainText('$1,193.50');
    // the overtime weeks: federal, two in California, Alaska, two in Nevada and Colorado
    await expect(page.locator('.examples').nth(1).locator('li')).toHaveCount(7);
    await expect(page.locator('.examples').nth(1).locator('li').nth(1)).toContainText('$968.00');
    await expect(page.locator('.examples').nth(1).locator('li').nth(4)).toContainText('$660.00');
    await expect(page.locator('.examples').nth(1).locator('li').nth(6)).toContainText('$990.00');
    await expect(page.locator('.examples').nth(2).locator('li')).toHaveCount(5);
    await expect(page.locator('.examples').nth(2).locator('li').nth(1)).toContainText('8.25');
    await expect(page.locator('.examples').nth(3).locator('li')).toHaveCount(4);
    await expect(page.locator('.examples').nth(3).locator('li').nth(1)).toContainText('4.62');
    await expect(page.locator('.examples').nth(4).locator('li')).toHaveCount(4);
    await expect(page.locator('.examples').nth(4).locator('li').nth(1)).toContainText('$1,092.00');
    await expect(page.locator('.examples').last().locator('li')).toHaveCount(6);
    await expect(page.locator('.examples').last().locator('li').nth(1)).toContainText('$54.80');
    await expect(page.locator('.examples').last().locator('li').nth(5)).toContainText('$400.80');
  }
});

// the noindex experiment (apps/pay/src/seo/noindex.ts): the pages of the noindexed families are out
test('serves a sitemap with every indexed page and robots that point to it', async ({
  request,
}) => {
  const sitemap = await request.get('/sitemap.xml');
  expect(sitemap.status()).toBe(200);
  const xml = await sitemap.text();
  for (const { path } of PAGES) {
    const loc = `<loc>https://cuentahoras.com${path === '/' ? '/' : path}</loc>`;
    if (NOINDEX_PATHS.has(path)) expect(xml, path).not.toContain(loc);
    else expect(xml, path).toContain(loc);
  }
  const robots = await request.get('/robots.txt');
  expect(await robots.text()).toContain('Sitemap: https://cuentahoras.com/sitemap.xml');
});

test('sends the security headers with every page', async ({ request }) => {
  for (const { path } of PAGES) {
    const response = await request.get(path);
    expect(response.headers()['content-security-policy'], path).toContain("script-src 'self'");
    expect(response.headers()['x-content-type-options'], path).toBe('nosniff');
  }
});

test('serves the shared link preview image as a PNG', async ({ request }) => {
  expect((await request.get('/og.png')).headers()['content-type']).toBe('image/png');
});

test('serves the pages of the noindexed families as noindex, follow, canonical their own', async ({
  request,
}) => {
  for (const { path } of PAGES) {
    const response = await request.get(path);
    expect(response.status(), path).toBe(200);
    const html = await response.text();
    const robots = /<meta name="robots" content="([^"]*)"/.exec(html)?.[1];
    expect(robots, path).toBe(NOINDEX_PATHS.has(path) ? 'noindex, follow' : undefined);
    expect(html, path).toContain(
      `<link rel="canonical" href="https://cuentahoras.com${path === '/' ? '/' : path}">`,
    );
  }
});

test('keeps the 404 page out of search engines', async ({ page }) => {
  await page.goto('/no-such-page');
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
});
