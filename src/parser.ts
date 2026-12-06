// Natural-language transaction parser (Bahasa Indonesia) + live highlighting of recognised words.
import { addDays, pad, esc } from './format.ts';
import { CATS, KW, KW_IN, kwBest, type TxType } from './model.ts';
import { histHit, type HistHit } from './smart.ts';
import { SPLIT_RE, splitCount } from './split.ts';
import { readQty, type QItem } from './qtyparse.ts';

export interface WalletAlias { id: string; aliases: string[] }
export interface ParseCtx {
  today: string;
  learned: Record<string, { cat: string; sub: string }>;
  wallets: WalletAlias[];
  defaults: { bank: string; cash: string };
  /** Extra keyword rules of the current book, checked before the general ones. */
  kw?: [RegExp, string, string][];
  /** Words that keep ending up in one subcategory (see smart.ts). */
  hist?: Record<string, HistHit>;
}
export interface Parsed {
  raw: string; amount: number; assumed: boolean; type: TxType;
  cat: string | null; sub: string | null; wallet: string; to: string | null;
  date: string; note: string; learned: boolean;
  /** Guessed from the person's history: the word and how often it was saved there. */
  hist?: { word: string; n: number };
  /** Admin fee written in the sentence ("admin 2,5rb"); only used for transfers. */
  fee?: number;
  /** "bagi 3": the amount is my share of `total`, split between `n` people. */
  split?: { n: number; total: number };
  /** Quantities ("es teh 3x5rb") or several items in one record ("nasi 2x5rb + tempe 3x2rb"): each line's total. */
  items?: QItem[];
  /** The place written with several items ("warteg"), used for the title. */
  place?: string;
}

const reEsc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export function walletSource(w: WalletAlias): string {
  const alts = w.aliases.filter(Boolean).slice().sort((a, b) => b.length - a.length).map((a) => reEsc(a.toLowerCase()).replace(/\s+/g, ' ?'));
  return '\\b(' + alts.join('|') + ')\\b';
}

export const DATE_RE = /\b(\d{1,2} ?hari (yang )?lalu|kemarin|kemaren|kmrn|kmarin|(tgl|tanggal) ?\d{1,2}|hari ini|tadi( pagi| siang| sore| malam)?|barusan)\b/;
export const AMT_RE = /(?:rp\.? ?)?(\d+(?:[.,]\d+)*) ?(ribu|rbu|rb|k|juta|jt|jeti)?(?![a-z0-9])/;
/** "admin 2,5rb", "biaya admin 2500", "+ admin 6.500", "fee 1rb": a transfer's admin fee. */
const FEE_RE = /(?:\+\s*)?\b(biaya admin|biaya transfer|biaya|admin|adm|fee)\s*(?:nya)?\s*(?:rp\.?\s*)?(\d+(?:[.,]\d+)*)\s*(ribu|rbu|rb|k)?(?![a-z0-9])/;
/** A fee is small: "2,5" and "3" mean thousands, "500" means Rp500, "2500" means Rp2.500. */
function feeValue(num: string, suf: string): number {
  if (suf) return Math.round(decNum(num) * 1e3);
  if (/[.,]\d{3}$/.test(num) || /^\d+$/.test(num)) { const v = parseFloat(num.replace(/[.,]/g, '')); return v < 100 ? v * 1000 : v; }
  return Math.round(decNum(num) * 1e3);
}
const STOP = /\b(pakai|pake|pakek|via|lewat|dari|ke|dengan|dgn|bayar|byr|buat|untuk|utk|beli|masuk|sebesar|seharga|harga|di|rp|transfer|tf|topup|top up|isi saldo|isi|saldo|tarik|pindah|uang|duit)\b/g;
const TF_WORDS = /\b(transfer|tf|pindah|top ?up|topup|isi saldo|isi|tarik tunai|tarik|nabung|tabungan)\b/;
const TF_ONE = /\b(top ?up|topup|isi|tarik|nabung|tabungan)\b/;

function decNum(s: string): number {
  return /^\d+[.,]\d{1,2}$/.test(s) ? parseFloat(s.replace(',', '.')) : parseFloat(s.replace(/[.,]/g, ''));
}
const blank = (t: string, idx: number, len: number) => t.slice(0, idx) + ' '.repeat(len) + t.slice(idx + len);

