import { describe, expect, it } from 'vitest';
import { embedHeadOf, headOf } from './head.ts';

const paths = { en: '/time-card-calculator', es: '/es/calculadora-de-horas-trabajadas' };
const text = { title: 'T', description: 'D' };
const site = { origin: 'https://x.test', indexable: true };

describe('headOf', () => {
  it('gives a page its canonical and leaves it indexable', () => {
    expect(headOf(paths, 'es', text, site)).toMatchObject({
      canonical: 'https://x.test/es/calculadora-de-horas-trabajadas',
    });
    expect(headOf(paths, 'es', text, site)).not.toHaveProperty('robots');
  });

  it('gives an English-only page its canonical too', () => {
    const single = headOf({ en: '/military-time/1500' }, 'en', text, site, new Set());
    expect(single).toMatchObject({ canonical: 'https://x.test/military-time/1500' });
    expect(single).not.toHaveProperty('robots');
  });

  it('gives a Spanish-only page its canonical too', () => {
    const single = headOf({ es: '/es/fechas/x' }, 'es', text, site);
    expect(single).toMatchObject({ canonical: 'https://x.test/es/fechas/x' });
    expect(single).not.toHaveProperty('robots');
  });

  // the noindex experiment: a page of a templated family leaves the index but passes its links on
  it('keeps a page of a noindexed family out of the index, its canonical its own', () => {
    const tail = { en: '/pay/how-many-hours-is-9am-to-5pm', es: '/es/pago/x' };
    const noindexed = new Set([tail.en]);
    expect(headOf(tail, 'en', text, site, noindexed)).toMatchObject({
      canonical: 'https://x.test/pay/how-many-hours-is-9am-to-5pm',
      robots: 'noindex, follow',
    });
    expect(headOf(paths, 'en', text, site, noindexed)).not.toHaveProperty('robots');
  });

  it('reads the noindex families of the switch by default', () => {
    expect(
      headOf({ en: '/states/texas', es: '/es/estados/texas' }, 'es', text, site),
    ).toMatchObject({ robots: 'noindex, follow' });
  });

  it('keeps a closed site noindex without follow, as the 404', () => {
    expect(headOf(paths, 'en', text, { ...site, indexable: false })).toMatchObject({
      robots: 'noindex',
    });
  });
});

describe('embedHeadOf', () => {
  // an embed is the full page in another site's frame: search sees the full page only
  it('points an embed at the full page it embeds and keeps it out of search', () => {
    expect(embedHeadOf(paths, 'en', text, site)).toMatchObject({
      canonical: 'https://x.test/time-card-calculator',
      robots: 'noindex',
    });
  });

  it('switches language to the other embed', () => {
    expect(embedHeadOf(paths, 'en', text, site).other).toBe(
      '/embed/es/calculadora-de-horas-trabajadas',
    );
    expect(embedHeadOf(paths, 'es', text, site).other).toBe('/embed/time-card-calculator');
  });
});
