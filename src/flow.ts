// Money in, money out and money moved in a period: what the Masuk/Keluar numbers are made of.
// The rules match stats(): transfers are neither income nor expense, and an expense needs a category.
import type { Tx } from './model.ts';
import { CATS } from './model.ts';
import { addMonths } from './format.ts';

export type Flow = 'in' | 'out';

/** Transactions behind a Masuk or Keluar total. `key` is a day, month or year prefix; `until` cuts a period short. */
export function flowList(txs: Tx[], flow: Flow, key: string, until = ''): Tx[] {
  return txs.filter((t) => t.type === flow && (flow === 'in' || !!t.cat) && t.date.startsWith(key) && (!until || t.date <= until));
}
/** The category a transaction is grouped under (a category that no longer exists goes to the general one). */
export function flowCat(t: Tx): string {
  return t.cat && CATS[t.cat] ? t.cat : t.type === 'in' ? 'masuk_lain' : 'lain';
}

export interface Part { k: string; v: number; n: number }
/** Totals per group, largest first. */
export function partsBy(list: Tx[], key: (t: Tx) => string): Part[] {
  const g = new Map<string, Part>();
  for (const t of list) { const k = key(t), p = g.get(k) || { k, v: 0, n: 0 }; p.v += t.amount; p.n++; g.set(k, p); }
  return [...g.values()].sort((a, b) => b.v - a.v || b.n - a.n);
}
export const total = (list: { amount: number }[]): number => list.reduce((s, t) => s + t.amount, 0);

/** A part of a whole as a percentage; a small part that is not nothing reads "<1%", not "0%". */
export const share = (v: number, of: number): string => { const p = of ? (v / of) * 100 : 0; return p > 0 && p < 0.5 ? '<1%' : Math.round(p) + '%'; };

/** The last `n` months up to `mk` (never before `first`), with their income. */
export function incomeMonths(txs: Tx[], mk: string, n: number, first: string): { mk: string; v: number }[] {
  const out: { mk: string; v: number }[] = [];
  for (let k = addMonths(mk, 1 - n); k <= mk; k = addMonths(k, 1)) if (k >= first) out.push({ mk: k, v: total(flowList(txs, 'in', k)) });
  return out;
}

/** Wallets behind debts and investments, which are not wallets the user moves money between. */
const pseudo = (id: string | null | undefined): boolean => !id || id.startsWith('debt:') || id.startsWith('inv:') || id === 'inv-open';
export interface Route { k: string; from: string; to: string; v: number; n: number }
export interface Moves { list: Tx[]; n: number; total: number; fee: number; routes: Route[] }
/**
 * Transfers between the user's own wallets, cash withdrawals and top-ups. Debt and investment moves are left out,
 * and so are moves to or from the wallets in `skip` (securities accounts).
 */
export function moves(txs: Tx[], key: string, skip: (id: string) => boolean = () => false): Moves {
  const list = txs.filter((t) => t.type === 'tf' && !t.debt && !t.inv && t.date.startsWith(key)
    && !pseudo(t.wallet) && !pseudo(t.to) && !skip(t.wallet) && !skip(t.to!));
  const ids = new Set(list.map((t) => t.id)), g = new Map<string, Route>();
  for (const t of list) { const k = t.wallet + '>' + t.to, r = g.get(k) || { k, from: t.wallet, to: t.to!, v: 0, n: 0 }; r.v += t.amount; r.n++; g.set(k, r); }
  return {
    list, n: list.length, total: total(list), fee: total(txs.filter((t) => t.feeOf && ids.has(t.feeOf))),
    routes: [...g.values()].sort((a, b) => b.n - a.n || b.v - a.v),
  };
}