export function parseLine(raw: string, ctx: ParseCtx): Parsed {
  const { today } = ctx;
  let t = ' ' + raw.toLowerCase().replace(/\s+/g, ' ').trim() + ' ';
  const r: Parsed = { raw, amount: 0, assumed: false, type: 'out', cat: null, sub: null, wallet: ctx.defaults.cash, to: null, date: today, note: '', learned: false };

  let m: RegExpMatchArray | null;
  if ((m = t.match(/\b(\d{1,2}) ?hari (yang )?lalu\b/))) { r.date = addDays(today, -Number(m[1])); t = t.replace(m[0], ' '); }
  else if ((m = t.match(/\b(kemarin|kemaren|kmrn|kmarin)\b/))) { r.date = addDays(today, -1); t = t.replace(m[0], ' '); }
  else if ((m = t.match(/\b(tgl|tanggal) ?(\d{1,2})\b/))) {
    const d = Math.max(1, Math.min(Number(m[2]), 31));
    r.date = today.slice(0, 8) + pad(d);
    if (r.date > today) r.date = today;
    t = t.replace(m[0], ' ');
  }
  t = t.replace(/\b(tadi|barusan|td|hari ini)( pagi| siang| sore| malam)?\b/g, ' ');

  const found: { k: string; idx: number; from: boolean; to: boolean }[] = [];
  for (const w of ctx.wallets) {
    const mm = t.match(new RegExp(walletSource(w)));
    if (mm && mm.index !== undefined) {
      const idx = mm.index, before = t.slice(Math.max(0, idx - 6), idx);
      found.push({ k: w.id, idx, from: /dari $/.test(before), to: /\bke $/.test(before) });
      t = blank(t, idx, mm[0].length);
    }
  }
  found.sort((a, b) => a.idx - b.idx);

  // "makan bareng 300rb bagi 3": the count of people is not an amount
  const sm = t.match(SPLIT_RE), splitN = sm ? splitCount(sm) : 0;
  if (sm && sm.index !== undefined && splitN) t = blank(t, sm.index, sm[0].length);
  // "admin 2,5rb" / "biaya 2500" / "fee 6.500": the admin fee of a transfer, taken out before reading the amount;
  // when it is the only number on the line ("admin bank 15rb" is an expense of its own) it is the amount instead
  const fm = t.match(FEE_RE), full = t;
  if (fm && fm.index !== undefined) { r.fee = feeValue(fm[2], fm[3] || ''); t = blank(t, fm.index, fm[0].length); if (!/\d/.test(t)) { t = full; delete r.fee; } }

  // quantities ("3x5rb", "3 gelas 15rb") and several items joined by "+": the amount is the sum of the lines
  const qr = readQty(t, STOP);
  if (qr) {
    r.amount = qr.total; r.assumed = qr.assumed; r.items = qr.items; if (qr.place) r.place = qr.place; t = qr.rest;
    // several items: the category is guessed from the place and the dearest item ("warteg nasi + … + es teh" is a meal)
    if (qr.items.length > 1) { const top = qr.items.slice().sort((a, b) => b.amount - a.amount)[0]; t = ' ' + [qr.place, top.name.toLowerCase()].filter(Boolean).join(' ') + ' '; }
  }
  const re = new RegExp(AMT_RE.source, 'g');
  let best: { v: number; score: number; assumed: boolean; s: string; idx: number } | null = null;
  let mm2: RegExpExecArray | null;
  while (!qr && (mm2 = re.exec(t))) {
    const num = mm2[1], suf = mm2[2] || '';
    let v: number, assumed = false;
    if (/^(rb|ribu|rbu|k)$/.test(suf)) v = decNum(num) * 1e3;
    else if (suf) v = decNum(num) * 1e6;
    else {
      v = /[.,]\d{3}$/.test(num) || /^\d+$/.test(num) ? parseFloat(num.replace(/[.,]/g, '')) : decNum(num);
      if (v < 1000) { v *= 1000; assumed = true; }
    }
    const score = (suf ? 3 : 0) + (/rp/.test(mm2[0]) ? 2 : 0) + (!assumed ? 1 : 0);
    if (!best || score > best.score || (score === best.score && v > best.v)) best = { v, score, assumed, s: mm2[0], idx: mm2.index };
  }
  if (best) { r.amount = Math.round(best.v); r.assumed = best.assumed; t = blank(t, best.idx, best.s.length); }
  const splitTotal = splitN && r.amount ? r.amount : 0;

  if (TF_WORDS.test(t) && (found.length >= 2 || (found.length === 1 && TF_ONE.test(t)))) {
    r.type = 'tf';
    let from = found.find((f) => f.from), to = found.find((f) => f.to);
    if (found.length >= 2) { from = from || found.find((f) => f !== to); to = to || found.find((f) => f !== from); }
    else { const f = found[0]; if (f.from) { from = f; to = undefined; } else { to = f; from = undefined; } }
    r.to = to ? to.k : ctx.defaults.cash;
    r.wallet = from ? from.k : ctx.defaults.bank;
    if (r.wallet === r.to) {
      const other = ctx.wallets.find((w) => w.id !== r.wallet);
      r.to = other ? other.id : r.to;
    }
    // The UI turns 'Transfer' into a friendly note with wallet names ("Isi saldo GoPay").
    if (r.fee !== undefined && !(r.fee > 0)) delete r.fee;
    r.note = /\btarik\b/.test(raw.toLowerCase()) ? 'Tarik tunai' : /\b(nabung|tabungan)\b/.test(raw.toLowerCase()) ? 'Tabungan' : 'Transfer';
    delete r.items; delete r.place;
    return r;
  }
  if (found.length) r.wallet = found[0].k;

  const words: string[] = t.match(/[a-z]+/g) || [];
  let hit: { cat: string; sub: string } | null = null;
  // what the user taught: phrases ("sewa kos") win over single words, longer ones first
  for (const k of Object.keys(ctx.learned).sort((a, b) => b.length - a.length)) {
    if (k.includes(' ') ? new RegExp('\\b' + reEsc(k).replace(/ /g, '\\s+') + '\\b').test(t) : words.includes(k)) { hit = { ...ctx.learned[k] }; r.learned = true; break; }
  }
  if (hit && !CATS[hit.cat]) { hit = null; r.learned = false; } // taught a category that no longer exists
  // built-in rules never lead into a category the user has hidden
  const open = (c: string) => !!CATS[c] && !CATS[c].hidden;
  // then the person's own habits (from saved transactions), then the book's words, then the built-in word list
  if (!hit) { const h = histHit(t, ctx.hist); if (h && open(h.cat)) { hit = { cat: h.cat, sub: h.sub }; r.hist = { word: h.word, n: h.n }; } }
  if (!hit) for (const [rx, c, s] of ctx.kw || []) if (open(c) && rx.test(t)) { hit = { cat: c, sub: s }; break; }
  if (!hit) {
    const b = kwBest(t, KW_IN.filter(([, c]) => open(c)), KW.filter(([, c]) => open(c)));
    // "terima", "dapat", "masuk": money coming in, unless the best word is itself income
    if (/\b(terima|dapat|dapet|diterima|pemasukan|jual|masuk)\b/.test(t) && !(b && CATS[b.cat]?.inc)) hit = { cat: 'masuk_lain', sub: 'Lainnya' };
    else if (b) hit = { cat: b.cat, sub: b.sub };
  }
  if (!hit) hit = { cat: 'lain', sub: 'Lainnya' };
  // the user may have removed or replaced that subcategory
  if (!CATS[hit.cat].subs.includes(hit.sub)) hit.sub = CATS[hit.cat].subs[0];
  r.cat = hit.cat; r.sub = hit.sub; r.type = CATS[r.cat]?.inc ? 'in' : 'out';
  delete r.fee;
  if (splitTotal && r.type === 'out') { r.split = { n: splitN, total: splitTotal }; r.amount = Math.round(splitTotal / splitN); }
  if (!found.length) r.wallet = r.type === 'in' ? ctx.defaults.bank : ctx.defaults.cash;
  const note = t.replace(STOP, ' ').replace(/[^a-z0-9&\- ]/g, ' ').replace(/\s+/g, ' ').trim();
  r.note = note ? note.charAt(0).toUpperCase() + note.slice(1) : (r.sub || '');
  // with items: one item is named as itself; several are titled by the place ("Warteg · 3 barang") or their names
  if (r.items) {
    const its = r.items;
    r.note = its.length === 1 ? its[0].name : r.place ? `${r.place.charAt(0).toUpperCase() + r.place.slice(1)} · ${its.length} barang` : its.map((x, i) => (i ? x.name.toLowerCase() : x.name)).join(', ');
  }
  return r;
}

