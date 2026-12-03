// Dwit's counting: which transactions a Query is about, with the same book-keeping rules as Rekap.
// - Spending is money out with a category (transfers between own wallets, investments and loans are not spending).
// - A receipt split into categories counts once; asking about one product counts that product's line only.
// - A shared bill counts my part. Pure: no storage or UI.
import type { Tx } from '../model.ts';
import { inSpan, type Span, type Tod } from './when.ts';
import { matchAll, type Lex } from './lexicon.ts';
import type { Query } from './parse.ts';

export interface Hit {
  t: Tx;
  /** What counts: the matching receipt products, the whole receipt (all its parts), or the transaction. */
  amt: number;
  /** Matching receipt products (name, line price, quantity), when the match was on products. */
  items: { name: string; amount: number; qty?: number }[];
  /** All parts of a receipt split by category. */
  rcpt?: string;
}
export interface Period { span: Span | null; wd?: number; tod?: Tod }

/** The period a query filters on: the first real period, plus a weekday ("hari Sabtu") or time of day. */
export function periodOf(q: Query): Period {
  const real = q.spans.filter((s) => s.unit !== 'wd' && s.unit !== 'now');
  let span = real[0] || null, wd: number | undefined;
  const wdS = q.spans.find((s) => s.unit === 'wd');
  if (wdS) wd = wdS.wd;
  // "belanja hari Sabtu bulan ini": the bare weekday filters the other period
  if (span && span.bare && real.length > 1) { wd = span.wd; span = real[1]; }
  return { span, wd, tod: span?.tod };
}

const isSpend = (t: Tx) => t.type === 'out' && !!t.cat;
const isSystem = (t: Tx) => t.cat === 'selisih' || t.cat === 'selisih_in';

/** Every transaction the query is about (any period), newest first. */
export function select(q: Query, lex: Lex): Hit[] {
  const out: Hit[] = [];
  const byRcpt = new Map<string, Hit>();
  const flow = q.flow || (q.units.length ? undefined : 'out');
  for (const d of lex.docs) {
    const t = d.t;
    if (q.book !== 'all' && (t.book || 'pribadi') !== q.book) continue;
    if (flow === 'out' && !isSpend(t)) continue;
    if (flow === 'in' && t.type !== 'in') continue;
    if (q.units.length && isSystem(t)) continue;
    if (q.wallets.length && !q.wallets.includes(t.wallet) && !(t.to && q.wallets.includes(t.to))) continue;
    let items: Hit['items'] = [];
    if (q.units.length) {
      const m = matchAll(d, q.units);
      if (!m.ok) continue;
      items = m.items.map((i) => t.items![i]);
    }
    const amt = items.length ? items.reduce((s, it) => s + it.amount, 0) : t.amount;
    // one receipt split by category is one purchase (unless the question is about some of its products)
    if (t.rcpt && !items.length) {
      const h = byRcpt.get(t.rcpt);
      if (h) { h.amt += amt; if (t.amount > h.t.amount) h.t = t; continue; }
      const nh: Hit = { t, amt, items, rcpt: t.rcpt };
      byRcpt.set(t.rcpt, nh); out.push(nh); continue;
    }
    out.push({ t, amt, items });
  }
  const res = out.filter((h) => (q.min === undefined || h.amt >= q.min) && (q.max === undefined || h.amt <= q.max));
  return res.sort((a, b) => (a.t.date < b.t.date ? 1 : a.t.date > b.t.date ? -1 : (b.t.createdAt || 0) - (a.t.createdAt || 0)));
}

/** The hits inside a period (and weekday / time of day). */
export function within(hits: Hit[], p: Period): Hit[] {
  return hits.filter((h) => inSpan(h.t.date, h.t.createdAt, p.span) && (p.wd === undefined || new Date(h.t.date + 'T00:00:00Z').getUTCDay() === p.wd));
}
export const total = (hs: Hit[]) => hs.reduce((s, h) => s + h.amt, 0);

/** Spending per category, largest first. */
export function byCat(hs: Hit[]): { cat: string; amt: number; n: number }[] {
  const m = new Map<string, { cat: string; amt: number; n: number }>();
  for (const h of hs) { const k = h.t.cat || '-'; const e = m.get(k) || { cat: k, amt: 0, n: 0 }; e.amt += h.amt; e.n++; m.set(k, e); }
  return [...m.values()].sort((a, b) => b.amt - a.amt);
}
