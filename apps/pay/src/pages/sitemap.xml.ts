import type { APIRoute } from 'astro';
import { ROUTES } from '../routes.ts';
import { NOINDEX_PATHS } from '../seo/noindex.ts';
import { sitemapXml } from '../seo/sitemap.ts';
import { SITE } from '../site.config.ts';

export const GET: APIRoute = () =>
  new Response(sitemapXml(ROUTES, SITE.origin, NOINDEX_PATHS), {
    headers: { 'Content-Type': 'application/xml; charset=utf-8' },
  });