const COUNT_WORD = /^\s*(bulan|bln|hari|minggu|tahun|thn|kali|orang|org|pcs|buah|bungkus|bks|porsi|kg|gr|gram|liter|lot|lembar|botol|kaleng|dus|pak|pack|gelas|cup|biji|potong|tusuk|mangkok|mangkuk|piring|ekor|ikat|butir|sachet|ons|ml|kotak|box)\b/i;
const SKIP_KEY = new Set(['bulan', 'bln', 'hari', 'minggu', 'tahun', 'thn', 'kali', 'untuk', 'buat', 'bayar', 'beli', 'yang', 'dan', 'dari', 'pakai', 'tunai', 'rupiah']);
/**
 * What to remember when the user corrects a category: the first two meaningful words of the note ("Sewa kos 3 bulan"
 * → "sewa kos"), so "sewa mobil" is not swept along; a one-word note is remembered as that word.
 */
/** True when the note contains one of the remembered fixed-expense phrases (whole words). */
export function fixedMatch(note: string, keys: string[] | undefined): boolean {
  const t = ' ' + note.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim() + ' ';
  return (keys || []).some((k) => k && t.includes(' ' + k + ' '));
}
export function learnKey(note: string): string {
  const ws = (note.toLowerCase().match(/[a-z]+/g) || []).filter((w) => w.length >= 3 && !SKIP_KEY.has(w));
  return ws.slice(0, 2).join(' ');
}

