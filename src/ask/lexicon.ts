// Dwit's vocabulary, learned from the person's own records: every word and short phrase in notes, receipt names and
// receipt products, how often each appears, and what a subject word in a question stands for — a word in the notes
// ("bakso"), a seller ("pak budi"), a subcategory ("bensin"), a category ("makan"), with typos and spelling variants
// forgiven. Pure: no storage or UI.
import type { Tx, Wallet } from '../model.ts';
import { CATS } from '../model.ts';
import { DICT } from '../dict.ts';
import { dist, HONORIFICS, norm, STOP, typoBudget, VERBS } from './text.ts';

export interface Doc { t: Tx; text: string; items: string[] }
export interface Lex {
  docs: Doc[];
  /** Phrase (1–3 words) → number of transactions that contain it. */
  df: Map<string, number>;
  /** Single words, most used first (for typo matching). */
  uni: string[];
  wallets: { id: string; name: string; re: RegExp }[];
}

const pad = (s: string) => ' ' + s + ' ';
const grams = (ws: string[], out: Set<string>) => {
  for (let i = 0; i < ws.length; i++) for (let n = 1; n <= 3 && i + n <= ws.length; n++) out.add(ws.slice(i, i + n).join(' '));
};
const reEsc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export function buildLex(txs: Tx[], wallets: Wallet[]): Lex {
  const docs: Doc[] = [], df = new Map<string, number>(), uf = new Map<string, number>();
  for (const t of txs) {
    const text = norm([t.note || '', t.rcptName || ''].join(' '));
    const items = (t.items || []).map((it) => norm(it.name));
    docs.push({ t, text: pad(text), items: items.map(pad) });
    const g = new Set<string>();
    grams(text.split(' ').filter(Boolean), g);
    for (const it of items) grams(it.split(' ').filter(Boolean), g);
    for (const p of g) { df.set(p, (df.get(p) || 0) + 1); if (!p.includes(' ') && /^[a-z]{3,}$/.test(p)) uf.set(p, (uf.get(p) || 0) + 1); }
  }
  const uni = [...uf.entries()].sort((a, b) => b[1] - a[1]).map(([w]) => w);
  const ws = wallets.map((w) => {
    const names = [w.name, ...(w.aliases || [])].map((x) => norm(x)).filter((x) => x.length >= 2).sort((a, b) => b.length - a.length);
    return { id: w.id, name: w.name, re: new RegExp(String.raw`(?:^|\s)(?:(?:pakai|pake|pakek|dari|lewat|via|dengan|ke|di|rekening|rek|akun|dompet|saldo) )?(${names.map(reEsc).join('|')})(?=\s|$)`) };
  });
  return { docs, df, uni, wallets: ws };
}

/* ---------------- what a subject word stands for ---------------- */
export type Unit =
  /** Any of these phrases in a note, receipt name or receipt product. */
  | { k: 'w'; any: string[]; label: string }
  /** A subcategory, or any of these phrases. */
  | { k: 'sub'; cat: string; sub: string; any: string[]; label: string }
  /** A whole category. */
  | { k: 'cat'; cat: string; label: string };

