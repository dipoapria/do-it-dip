// Quantities in a sentence: "es teh 3x5rb", "5rb x3", "3 gelas 5rb per gelas", "satunya 5rb", "3 gelas 15rb" (a total),
// "3 es teh 15rb" (a total), "telur 1,5kg 42rb", and several items in one record joined by "+" ("warteg nasi 2x5rb +
// tempe 3x2rb + es teh 4rb"). The amount of each item is its line total (quantity × price per piece). Pure.

export interface QItem { name: string; amount: number; qty: number; unit?: string }
export interface QRead {
  items: QItem[];
  /** The record's total (sum of the lines). */
  total: number;
  /** A price written without "rb" was read as thousands ("3x5" = 3 × 5rb). */
  assumed: boolean;
  /** The place, for the title of a several-item record ("warteg", "warung padang", "di indomaret"). */
  place: string;
  /** The text with quantities and amounts taken out (for the category guess). */
  rest: string;
}

const UNITS = 'gelas|cup|porsi|bungkus|bks|buah|biji|bh|pcs|pc|botol|btl|kaleng|kotak|dus|box|pak|pack|sachet|saset|lembar|lbr|potong|ptg|tusuk|mangkok|mangkuk|piring|ekor|ikat|butir|kg|kilo|gr|gram|ons|liter|ltr|ml';
/** Units that can be a fraction (1,5 kg); pieces, glasses and portions are whole numbers. */
const FRACTION = /^(kg|kilo|gr|gram|ons|liter|ltr|ml)$/;
const UNIT_NAME: Record<string, string> = { bks: 'bungkus', bh: 'buah', pc: 'pcs', btl: 'botol', lbr: 'lembar', ptg: 'potong', mangkuk: 'mangkok', kilo: 'kg', gr: 'gram', ltr: 'liter', saset: 'sachet', box: 'kotak' };
const N = String.raw`(\d+(?:[.,]\d+)?)`;
const A = String.raw`(?:rp\.? ?)?(\d+(?:[.,]\d+)*) ?(ribu|rbu|rb|k|juta|jt|jeti)?(?![a-z0-9])`;
const U = `(${UNITS})`;
/** Places written before the first item ("warteg nasi …"): one word, or two after warung / toko / kedai … */
const PLACE1 = /^(warteg|indomaret|alfamart|alfamidi|superindo|hypermart|lawson|minimarket|angkringan|kfc|mcd|mcdonalds|starbucks|pasar|kantin|cafe|kafe|resto|restoran)$/;
const PLACE2 = /^(warung|toko|kedai|depot|rm|rumah makan|kios|lapak)$/;

const num = (s: string) => parseFloat(s.replace(',', '.'));
function money(n: string, suf: string): { v: number; assumed: boolean } {
  if (/^(rb|ribu|rbu|k)$/.test(suf)) return { v: dec(n) * 1e3, assumed: false };
  if (suf) return { v: dec(n) * 1e6, assumed: false };
  const v = /[.,]\d{3}$/.test(n) || /^\d+$/.test(n) ? parseFloat(n.replace(/[.,]/g, '')) : dec(n);
  return v < 1000 ? { v: v * 1000, assumed: true } : { v, assumed: false };
}
function dec(s: string): number { return /^\d+[.,]\d{1,2}$/.test(s) ? parseFloat(s.replace(',', '.')) : parseFloat(s.replace(/[.,]/g, '')); }
const unitOf = (u?: string) => (u ? UNIT_NAME[u] || u : undefined);
/** A quantity that fits its unit (a fraction only for weight/volume), else null. */
function qtyOk(q: number, unit?: string): number | null {
  if (!(q > 0) || q > 999) return null;
  if (q !== Math.round(q) && !(unit && FRACTION.test(unit))) return null;
  return q;
}
const cut = (s: string, m: RegExpMatchArray) => s.slice(0, m.index!) + ' ' + s.slice(m.index! + m[0].length);
const clean = (s: string) => s.replace(/\s+/g, ' ').trim();