export function parseText(text: string, ctx: ParseCtx): Parsed[] {
  return text.split(/\n|;/).map((s) => s.trim()).filter(Boolean).map((line) => parseLine(line, ctx));
}

/** HTML for the layer behind the textarea: recognised words wrapped in <mark>. `prev` lets new marks flash once. */
export function highlightHTML(text: string, ctx: ParseCtx, prev: Set<string> | null): { html: string; seen: Set<string> } {
  const ranges: { s: number; e: number; cls: string; pri: number }[] = [];
  const add = (src: string, cls: string, pri: number) => {
    const re = new RegExp(src, 'gi');
    let m: RegExpExecArray | null;
    while ((m = re.exec(text))) {
      if (!m[0].length) { re.lastIndex++; continue; }
      let s = m.index, e = s + m[0].length;
      while (text[s] === ' ' && s < e) s++;
      while (text[e - 1] === ' ' && e > s) e--;
      if (e > s) ranges.push({ s, e, cls, pri });
    }
  };
  add(DATE_RE.source, 'h-date', 5);
  ctx.wallets.forEach((w) => add(walletSource(w), 'h-wal', 4));
  add(AMT_RE.source, 'h-amt', 3);
  (ctx.kw || []).concat(KW_IN, KW).forEach(([re]) => add(re.source, 'h-cat', 2));
  Object.keys(ctx.learned).forEach((w) => add('\\b' + reEsc(w) + '\\b', 'h-cat', 2));
  ranges.sort((a, b) => b.pri - a.pri || a.s - b.s);
  const taken: typeof ranges = [];
  for (const r of ranges) {
    if (r.cls === 'h-amt' && !/\d/.test(text.slice(r.s, r.e))) continue;
    // "3 bulan", "2 orang", "5 kg": a count, not money
    if (r.cls === 'h-amt' && /^\d{1,3}$/.test(text.slice(r.s, r.e).trim()) && COUNT_WORD.test(text.slice(r.e))) continue;
    // "3x5rb" / "5rb x3": the 3 is how many, not money
    if (r.cls === 'h-amt' && /^\d{1,3}$/.test(text.slice(r.s, r.e).trim()) && (/^\s*[x×*]\s*\d/i.test(text.slice(r.e)) || /[x×*]\s*$/i.test(text.slice(Math.max(0, r.s - 2), r.s)))) continue;
    if (!taken.some((x) => r.s < x.e && r.e > x.s)) taken.push(r);
  }
  taken.sort((a, b) => a.s - b.s);
  const seen = new Set<string>();
  let out = '', i = 0;
  for (const r of taken) {
    const word = text.slice(r.s, r.e), key = r.cls + ':' + word.toLowerCase();
    seen.add(key);
    out += esc(text.slice(i, r.s)) + `<mark class="${r.cls}${prev && !prev.has(key) ? ' nw' : ''}">${esc(word)}</mark>`;
    i = r.e;
  }
  return { html: out + esc(text.slice(i)) + '\n', seen };
}
