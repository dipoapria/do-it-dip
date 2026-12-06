// Quantities in the manual form (J2): a quantity with its unit and a price per piece or a total (the other one is
// computed), or several items as rows (name, quantity, price per piece). What is saved, and the form state for editing
// a saved transaction again. Pure.

/** `amt`: the line total as it was given (a total for 3 that does not divide evenly), until quantity or price change. */
export interface MRow { name: string; qty: number; unit: string; each: number; amt?: number }
export interface MQty {
  amt: string; note: string;
  /** One item: how many, its unit, what the keypad fills ('each' = price per piece) and that price. */
  qty?: number; unit?: string; target?: 'each' | 'total'; each?: string;
  /** Several items: one row each (null = the normal form). */
  rows?: MRow[] | null;
}
export interface Saved { name: string; amount: number; qty?: number; unit?: string }

export const UNITS = ['buah', 'gelas', 'porsi', 'bungkus', 'kg', 'liter'];
const FRACTION = /^(kg|liter|gram|ons|ml)$/;
/** One step of the − / + buttons: 0,5 for kg and liter, 100 for gram, else 1 (never below one step). */
export function stepQty(q: number, unit: string, dir: 1 | -1): number {
  const s = unit === 'gram' ? 100 : FRACTION.test(unit) ? 0.5 : 1;
  return Math.max(s, Math.round((q + dir * s) / s) * s);
}
/** A typed quantity ("1,5", "2"): a fraction only for weight and volume. */
export function readQtyIn(v: string, unit: string): number | null {
  const q = parseFloat(String(v).replace(',', '.'));
  if (!(q > 0) || q > 9999) return null;
  return q === Math.round(q) || FRACTION.test(unit) ? Math.round(q * 1000) / 1000 : null;
}
export const qtyStr = (q: number) => String(q).replace('.', ',');

const line = (r: MRow) => r.amt ?? Math.round(r.qty * r.each);
/** The record's total: the rows, or quantity × price per piece, or the amount typed. */
export function mTotal(m: MQty): number {
  if (m.rows?.length) return m.rows.reduce((s, r) => s + line(r), 0);
  const q = m.qty || 1;
  if (q !== 1 && (m.target || 'each') === 'each') return Math.round(q * (Number(m.each) || 0));
  return Number(m.amt) || 0;
}
/** The price per piece shown next to the total. */
export function mEach(m: MQty): number {
  const q = m.qty || 1;
  return (m.target || 'each') === 'each' && q !== 1 ? Number(m.each) || 0 : Math.round((Number(m.amt) || 0) / q);
}

/** What is saved: the amount, the note (title) and the items (none for one piece). */
export function mSave(m: MQty, fallback: string): { amount: number; note: string; items?: Saved[] } {
  const title = m.note.trim();
  if (m.rows?.length) {
    const rows = m.rows.filter((r) => r.each > 0);
    const items = rows.map((r, i) => ({ name: r.name.trim() || `Barang ${i + 1}`, amount: line(r), qty: r.qty, ...(r.unit && r.unit !== 'buah' ? { unit: r.unit } : {}) }));
    const note = title ? `${title} · ${items.length} barang` : items.map((x, i) => (i ? x.name.toLowerCase() : x.name)).join(', ') || fallback;
    return { amount: items.reduce((s, x) => s + x.amount, 0), note, items };
  }
  const amount = mTotal(m), q = m.qty || 1, note = title || fallback;
  if (q === 1) return { amount, note };
  return { amount, note, items: [{ name: note, amount, qty: q, ...(m.unit && m.unit !== 'buah' ? { unit: m.unit } : {}) }] };
}

/** The form state for a saved transaction (its items as a quantity or as rows). */
export function mFromTx(t: { amount: number; note: string; items?: Saved[] }): Partial<MQty> {
  const its = t.items || [];
  if (its.length > 1) {
    const title = t.note.match(/^(.+) · \d+ barang$/)?.[1] || '';
    return { note: title, rows: its.map((x) => { const q = x.qty || 1, each = Math.round(x.amount / q); return { name: x.name, qty: q, unit: x.unit || '', each, ...(Math.round(q * each) !== x.amount ? { amt: x.amount } : {}) }; }), qty: 1, unit: '', target: 'each', amt: String(t.amount) };
  }
  if (its.length === 1 && (its[0].qty || 1) !== 1) {
    const q = its[0].qty || 1;
    return { note: t.note, qty: q, unit: its[0].unit || '', target: 'each', each: String(Math.round(its[0].amount / q)), amt: String(t.amount), rows: null };
  }
  return { note: t.note, qty: 1, unit: '', target: 'each', amt: String(t.amount), rows: null };
}

/** Rows from the normal form ("+ Tambah barang"): what was filled becomes the first row, plus an empty one. */
export function toRows(m: MQty): MRow[] {
  const q = m.qty || 1, each = mEach(m) || 0, total = mTotal(m);
  return [{ name: m.note.trim(), qty: q, unit: m.unit || '', each, ...(total && Math.round(q * each) !== total ? { amt: total } : {}) }, { name: '', qty: 1, unit: '', each: 0 }];
}
/** Back to the normal form when one row is left: its name becomes the note. */
export function fromRows(r: MRow): Partial<MQty> {
  const exact = r.amt !== undefined && Math.round(r.qty * r.each) !== r.amt;
  return { rows: null, note: r.name, qty: r.qty, unit: r.unit, target: exact ? 'total' : 'each', each: String(r.each || ''), amt: String(line(r) || '') };
}
