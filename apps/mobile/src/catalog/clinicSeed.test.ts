import type { Catalog, Package, Service } from '@nano/contracts';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { bookableService, inVisit, servicePriceLabel } from '../booking/summary';
import { priceRows, priceTabs } from './prices';
import { searchCatalog } from './search';

// NANO-17: the imported clinic catalogue (content/clinic-2026-12/seed), shaped as GET /v1/catalog sends it.
const SEED = join(__dirname, '../../../../content/clinic-2026-12/seed');
const read = <T>(name: string) => JSON.parse(readFileSync(join(SEED, `${name}.json`), 'utf8')) as T;
type Tuple = [string, number, 'fixed' | 'from'];
type SeedService = Omit<Service, 'categoryId' | 'durationLabel' | 'durationMin' | 'perArea' | 'areas' | 'suitabilityArticle' | 'bookVia' | 'steps'> & {
  category_id: string;
  duration_label: string | null;
  duration_min: number | null;
  per_area: boolean;
  areas: { women: Tuple[]; men: Tuple[]; maxAreasPerVisit: number } | null;
  book_via: 'fresha' | 'contact';
  _web?: { visit?: { title: string; text: string }[] };
};
const area = ([name, price, kind]: Tuple) => ({ name, price, kind });
const services: Service[] = read<SeedService[]>('services').map((s) => ({
  id: s.id,
  categoryId: s.category_id,
  name: s.name,
  aliases: s.aliases,
  concerns: s.concerns,
  description: s.description,
  price: s.price,
  durationLabel: s.duration_label,
  durationMin: s.duration_min,
  perArea: s.per_area,
  areas: s.areas ? { women: s.areas.women.map(area), men: s.areas.men.map(area), maxAreasPerVisit: s.areas.maxAreasPerVisit } : null,
  photo: null,
  status: 'live',
  professionals: [],
  faq: [],
  care: [],
  suitabilityArticle: null,
  facts: null,
  steps: s._web?.visit ?? [],
  bookVia: s.book_via,
  sample: false,
}));
const catalog: Catalog = {
  categories: read<{ id: string; name: string }[]>('categories').map((c) => ({ id: c.id, name: c.name, photo: null })),
  concerns: read<{ id: string; name: string; home_rank: number | null }[]>('concerns').map((c) => ({ id: c.id, name: c.name, homeRank: c.home_rank })),
  services,
  professionals: [],
};
const packages: Package[] = read<{ id: string; name: string; service_id: string; sessions: number; price_cents: number; regular_cents: number | null }[]>('packages').map((p) => ({
  id: p.id,
  name: p.name,
  serviceId: p.service_id,
  sessions: p.sessions,
  priceCents: p.price_cents,
  regularCents: p.regular_cents,
  validityMonths: null,
  status: 'live',
  terms: [],
  sample: false,
}));
const CONTACT = ['svc_phone_consult', 'svc_laser_consult', 'svc_antiwrinkle_consult', 'svc_antiwrinkle_followup'];

describe('imported catalogue (CONTENT-IMPORT §5, D-QA-66, D-QA-71)', () => {
  it('searching "botox" finds "Anti-wrinkle injections" (alias only, never the shown name)', () => {
    const r = searchCatalog(catalog, 'botox');
    expect(r.alias?.service.name).toBe('Anti-wrinkle injections');
    expect(r.results.map((s) => s.name)).toContain('Anti-wrinkle injections');
    expect(services.some((s) => /botox/i.test(s.name))).toBe(false);
  });

  it('the 4 Call-or-text services read "Free · Call or text" and can never enter a visit', () => {
    const contact = services.filter((s) => s.bookVia === 'contact');
    expect(contact.map((s) => s.id).sort()).toEqual([...CONTACT].sort());
    for (const s of contact) {
      expect(servicePriceLabel(s, 20)).toBe('Free · Call or text');
      expect(inVisit(s)).toBe(false);
      expect(bookableService(catalog, s.id)).toBeUndefined();
    }
    expect(bookableService(catalog, 'svc_hifu')?.name).toBe('12D HIFU');
  });

  it('PRC-01: tabs follow the clinic categories then Packages; HIFU lists its 11 areas; laser has the Men set; SQT package saves $101', () => {
    expect(priceTabs(catalog, packages).map((t) => t.name)).toEqual([...catalog.categories.map((c) => c.name), 'Packages']);
    const skin = priceRows(catalog, packages, 'skin-tightening', 20);
    expect(skin[0]).toEqual({ kind: 'service', id: 'svc_hifu', name: '12D HIFU', price: 'From $150' });
    expect(skin.filter((r) => r.kind === 'option' && r.key.startsWith('svc_hifu:'))).toHaveLength(11);
    expect(skin).toContainEqual({ kind: 'option', key: 'svc_hifu:w:Full face', label: 'Full face · $550' });
    const laser = priceRows(catalog, packages, 'laser', 20);
    expect(laser).toContainEqual({ kind: 'sub', key: 'svc_laser:men', label: 'Men' });
    const consult = services.find((s) => s.id === 'svc_laser_consult')!;
    expect(priceRows(catalog, packages, consult.categoryId, 20)).toContainEqual({ kind: 'service', id: 'svc_laser_consult', name: 'Laser hair removal consultation', price: 'Free · Call or text' });
    const pk = priceRows(catalog, packages, 'packages', 20);
    expect(pk).toContainEqual({ kind: 'package', id: 'pkg_sqt_4', name: 'Biomicroneedling SQT · 4 sessions', price: '$1,299', sessions: '4 sessions', save: 'Save $101 on 4 single visits' });
    expect(pk).toContainEqual({ kind: 'package', id: 'pkg_laser_underarms_6', name: 'Laser · Underarms · 6 sessions', price: '$330', sessions: '6 sessions', save: 'Save $90 on 6 single visits' });
    expect(pk.find((r) => r.kind === 'package' && r.id === 'pkg_prp_hair_4')).toMatchObject({ save: null });
  });

  it('every per-area service respects maxAreasPerVisit; only laser has a men list', () => {
    const perArea = services.filter((s) => s.areas);
    expect(perArea.every((s) => s.areas!.maxAreasPerVisit >= 1)).toBe(true);
    expect(perArea.filter((s) => s.areas!.men.length).map((s) => s.id)).toEqual(['svc_laser']);
  });
});
