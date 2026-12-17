import type { Catalog, Package } from '@nano/contracts';
import { servicePriceLabel } from '../booking/summary';
import { t } from '../i18n';
import { money } from '../i18n/format';

export const PACKAGES_TAB = 'packages';
const cents = (c: number) => money(c / 100);

export type PriceRow =
  | { kind: 'service'; id: string; name: string; price: string }
  | { kind: 'option'; key: string; label: string }
  | { kind: 'sub'; key: string; label: string }
  | { kind: 'package'; id: string; name: string; price: string; sessions: string; save: string | null };

/** PRC-01 tabs: every category with a live treatment, in the clinic's order, then Packages when any is for sale. */
export function priceTabs(catalog: Catalog, packages: Package[]): { id: string; name: string }[] {
  const tabs = catalog.categories.filter((c) => catalog.services.some((s) => s.categoryId === c.id && s.status === 'live')).map((c) => ({ id: c.id, name: c.name }));
  return packages.some((p) => p.status === 'live') ? [...tabs, { id: PACKAGES_TAB, name: t('prc.packages') }] : tabs;
}

/**
 * PRC-01 rows for one tab: each live treatment with its price ("Free · Call or text" for a contact one, D-QA-71) and
 * its option rows ("Full face · $550"), the men's set under "Men" when it has any. Packages: price, sessions and
 * "Save $90 on 6 single visits" (CONTENT-IMPORT §5; hidden without a regular price).
 */
/** NF-23: a `from` area reads "From $X", as TRT-05. */
const areaPrice = (a: { kind: string; price: number }) => (a.kind === 'from' ? `${t('price.from')} ${money(a.price)}` : money(a.price));

export function priceRows(catalog: Catalog, packages: Package[], tab: string, consultationCAD: number | null): PriceRow[] {
  if (tab === PACKAGES_TAB)
    return packages
      .filter((p) => p.status === 'live')
      .map((p) => {
        const saved = p.regularCents != null ? p.regularCents - p.priceCents : 0;
        return { kind: 'package', id: p.id, name: p.name, price: cents(p.priceCents), sessions: t('prc.sessions', { count: p.sessions }), save: saved > 0 ? t('prc.save', { amount: cents(saved), count: p.sessions }) : null };
      });
  const rows: PriceRow[] = [];
  for (const s of catalog.services.filter((x) => x.categoryId === tab && x.status === 'live')) {
    rows.push({ kind: 'service', id: s.id, name: s.name, price: servicePriceLabel(s, consultationCAD) });
    for (const a of s.areas?.women ?? []) rows.push({ kind: 'option', key: `${s.id}:w:${a.name}`, label: `${a.name} · ${areaPrice(a)}` });
    if (s.areas?.men.length) {
      rows.push({ kind: 'sub', key: `${s.id}:men`, label: t('prc.men') });
      for (const a of s.areas.men) rows.push({ kind: 'option', key: `${s.id}:m:${a.name}`, label: `${a.name} · ${areaPrice(a)}` });
    }
  }
  return rows;
}
