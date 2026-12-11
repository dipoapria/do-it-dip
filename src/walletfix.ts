// Correcting a wallet without a transaction, and deleting a wallet that has transactions. A wallet's balance is its
// opening balance plus its transactions, so a recording mistake is put right by shifting the opening balance: nothing
// appears in the transactions or in Rekap. Deleting a wallet is worked out here as a plan (which transactions go, move
// or stay, and the opening balances that keep the other wallets as they are); the store carries it out. Pure.
import type { Tx, Wallet } from './model.ts';
import { balance } from './stats.ts';

export interface WalletPlan {
  /** Transactions to delete, and changes to make to others. */
  drop: string[]; patch: { id: string; set: Partial<Tx> }[];
  /** New opening balances of wallets that stay. */
  inits: Record<string, number>;
  /** The wallet to remove, whether its name must be kept (records still point at it), and the wallet that takes over. */
  remove?: string; keepName?: boolean; swap?: string;
}

const touches = (t: Tx, id: string) => t.wallet === id || t.to === id;
/** Debt and investment transactions: what is owed or held is worked out from them, so they are never deleted here. */
const special = (t: Tx) => !!(t.debt || t.inv) || [t.wallet, t.to || ''].some((x) => x.startsWith('debt:') || x.startsWith('inv'));

/** The opening balance that makes `w`'s balance `real`. */
export const initFor = (txs: Tx[], w: Wallet, real: number): number => w.init + real - balance(txs, w);

/** A wallet's "Selisih saldo" rows (made by Cocokkan saldo). */
export const adjRows = (txs: Tx[], id: string): Tx[] => txs.filter((t) => t.wallet === id && (t.adj || t.cat === 'selisih' || t.cat === 'selisih_in'));
/** Take those rows away; the balance stays (the opening balance takes over their amounts). */
export function cleanPlan(txs: Tx[], w: Wallet): WalletPlan {
  const ids = new Set(adjRows(txs, w.id).map((t) => t.id));
  return { drop: [...ids], patch: [], inits: { [w.id]: initFor(txs.filter((t) => !ids.has(t.id)), w, balance(txs, w)) } };
}

export type RemoveMode = 'move' | 'keep' | 'all';
/**
 * Delete wallet `id`:
 * - move: its transactions go to `target`, whose balance stays, or (merge) grows by the deleted wallet's balance; a
 *   transfer between the two would become one to itself, so it goes (an admin fee stays as an expense);
 * - keep: only the wallet goes, its transactions stay under its old name;
 * - all: its transactions go too, except debt and investment ones; every other wallet's balance stays as it is.
 * `swap` takes over recurring schedules (for move that is the target).
 */
export function removePlan(txs: Tx[], wallets: Wallet[], id: string, mode: RemoveMode, o: { target?: string; merge?: boolean; swap?: string } = {}): WalletPlan {
  const w = wallets.find((x) => x.id === id)!, mine = txs.filter((t) => touches(t, id));
  const drop = new Set<string>(), patch = new Map<string, Partial<Tx>>();
  if (mode === 'move') {
    const to = o.target!;
    for (const t of mine) {
      const a = t.wallet === id ? to : t.wallet, b = t.to === id ? to : t.to;
      if (t.type === 'tf' && a === b) drop.add(t.id); else patch.set(t.id, { wallet: a, to: b });
    }
    for (const t of txs) if (t.feeOf && drop.has(t.feeOf)) patch.set(t.id, { ...(patch.get(t.id) || {}), feeOf: undefined });
  } else if (mode === 'all') {
    for (const t of mine) if (!special(t)) drop.add(t.id);
    for (const t of txs) if (t.feeOf && drop.has(t.feeOf)) drop.add(t.id); // (a transfer's admin fee goes with it)
  }
  const after = txs.filter((t) => !drop.has(t.id)).map((t) => (patch.has(t.id) ? { ...t, ...patch.get(t.id)! } : t));
  const inits: Record<string, number> = {};
  for (const x of wallets) {
    if (x.id === id) continue;
    const want = balance(txs, x) + (mode === 'move' && o.merge && x.id === o.target ? balance(txs, w) : 0), init = initFor(after, x, want);
    if (init !== x.init) inits[x.id] = init;
  }
  return { drop: [...drop], patch: [...patch].map(([pid, set]) => ({ id: pid, set })), inits, remove: id, keepName: after.some((t) => touches(t, id)), swap: mode === 'move' ? o.target : o.swap };
}

/** What a deletion would do, for the summary shown first. */
export function removeInfo(txs: Tx[], id: string, mode: RemoveMode, target?: string): { total: number; special: number; between: number; transfers: number } {
  const mine = txs.filter((t) => touches(t, id));
  return {
    total: mine.length, special: mode === 'all' ? mine.filter(special).length : 0,
    between: mode === 'move' ? mine.filter((t) => t.type === 'tf' && touches(t, target || '?')).length : 0,
    transfers: mine.filter((t) => t.type === 'tf' && !special(t)).length,
  };
}