/** Words that name a whole category. */
const CAT_WORDS: Record<string, string> = {
  makan: 'makan', makanan: 'makan', kuliner: 'makan', 'makan minum': 'makan', 'makan dan minum': 'makan',
  transport: 'transport', transportasi: 'transport', kendaraan: 'transport', perjalanan: 'transport',
  belanja: 'belanja', belanjaan: 'belanja', shopping: 'belanja',
  'tempat tinggal': 'rumah', rumah: 'rumah', hunian: 'rumah',
  tagihan: 'tagihan', hiburan: 'hiburan', kesehatan: 'kesehatan', pendidikan: 'pendidikan', sekolah: 'pendidikan',
  keluarga: 'keluarga', asuransi: 'asuransi', pajak: 'asuransi', sosial: 'sosial', ibadah: 'sosial', amal: 'sosial',
  'biaya admin': 'biaya', admin: 'biaya', gaji: 'gaji', gajian: 'gaji', salary: 'gaji', bonus: 'bonus', honor: 'bonus',
};
/** Everyday words for a subcategory that are not its name. */
const SUB_WORDS: Record<string, [string, string]> = {
  ojol: ['transport', 'Ojek online'], ojek: ['transport', 'Ojek online'], bbm: ['transport', 'Bensin'],
  jajan: ['makan', 'Jajan'], jajanan: ['makan', 'Jajan'], ngemil: ['makan', 'Jajan'], cemilan: ['makan', 'Jajan'], camilan: ['makan', 'Jajan'],
  minuman: ['makan', 'Kopi & minuman'], ngopi: ['makan', 'Kopi & minuman'], delivery: ['makan', 'Pesan antar'],
  kos: ['rumah', 'Sewa & kos'], kost: ['rumah', 'Sewa & kos'], sewa: ['rumah', 'Sewa & kos'], kontrakan: ['rumah', 'Sewa & kos'],
  pulsa: ['tagihan', 'Internet & pulsa'], kuota: ['tagihan', 'Internet & pulsa'], internet: ['tagihan', 'Internet & pulsa'], wifi: ['tagihan', 'Internet & pulsa'],
  langganan: ['hiburan', 'Langganan'], subscription: ['hiburan', 'Langganan'], liburan: ['hiburan', 'Jalan-jalan'],
  sedekah: ['sosial', 'Infaq & sedekah'], infaq: ['sosial', 'Infaq & sedekah'], infak: ['sosial', 'Infaq & sedekah'], zakat: ['sosial', 'Infaq & sedekah'],
  cicilan: ['tagihan', 'Cicilan & paylater'], paylater: ['tagihan', 'Cicilan & paylater'],
};
const subKey = (cat: string, sub: string) => cat + '|' + sub;
/** Subcategory names as phrases ("ojek online", "kopi dan minuman"), and their one-word heads ("bensin", "parkir"). */
function subNames(): Map<string, [string, string]> {
  const m = new Map<string, [string, string]>();
  for (const [k, c] of Object.entries(CATS)) {
    if (c.system) continue;
    for (const s of c.subs) { const n = norm(s); if (n && n !== 'lainnya' && !m.has(n)) m.set(n, [k, s]); }
  }
  return m;
}
/** A category or subcategory named in words ("makan", "jajan", "kopi & minuman", "kategori belanja"), or null. */
export function catTarget(phrase: string): { cat: string; sub?: string } | null {
  const p = norm(phrase).replace(/^(kategori|subkategori|sub kategori|sub)\s+/, '').trim();
  if (!p) return null;
  if (CAT_WORDS[p]) return { cat: CAT_WORDS[p] };
  for (const [k, c] of Object.entries(CATS)) if (!c.system && norm(c.n) === p) return { cat: k };
  const sn = subNames().get(p);
  if (sn) return { cat: sn[0], sub: sn[1] };
  if (SUB_WORDS[p]) return { cat: SUB_WORDS[p][0], sub: SUB_WORDS[p][1] };
  return null;
}
/** Built-in words of the category guess (dict.ts) → their subcategory. */
let DICT_MAP: Map<string, [string, string]> | null = null;
function dictMap(): Map<string, [string, string]> {
  if (DICT_MAP) return DICT_MAP;
  DICT_MAP = new Map();
  for (const e of DICT) for (const w of e.words) { const n = norm(w); if (n && !DICT_MAP.has(n)) DICT_MAP.set(n, [e.cat, e.sub]); }
  return DICT_MAP;
}

const catLabel = (k: string) => CATS[k]?.n || k;
const has = (lex: Lex, p: string) => (lex.df.get(p) || 0) > 0;
/** The word without "-nya", "-an", "-lah", "-kah" when that is the form in the notes. */
function stem(w: string, lex: Lex): string | null {
  for (const suf of ['nya', 'lah', 'kah', 'an', 'pun']) if (w.length > suf.length + 2 && w.endsWith(suf) && has(lex, w.slice(0, -suf.length))) return w.slice(0, -suf.length);
  return null;
}
/** The closest word in the notes for a typo ("bkaso" → "bakso"), or a word it starts ("indomar" → "indomaret"). */
export function nearWord(w: string, lex: Lex): string | null {
  const budget = typoBudget(w);
  let best: string | null = null, bd = 99;
  if (budget) for (const u of lex.uni) { if (Math.abs(u.length - w.length) > budget) continue; const d = dist(w, u, budget); if (d <= budget && d < bd) { best = u; bd = d; if (d === 1) break; } }
  if (best) return best;
  if (w.length >= 4) { const pre = lex.uni.find((u) => u.startsWith(w) && u.length - w.length <= 6); if (pre) return pre; }
  return null;
}

export interface Resolved { units: Unit[]; unknown: string[]; notes: string[]; alts: { label: string; units: Unit[] }[] }

/**
 * Subject words of a question (stop words and time phrases already removed, in order) → what they stand for.
 * Honorific + name stays together ("pak budi"); word pairs that are used together in the notes stay together
 * ("nasi goreng", "janji jiwa"); category and subcategory names become those; the rest are words in the notes.
 */
