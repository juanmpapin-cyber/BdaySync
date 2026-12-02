import { isContributor } from './eligibility';
import type { Collection, Contributor, Id, Person } from './types';

export interface CollectionTotals {
  expected: number;
  collected: number;
  pending: number;
  giftCost: number;
  balance: number;
}

function amountOf(c: Collection, who: Contributor): number {
  return who.amount ?? c.amountPerPerson;
}

export function collectionTotals(c: Collection): CollectionTotals {
  const all = Object.values(c.contributors);
  const expected = all.reduce((sum, who) => sum + amountOf(c, who), 0);
  const collected = all.filter((who) => who.paid).reduce((sum, who) => sum + amountOf(c, who), 0);
  const giftCost = c.giftCost ?? 0;
  return { expected, collected, pending: expected - collected, giftCost, balance: collected - giftCost };
}

/**
 * Deja como aportantes a toda la oficina que participa, menos el cumpleañero.
 * Conserva lo marcado (pagó, monto distinto) de quienes ya estaban.
 */
export function syncContributors(
  c: Collection | undefined,
  people: Person[],
  birthdayPersonId: Id,
  defaultAmount: number,
): Collection {
  const base: Collection = c ?? { amountPerPerson: defaultAmount, contributors: {} };
  const contributors: Record<Id, Contributor> = {};
  for (const p of people) {
    if (p.id === birthdayPersonId || !isContributor(p)) continue;
    const previous = base.contributors[p.id];
    contributors[p.id] = previous === undefined ? { name: p.name, paid: false } : { ...previous, name: p.name };
  }
  return { ...base, contributors };
}

/** La colecta ya empezó: alguien pagó, hay un monto distinto o se cargó algo del regalo. */
export function hasCollectionActivity(c: Collection | undefined): boolean {
  if (c === undefined) return false;
  const filled = (s: string | undefined) => s !== undefined && s.trim() !== '';
  return Object.values(c.contributors).some((who) => who.paid || who.amount !== undefined)
    || c.giftCost !== undefined || filled(c.giftDescription) || filled(c.notes);
}