/** One item: quantity, unit, line total and what is left of the text (its name). */
function readOne(seg: string): { item: Omit<QItem, 'name'>; assumed: boolean; name: string; counted: boolean } | null {
  let s = ' ' + seg + ' ', m: RegExpMatchArray | null;
  // "3x5rb", "3 gelas x 5rb", "2kg x 28rb"
  if ((m = s.match(new RegExp(String.raw`(?<![\d.,])${N}\s*${U}?\s*[x×*]\s*${A}`)))) {
    const unit = unitOf(m[2]), q = qtyOk(num(m[1]), unit);
    if (q) { const p = money(m[3], m[4] || ''); return { item: { amount: Math.round(q * p.v), qty: q, unit }, assumed: p.assumed, name: cut(s, m), counted: true }; }
  }
  // "5rb x3", "5rb x 3 gelas"
  if ((m = s.match(new RegExp(String.raw`${A}\s*[x×*]\s*${N}\s*${U}?(?![a-z0-9])`)))) {
    const unit = unitOf(m[4]), q = qtyOk(num(m[3]), unit);
    if (q) { const p = money(m[1], m[2] || ''); return { item: { amount: Math.round(q * p.v), qty: q, unit }, assumed: p.assumed, name: cut(s, m), counted: true }; }
  }
  // a price per piece: "5rb per gelas", "5rb/gelas", "@5rb", "satunya 5rb", "per gelas 5rb"
  const perA = s.match(new RegExp(String.raw`${A}\s*(?:per|\/)\s*(?:${U}|buah|biji)?(?![a-z0-9])`));
  const perB = perA ? null : s.match(new RegExp(String.raw`(?:@|satunya|sebiji|sebuah|per\s+(?:${U}|buah|biji))\s*${A}`));
  const per = perA || perB;
  // a count: "3 gelas", "1,5 kg" (else a bare number before the name: "3 es teh 15rb")
  const cnt = (t: string) => t.match(new RegExp(String.raw`(?<![\d.,])${N}\s*${U}(?![a-z0-9])`)) || t.match(/^\s*(\d{1,2})\s+(?!(?:bulan|bln|hari|minggu|tahun|thn|orang|org|kali|jam|menit|malam|x)\b)(?=[a-z])/);
  if (per) {
    const amt = perA ? money(perA[1], perA[2] || '') : money(perB![2], perB![3] || '');
    const rest = cut(s, per), c = cnt(rest);
    const unit = unitOf(c?.[2] || (perA ? perA[3] : perB![1])), q = c ? qtyOk(num(c[1]), unit) : 1;
    if (q) return { item: { amount: Math.round(q * amt.v), qty: q, unit }, assumed: amt.assumed, name: c ? cut(rest, c) : rest, counted: !!c };
  }
  // a count and a total: "3 gelas 15rb", "telur 2kg 56rb", "3 es teh 15rb"
  const c = cnt(s);
  if (c) {
    const rest = cut(s, c), a = rest.match(new RegExp(A));
    const unit = unitOf(c[2]), q = qtyOk(num(c[1]), unit);
    if (a && /\d/.test(a[0]) && q) { const p = money(a[1], a[2] || ''); return { item: { amount: Math.round(p.v), qty: q, unit }, assumed: p.assumed, name: cut(rest, a), counted: true }; }
  }
  // no count: one piece at that price
  const a = s.match(new RegExp(A));
  if (a && /\d/.test(a[0])) { const p = money(a[1], a[2] || ''); return { item: { amount: Math.round(p.v), qty: 1 }, assumed: p.assumed, name: cut(s, a), counted: false }; }
  return null;
}

/**
 * Quantities in a sentence (already without its date, wallet, split and fee), or null when there is nothing to
 * count: one item with a quantity of 1 is an ordinary record. `stop` takes the small words out of the names.
 */
export function readQty(text: string, stop: RegExp): QRead | null {
  const t = ' ' + text.toLowerCase().replace(/\s+/g, ' ') + ' ';
  const segs = t.split(/\s\+\s|(?<=\S)\+(?=\S)|\s\+(?=\S)|(?<=\S)\+\s/).map((x) => x.trim()).filter(Boolean);
  if (!segs.length) return null;
  // the place: "… di warteg" at the end, or "warteg nasi …" / "warung padang nasi …" at the start
  let place = '';
  const last = segs[segs.length - 1], dm = last.match(/\bdi ([a-z]+(?: [a-z]+)?)\s*$/);
  if (segs.length > 1 && dm && !/\d/.test(dm[1])) { place = dm[1]; segs[segs.length - 1] = last.slice(0, dm.index).trim(); }
  const reads = segs.map(readOne);
  if (reads.some((r) => !r)) return null; // (an item without a price: not split into items)
  const items: QItem[] = reads.map((r) => ({ name: clean(r!.name.replace(stop, ' ').replace(/[^a-z0-9&\- ]/g, ' ')), ...r!.item }));
  if (segs.length === 1 && !(reads[0]!.counted && items[0].qty !== 1)) return null;
  if (!place && segs.length > 1) {
    const ws = items[0].name.split(' ');
    const two = PLACE2.test(ws[0]) && ws.length >= 3, one = PLACE1.test(ws[0]) && ws.length >= 2;
    if (two || one) { place = ws.slice(0, two ? 2 : 1).join(' '); items[0].name = ws.slice(two ? 2 : 1).join(' '); }
  }
  for (const it of items) { it.name = it.name ? it.name.charAt(0).toUpperCase() + it.name.slice(1) : 'Barang'; if (!it.unit) delete it.unit; }
  const rest = clean([place, ...reads.map((r) => r!.name)].join(' '));
  return { items, total: items.reduce((s, it) => s + it.amount, 0), assumed: reads.some((r) => r!.assumed), place, rest: ' ' + rest + ' ' };
}

/** "3 gelas × 5rb" / "1,5 kg × 28rb" / "3 × 5rb" (the price per piece rounded to the rupiah). */
export function qtyText(it: { qty?: number; unit?: string; amount: number }, money: (n: number) => string): string {
  const q = it.qty || 1, each = Math.round(it.amount / q);
  return `${String(q).replace('.', ',')}${it.unit ? ' ' + it.unit : ''} × ${money(each)}`;
}