export function resolve(words: string[], lex: Lex): Resolved {
  const r: Resolved = { units: [], unknown: [], notes: [], alts: [] };
  const sn = subNames();
  // "kategori makan", "subkategori bensin": the person names the category
  const joined = words.join(' ');
  const named = joined.match(/^(?:kategori|kategorinya|subkategori|sub kategori|sub)\s+(.+)$/);
  if (named) {
    const want = named[1];
    const sub = sn.get(want) || [...sn.entries()].find(([n]) => n.startsWith(want) || dist(n, want, 2) <= 2)?.[1];
    const cat = Object.keys(CATS).find((k) => !CATS[k].system && (norm(CATS[k].n) === want || norm(CATS[k].n).startsWith(want) || k === want || CAT_WORDS[want] === k));
    if (/^kategori/.test(named[0]) && cat) { r.units.push({ k: 'cat', cat, label: catLabel(cat) }); return r; }
    if (sub) { r.units.push({ k: 'sub', cat: sub[0], sub: sub[1], any: [], label: sub[1] }); return r; }
    if (cat) { r.units.push({ k: 'cat', cat, label: catLabel(cat) }); return r; }
  }
  // segment: honorific pairs, then the best pairs / triples used together in the notes, then single words
  const ws = words.filter((w) => w && !/^\d+([.,]\d+)?$/.test(w));
  const segs: string[] = [];
  for (let i = 0; i < ws.length;) {
    if (HONORIFICS.has(ws[i]) && ws[i + 1] && !STOP.has(ws[i + 1])) { segs.push(ws[i] + ' ' + ws[i + 1]); i += 2; continue; }
    let took = 0;
    for (const n of [3, 2]) {
      if (i + n > ws.length) continue;
      const p = ws.slice(i, i + n).join(' ');
      if (HONORIFICS.has(ws[i + n - 1])) continue;
      const parts = ws.slice(i, i + n).map((w) => lex.df.get(w) || 0);
      const dfp = lex.df.get(p) || 0;
      if ((dfp >= 1 && dfp >= 0.5 * Math.min(...parts)) || sn.has(p) || CAT_WORDS[p] || dictMap().has(p) && n === 2 && dfp >= 1) { segs.push(p); took = n; break; }
      if (sn.has(p) || CAT_WORDS[p]) { segs.push(p); took = n; break; }
    }
    if (took) { i += took; continue; }
    segs.push(ws[i]); i++;
  }
  for (const p of segs) {
    const u = unitFor(p, lex, sn, r);
    if (u) r.units.push(u); else r.unknown.push(p);
  }
  return r;
}

function unitFor(p: string, lex: Lex, sn: Map<string, [string, string]>, r: Resolved): Unit | null {
  const inNotes = has(lex, p);
  // a category name ("makan", "transportasi") counts the whole category; a note-only reading is offered
  const cat = CAT_WORDS[p];
  if (cat && CATS[cat]) {
    const u: Unit = { k: 'cat', cat, label: catLabel(cat) };
    const s = sn.get(p);
    if (s && s[0] === cat) r.alts.push({ label: `Hanya sub ${s[1]}`, units: [{ k: 'sub', cat: s[0], sub: s[1], any: [], label: s[1] }] });
    return u;
  }
  // a subcategory's name ("bensin", "parkir", "ojek online") or an everyday word for one ("ojol", "pulsa")
  const s = sn.get(p) || SUB_WORDS[p];
  if (s && CATS[s[0]] && CATS[s[0]].subs.includes(s[1])) {
    const exact = norm(s[1]) === p;
    if (exact || !inNotes) return { k: 'sub', cat: s[0], sub: s[1], any: [p], label: p };
    // "pulsa" is in the notes: count those notes, offer the whole subcategory
    r.alts.push({ label: `Semua ${s[1]}`, units: [{ k: 'sub', cat: s[0], sub: s[1], any: [], label: s[1] }] });
    return { k: 'w', any: [p], label: p };
  }
  if (inNotes) {
    const d = dictMap().get(p) || dictMap().get(p.split(' ')[0]);
    if (d && CATS[d[0]]?.subs.includes(d[1]) && !/^(Makan|Lainnya|Kebutuhan harian|Belanja online)$/.test(d[1])) r.alts.push({ label: `Semua ${d[1]}`, units: [{ k: 'sub', cat: d[0], sub: d[1], any: [], label: d[1] }] });
    return { k: 'w', any: [p], label: p };
  }
  // "baksonya", "jajanan": the form the notes use
  const st = !p.includes(' ') ? stem(p, lex) : null;
  if (st) return { k: 'w', any: [st], label: st };
  // a known word of the category guess that is not in the notes ("pertalite" → Bensin)
  const d = dictMap().get(p);
  if (d && CATS[d[0]]?.subs.includes(d[1])) {
    r.notes.push(`Belum ada catatan bertuliskan “${p}”, jadi aku pakai subkategori ${d[1]}.`);
    return { k: 'sub', cat: d[0], sub: d[1], any: [p], label: d[1] };
  }
  // a typo of a word in the notes
  if (!p.includes(' ')) {
    const near = nearWord(p, lex);
    if (near) { r.notes.push(`Aku anggap “${p}” maksudnya “${near}”.`); return { k: 'w', any: [near], label: near }; }
  } else if (HONORIFICS.has(p.split(' ')[0])) {
    // "pak budi" never written: maybe the name has a typo ("pak bdui")
    const [h, name] = p.split(' ');
    const near = nearWord(name, lex);
    if (near && has(lex, h + ' ' + near)) { r.notes.push(`Aku anggap “${p}” maksudnya “${h} ${near}”.`); return { k: 'w', any: [h + ' ' + near], label: h + ' ' + near }; }
    if (has(lex, name)) return { k: 'w', any: [name], label: p };
    return { k: 'w', any: [p], label: p };
  } else {
    // a pair never written together: each word on its own (AND), when each is known
    const parts = p.split(' ');
    if (parts.every((w) => has(lex, w))) return { k: 'w', any: [p], label: p };
  }
  return null;
}

/* ---------------- matching ---------------- */
export interface Match { doc: Doc; items: number[] }
/** Whether a transaction stands for a unit, and which receipt products of it do. */
export function matchUnit(d: Doc, u: Unit): { ok: boolean; items: number[] } {
  if (u.k === 'cat') return { ok: d.t.cat === u.cat, items: [] };
  const words = u.any.map(pad);
  const items: number[] = [];
  d.items.forEach((it, i) => { if (words.some((w) => it.includes(w))) items.push(i); });
  const inText = words.some((w) => d.text.includes(w));
  if (u.k === 'sub' && d.t.cat === u.cat && d.t.sub === u.sub) return { ok: true, items: [] };
  return { ok: inText || items.length > 0, items: inText ? [] : items };
}
/** A multi-word phrase never written together also matches when all its words are there (each unit is AND-ed). */
export function matchAll(d: Doc, units: Unit[]): { ok: boolean; items: number[] } {
  let items: number[] | null = null;
  for (const u of units) {
    let m = matchUnit(d, u);
    if (!m.ok && u.k === 'w' && u.any.length === 1 && u.any[0].includes(' ') && !HONORIFICS.has(u.any[0].split(' ')[0])) {
      const parts = u.any[0].split(' ');
      if (parts.every((w) => d.text.includes(pad(w)))) m = { ok: true, items: [] };
    }
    if (!m.ok) return { ok: false, items: [] };
    if (m.items.length) items = items ? items.filter((i) => m.items.includes(i)) : m.items;
  }
  return { ok: true, items: items || [] };
}

/** Ways a subject word is narrowed in the notes ("bakso" → "pak budi", "solo"): readings to offer as "maksud lain". */
export function variants(word: string, docs: Doc[], lex?: Lex): { phrase: string; n: number; name: boolean }[] {
  const w = pad(word), counts = new Map<string, Set<string>>();
  for (const d of docs) {
    const texts = d.text.includes(w) ? [d.text] : d.items.filter((it) => it.includes(w));
    for (const tx of texts) {
      const ws = tx.trim().split(' ');
      const seen = new Set<string>();
      for (let i = 0; i < ws.length; i++) {
        if (HONORIFICS.has(ws[i]) && ws[i + 1] && !STOP.has(ws[i + 1])) seen.add(ws[i] + ' ' + ws[i + 1]);
        if (ws[i] === word && ws[i + 1] && /^[a-z]{3,}$/.test(ws[i + 1]) && !STOP.has(ws[i + 1]) && !VERBS.has(ws[i + 1]) && !HONORIFICS.has(ws[i + 1])) {
          let ph = ws[i + 1];
          const w2 = ws[i + 2], df1 = lex?.df.get(ph) || 0;
          if (w2 && /^[a-z]{3,}$/.test(w2) && !STOP.has(w2) && lex && (lex.df.get(ph + ' ' + w2) || 0) >= 0.8 * df1) ph += ' ' + w2;
          seen.add(ph);
        }
      }
      for (const s of seen) { if (!counts.has(s)) counts.set(s, new Set()); counts.get(s)!.add(d.t.id); }
    }
  }
  return [...counts.entries()].map(([phrase, ids]) => ({ phrase, n: ids.size, name: HONORIFICS.has(phrase.split(' ')[0]) })).filter((v) => v.n >= 1).sort((a, b) => b.n - a.n);
}

export { subKey };
