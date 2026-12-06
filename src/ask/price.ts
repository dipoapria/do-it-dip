// Dwit's prices (stage 2a): what one unit cost (per kg, per liter, per porsi, per gelas) for each product, kept apart
// by seller and variant ("bakso Pak Budi", "bakso urat Pak Budi" and "mie ayam bakso" are three products), and how it
// moved: up or down against an earlier purchase, cheapest and dearest, the average, and which prices went up.
// Pure: no storage or UI.
import { norm, pick, rs, titleish } from './text.ts';
import { addD, BLN, daysFrom, fmtDay, fmtRange, sayDay, type Span } from './when.ts';
import type { Hit } from './run.ts';
import type { Answer, Row } from './say.ts';
import type { Read } from './parse.ts';

/* ---------------- amounts: "1/4 kg", "250 gr", "2 porsi", "sekilo", "setengah liter" ---------------- */
export type Base = 'kg' | 'l' | 'n';
/** An amount bought: n in base units (kg, liter) or pieces, the unit to show, and how it was written. */
export interface Qty { n: number; base: Base; unit: string; said: string }

const UNIT: Record<string, [Base, number, string]> = {
  kg: ['kg', 1, 'kg'], kilo: ['kg', 1, 'kg'], kilogram: ['kg', 1, 'kg'], g: ['kg', 0.001, 'kg'], gr: ['kg', 0.001, 'kg'], gram: ['kg', 0.001, 'kg'], grm: ['kg', 0.001, 'kg'], ons: ['kg', 0.1, 'kg'],
  l: ['l', 1, 'liter'], lt: ['l', 1, 'liter'], ltr: ['l', 1, 'liter'], liter: ['l', 1, 'liter'], litre: ['l', 1, 'liter'], ml: ['l', 0.001, 'liter'], cc: ['l', 0.001, 'liter'],
  porsi: ['n', 1, 'porsi'], prs: ['n', 1, 'porsi'], piring: ['n', 1, 'porsi'], mangkok: ['n', 1, 'mangkok'], mangkuk: ['n', 1, 'mangkok'],
  pcs: ['n', 1, 'pcs'], pc: ['n', 1, 'pcs'], buah: ['n', 1, 'pcs'], bh: ['n', 1, 'pcs'], biji: ['n', 1, 'pcs'], butir: ['n', 1, 'butir'], btr: ['n', 1, 'butir'],
  bungkus: ['n', 1, 'bungkus'], bks: ['n', 1, 'bungkus'], bgks: ['n', 1, 'bungkus'], sachet: ['n', 1, 'sachet'], saset: ['n', 1, 'sachet'], renteng: ['n', 1, 'renteng'], renceng: ['n', 1, 'renteng'],
  botol: ['n', 1, 'botol'], btl: ['n', 1, 'botol'], kaleng: ['n', 1, 'kaleng'], gelas: ['n', 1, 'gelas'], cup: ['n', 1, 'gelas'],
  potong: ['n', 1, 'potong'], ptg: ['n', 1, 'potong'], tusuk: ['n', 1, 'tusuk'], ikat: ['n', 1, 'ikat'], lembar: ['n', 1, 'lembar'], lbr: ['n', 1, 'lembar'], ekor: ['n', 1, 'ekor'], sisir: ['n', 1, 'sisir'],
  dus: ['n', 1, 'dus'], kardus: ['n', 1, 'dus'], kotak: ['n', 1, 'kotak'], pack: ['n', 1, 'pack'], lusin: ['n', 12, 'pcs'], kodi: ['n', 20, 'pcs'],
};
const NUMW: Record<string, number> = { setengah: 0.5, seperempat: 0.25, satu: 1, dua: 2, tiga: 3, empat: 4, lima: 5, enam: 6, tujuh: 7, delapan: 8, sembilan: 9, sepuluh: 10 };
const UNIT_RE = Object.keys(UNIT).sort((a, b) => b.length - a.length).join('|');
const QTY_RE = new RegExp(String.raw`(?<![\w/.,])(\d+(?:[.,]\d+)?(?:/\d+)?|${Object.keys(NUMW).join('|')})\s*(${UNIT_RE})(?![a-z])`, 'g');
// "sekilo", "seliter", "seporsi", "selusin": one of
const SE_RE = /(?<![a-z])se(kilo|liter|porsi|bungkus|gelas|botol|ons|lusin|ikat|kotak|dus|potong|tusuk|butir|biji|buah|piring|mangkok|sisir|kaleng|sachet|renteng|kodi)(?![a-z])/;

function num(s: string): number {
  if (NUMW[s] !== undefined) return NUMW[s];
  if (s.includes('/')) { const [a, b] = s.split('/').map(Number); return b ? a / b : 0; }
  if (/^\d{1,3}(\.\d{3})+$/.test(s)) return Number(s.replace(/\./g, ''));
  return Number(s.replace(',', '.'));
}
/** The amount bought, as written in a note or a receipt line (weight and volume win over pieces). */
export function readQty(raw: string): Qty | null {
  const s = ' ' + raw.toLowerCase().replace(/(\d)\s*\/\s*(\d)/g, '$1/$2') + ' ';
  const found: Qty[] = [];
  for (const m of s.matchAll(QTY_RE)) {
    const n = num(m[1]);
    if (!(n > 0) || (m[2] === 'g' && n < 10)) continue; // "hp 5g" is not 5 grams
    const [base, f, unit] = UNIT[m[2]];
    found.push({ n: n * f, base, unit, said: m[0].trim() });
  }
  const se = s.match(SE_RE);
  if (se) { const [base, f, unit] = UNIT[se[1]]; found.push({ n: f, base, unit, said: se[0].trim() }); }
  return found.find((q) => q.base !== 'n') || found[0] || null;
}

/* ---------------- products: the same thing bought again, kept apart by seller and variant ---------------- */
const DROP = new Set(['beli', 'bayar', 'isi', 'ngisi', 'pesan', 'order', 'jajan', 'belanja', 'makan', 'minum', 'di', 'ke', 'dari', 'buat', 'untuk', 'utk', 'sama', 'dan', 'yang', 'yg', 'pakai', 'pake', 'via', 'harga', 'total', 'ribu', 'juta', 'rb', 'jt', 'rp', 'full', 'tank', 'x']);
const LEAD = new Set(['beli', 'bayar', 'isi', 'ngisi', 'pesan', 'order', 'jajan', 'belanja', 'makan', 'minum']);
const TAIL = /^(di|ke|dari|buat|untuk|utk|sama|dan|yang|yg|pakai|pake|via)$/;
/** A product's name (without amounts and the verb in front: "gojek ke kantor") and its key (the content words in any
 *  order, so "Bakso Pak Budi" and "bakso pak budi 2 porsi" are one product). */
export function productOf(raw: string): { name: string; key: string; qty: Qty | null } {
  const qty = readQty(raw);
  let s = raw.toLowerCase().replace(/(\d)\s*\/\s*(\d)/g, '$1/$2');
  if (qty) s = s.replace(qty.said, ' ');
  const ws = norm(s).split(' ').filter((w) => w && !/^\d/.test(w) && !UNIT[w] && NUMW[w] === undefined && !/^(ribu|juta|rb|jt|rp|x)$/.test(w));
  while (ws.length > 1 && LEAD.has(ws[0])) ws.shift();
  while (ws.length > 1 && TAIL.test(ws[ws.length - 1])) ws.pop();
  return { name: ws.join(' '), key: [...new Set(ws.filter((w) => !DROP.has(w)))].sort().join(' '), qty };
}

/** One purchase of a product. `per` is the price of one unit (null when it cannot be known). */
export interface Entry {
  h: Hit; id: string; date: string; at: number; raw: string; name: string; key: string;
  /** The full price paid (a shared bill counts in full here: this is about prices, not spending). */
  paid: number; qty: Qty | null; per: number | null; unit: string; assumed: boolean; split: boolean;
}
export interface Group { key: string; name: string; es: Entry[]; priced: Entry[]; unit: string; weighed: boolean }

/** Every product line in the hits: receipt products one by one, otherwise the note. */
export function entriesOf(hits: Hit[]): Entry[] {
  const out: Entry[] = [];
  for (const h of hits) {
    const t = h.t;
    if (t.type === 'tf') continue;
    const base = { h, id: t.id, date: t.date, at: t.createdAt || 0, per: null, unit: '', assumed: false };
    if (h.items.length) {
      for (const it of h.items) {
        const p = productOf(it.name), k = it.qty && it.qty > 0 ? it.qty : 1;
        let qty = p.qty;
        // a quantity with its unit written when recording ("telur 1,5kg", "es teh 3 gelas"): that is the amount bought
        const u = (it as { unit?: string }).unit;
        if (!qty && u) qty = readQty(`${k} ${u}`) || { n: k, base: 'n', unit: u, said: `${k} ${u}` };
        else if (qty && k > 1) qty = { ...qty, n: qty.n * k, said: `${k} × ${qty.said}` };
        else if (!qty && k > 1) qty = { n: k, base: 'n', unit: 'pcs', said: `${k} pcs` };
        if (p.key) out.push({ ...base, raw: it.name, name: p.name, key: p.key, paid: it.amount, qty, split: false });
      }
    } else {
      const raw = t.note || t.rcptName || '', p = productOf(raw);
      // one item with a quantity ("es teh 3x5rb"): the amount bought is in the item
      const one = t.items?.length === 1 ? t.items[0] : null, k = one?.qty && one.qty > 0 ? one.qty : 1, u = one?.unit;
      const qty = p.qty || (one && (k !== 1 || u) ? readQty(`${k} ${u || ''}`.trim()) || { n: k, base: 'n' as Base, unit: u || 'pcs', said: `${k} ${u || 'pcs'}` } : null);
      if (p.key) out.push({ ...base, raw, name: p.name, key: p.key, paid: t.split ? t.split.total : h.amt, qty, split: !!t.split });
    }
  }
  return out;
}

// sold by weight or volume: without the amount, the price of a kilo (liter) cannot be known
const WEIGHED = /\b(bawang|beras|gula|minyak|tepung|terigu|telur|cabai|cabe|tomat|kentang|wortel|daging|ikan|udang|garam|jeruk|apel|anggur|semangka|melon|mangga|kopi bubuk|sayur|bayam|kangkung|sawi|buncis|kacang|kedelai|bensin|pertalite|pertamax|solar|dexlite)\b/;
const LIQUID = /\b(minyak|bensin|pertalite|pertamax|solar|dexlite)\b/;
const DRINK = /\b(kopi|teh|es|jus|susu|boba|latte|cappuccino|americano|espresso|matcha|coklat|cokelat|soda|minuman)\b/;
const byDate = (a: Entry, b: Entry) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.at - b.at);
const mostCommon = (xs: string[]) => { const m = new Map<string, number>(); for (const x of xs) m.set(x, (m.get(x) || 0) + 1); return [...m.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] || ''; };

/** Purchases grouped by product, each with its unit and the price of one unit. */
export function groupsOf(es: Entry[]): Group[] {
  const m = new Map<string, Entry[]>();
  for (const e of es) { const l = m.get(e.key) || []; l.push(e); m.set(e.key, l); }
  const out: Group[] = [];
  for (const [key, list] of m) {
    list.sort(byDate);
    const last = list[list.length - 1], name = last.name, padded = ' ' + name + ' ';
    const withQ = list.filter((e) => e.qty), mv = withQ.filter((e) => e.qty!.base !== 'n');
    let base: Base, unit: string, weighed = false;
    if (mv.length) { const kg = mv.filter((e) => e.qty!.base === 'kg').length; base = kg >= mv.length - kg ? 'kg' : 'l'; unit = base === 'kg' ? 'kg' : 'liter'; weighed = true; }
    else if (WEIGHED.test(padded)) { base = LIQUID.test(padded) ? 'l' : 'kg'; unit = base === 'kg' ? 'kg' : 'liter'; weighed = true; }
    else if (withQ.length) { base = 'n'; unit = mostCommon(withQ.map((e) => e.qty!.unit)); }
    else { base = 'n'; unit = list.every((e) => e.split) ? '' : DRINK.test(padded) || /kopi|minum/i.test(last.h.t.sub || '') ? 'gelas' : last.h.t.cat === 'makan' ? 'porsi' : ''; }
    for (const e of list) {
      e.unit = unit;
      if (e.qty && e.qty.base === base && (base !== 'n' || e.qty.unit === unit)) e.per = e.paid / e.qty.n;
      else if (!e.qty && !weighed) { e.per = e.paid; e.assumed = unit !== ''; }
      else e.per = null; // weighed without an amount, or a different kind of unit
    }
    out.push({ key, name, es: list, priced: list.filter((e) => e.per !== null), unit, weighed });
  }
  return out;
}

/* ---------------- wording ---------------- */
export interface PriceKit { Hey: (s: string) => string; em: string; subj: string; howBase: string[]; today: string }
type Chart = NonNullable<Answer['chart']>;

const lastOf = (g: Group) => g.es[g.es.length - 1];
const newer = (a: Entry, b: Entry) => byDate(a, b) > 0;
const nm = (name: string) => titleish(name).replace(/^./, (c) => c.toLowerCase());
const Nm = (name: string) => titleish(name);
const perTxt = (e: Entry) => `${rs(e.per!)}${e.unit ? '/' + e.unit : ''}`;
/** ", dicatat 1/4 kg 10rb" when the amount bought was not one unit. */
const said = (e: Entry) => (e.qty && (e.qty.base !== 'n' || e.qty.n !== 1) ? `, dicatat ${e.qty.said} ${rs(e.paid)}` : '');
/** "(12 Nov, dicatat 1/4 kg 10rb)" */
const when = (e: Entry, today: string) => `(${fmtDay(e.date, today)}${said(e)})`;
const short = (d: string, today: string) => (d === today ? 'Hari ini' : d === addD(today, -1) ? 'Kemarin' : fmtDay(d, today));
const dayWords = (d: string, today: string) => `${Number(d.slice(8))} ${BLN[Number(d.slice(5, 7)) - 1].toLowerCase()}${d.slice(0, 4) !== today.slice(0, 4) ? ' ' + d.slice(0, 4) : ''}`;
const spanWords = (s: Span, today: string) => (s.unit === 'day' ? dayWords(s.from, today) : s.label.replace(/ \(.*\)$/, ''));
const inS = (e: Entry, s: Span) => (!s.from || e.date >= s.from) && (!s.to || e.date <= s.to);
function pct(p: number): string { const a = Math.abs(p), v = a >= 10 ? Math.round(a) : Math.round(a * 10) / 10; return String(v).replace('.', ','); }
/** "naik 3rb (+20%)", "turun 5rb (−25%)", "sama". */
export function change(from: number, to: number): { dir: 'naik' | 'turun' | 'sama'; txt: string; big: string; tone: 'up' | 'down' | 'flat'; p: number } {
  const d = to - from;
  if (Math.abs(d) < 0.5 || !from) return { dir: 'sama', txt: 'sama', big: 'Sama', tone: 'flat', p: 0 };
  const p = (d / from) * 100, up = d > 0;
  return { dir: up ? 'naik' : 'turun', txt: `${up ? 'naik' : 'turun'} ${rs(Math.abs(d))} (${up ? '+' : '−'}${pct(p)}%)`, big: `${up ? '+' : '−'}${pct(p)}%`, tone: up ? 'up' : 'down', p };
}
export function rowOf(e: Entry, today: string): Row {
  const t = e.h.t;
  const sub = [short(e.date, today), e.per !== null ? perTxt(e) + (e.qty && (e.qty.base !== 'n' || e.qty.n !== 1) ? ` · ${e.qty.said}` : '') : 'jumlah tidak dicatat', e.split ? 'harga penuh, bayar bersama' : ''].filter(Boolean).join(' · ');
  return { id: t.id, rcpt: e.h.rcpt, date: e.date, title: e.raw || e.name, sub, amt: e.paid, type: t.type, book: t.book || 'pribadi', cat: t.cat || undefined };
}
const rowsOf = (es: Entry[], today: string, n = 6) => ({ rows: es.slice().sort(byDate).reverse().slice(0, n).map((e) => rowOf(e, today)), more: Math.max(0, es.length - n) });
function chartOf(g: Group, cur?: Entry, base?: Entry): Chart | undefined {
  const ps = g.priced.slice(-24);
  if (ps.length < 2) return undefined;
  return { unit: g.unit, pts: ps.map((e) => ({ d: e.date, v: Math.round(e.per!), id: e.id, ...(e === cur ? { k: 'cur' as const } : e === base ? { k: 'base' as const } : {}) })) };
}
function howOf(g: Group, kit: PriceKit, extra: string[] = []): string[] {
  const out = [...kit.howBase];
  out.push(g.unit ? `Harga per ${g.unit} = harga yang dibayar ÷ jumlah yang dibeli.` : 'Tanpa satuan, harganya dihitung per sekali beli.');
  const left = g.es.length - g.priced.length;
  out.push(`Dihitung per penjual dan varian: “${g.name}” ada ${g.es.length} pembelian${left ? `; ${left} tanpa jumlah nggak ikut dihitung per ${g.unit}` : ''}.`);
  if (g.priced.some((e) => e.assumed)) out.push(`Catatan tanpa jumlah dianggap 1 ${g.unit}.`);
  if (g.es.some((e) => e.split)) out.push('Bayar bersama: dipakai harga penuh barangnya, bukan bagianmu.');
  return [...out, ...extra];
}
/** Other sellers and variants, as questions to ask instead. */
const others = (gs: Group[], g: Group, ask: (name: string) => string) => {
  const os = gs.filter((x) => x !== g).sort((a, b) => byDate(lastOf(b), lastOf(a))).slice(0, 3).map((x) => ({ label: Nm(x.name), ask: ask(x.name) }));
  return os.length ? os : undefined;
};
const latestGroup = (gs: Group[]) => gs.slice().sort((a, b) => byDate(lastOf(b), lastOf(a)))[0];

/** Weighed goods with no amount anywhere: say what is missing, and how to note it. */
function noAmount(g: Group, gs: Group[], kit: PriceKit): Answer {
  const l = lastOf(g);
  return {
    kind: 'ok', text: `${kit.Hey(`harga per ${g.unit} ${nm(g.name)} belum bisa kuhitung`)}, soalnya jumlahnya nggak dicatat${kit.em}. Yang tercatat: ${g.es.slice(-3).reverse().map((e) => `${rs(e.paid)} (${fmtDay(e.date, kit.today)})`).join(', ')}. Biar bisa, tulis jumlahnya, misal “${g.name} 1/4 ${g.unit} ${rs(l.paid)}”.`,
    big: rs(l.paid), bigSub: `terakhir ${fmtDay(l.date, kit.today)} · jumlah tidak dicatat`, tone: 'flat',
    ...rowsOf(g.es, kit.today), how: howOf(g, kit), alts: others(gs, g, (n) => `harga ${n}`),
  };
}

/** The answer to a price question (the Query's `price` says which kind). */
export function priceAnswer(r: Read, all: Hit[], kit: PriceKit): Answer {
  const q = r.q, today = kit.today, mode = q.price || 'now';
  const gs = groupsOf(entriesOf(all));
  if (mode === 'risers') return risers(r, gs, kit);
  if (!gs.length) return { kind: 'empty', text: `Aku belum nemu harga ${kit.subj} di catatanmu.`, how: kit.howBase };
  const spans = q.spans.filter((s) => s.unit !== 'wd' && s.unit !== 'all');

  /* ---- up or down */
  if (mode === 'compare') {
    let curSpan: Span | null = null, baseSpan: Span | null = null;
    if (spans.length >= 2) { const [a, b] = spans; [curSpan, baseSpan] = a.to >= b.to ? [a, b] : [b, a]; }
    else if (spans.length === 1) { if (spans[0].unit === 'now' || spans[0].to >= today) curSpan = spans[0]; else baseSpan = spans[0]; }
    if (curSpan?.unit === 'now') curSpan = null; // "sekarang" = the latest purchase
    const pre: string[] = [];
    // the product: the one bought last (in the period asked about), compared with itself only
    let g: Group | undefined;
    if (curSpan) {
      const inCur = gs.flatMap((x) => x.priced.filter((e) => inS(e, curSpan!)).map((e) => ({ x, e })));
      if (inCur.length) g = inCur.sort((a, b) => byDate(b.e, a.e))[0].x;
      else pre.push(`${cap(curSpan.label)} kamu belum beli ${kit.subj}; aku pakai pembelian terakhir.`);
    }
    g = g || latestGroup(gs);
    let assume: string | undefined;
    if (g.priced.length < 2) {
      const alt = gs.filter((x) => x.priced.length >= 2).sort((a, b) => byDate(lastOf(b), lastOf(a)))[0];
      if (alt) { assume = `Yang terakhir kamu beli “${g.name}”, tapi ${g.priced.length ? 'baru sekali' : 'jumlahnya nggak dicatat'}, jadi aku pakai ${nm(alt.name)}.`; g = alt; }
      else if (!g.priced.length) return noAmount(g, gs, kit);
      else {
        const e = g.priced[0];
        return { kind: 'ok', text: `${kit.Hey(`${nm(g.name)} baru sekali kamu beli`)} (${fmtDay(e.date, today)}, ${perTxt(e)})${kit.em}, jadi belum ada pembandingnya.`, big: perTxt(e), bigSub: `${fmtDay(e.date, today)} · baru sekali`, tone: 'flat', ...rowsOf(g.es, today), how: howOf(g, kit), alts: others(gs, g, (n) => `harga ${n} naik?`) };
      }
    }
    if (!assume && gs.length > 1) assume = `Aku pakai ${nm(g.name)}, yang terakhir kamu beli. Penjual dan varian lain nggak dicampur.`;
    const cur = (curSpan && g.priced.filter((e) => inS(e, curSpan!)).pop()) || g.priced[g.priced.length - 1];
    const before = g.priced.filter((e) => newer(cur, e));
    if (!before.length) {
      return { kind: 'ok', text: `${kit.Hey(`belum ada pembelian ${nm(g.name)} sebelum ${fmtDay(cur.date, today)}`)}, jadi belum bisa dibandingkan.`, big: perTxt(cur), bigSub: fmtDay(cur.date, today), tone: 'flat', ...rowsOf(g.es, today), how: howOf(g, kit), assume, alts: others(gs, g, (n) => `harga ${n} naik?`) };
    }
    // "dibanding bulan lalu" while the latest purchase was last month: compare with the one before it
    if (baseSpan && inS(cur, baseSpan)) { pre.push(`Pembelian ${nm(g.name)} terakhirmu justru ${baseSpan.label.replace(/ \(.*\)$/, '')} (${fmtDay(cur.date, today)}), jadi aku bandingkan dengan pembelian sebelumnya.`); baseSpan = null; }
    let base: Entry, chipOther: Entry | undefined;
    if (baseSpan) {
      const target = baseSpan.anchor || baseSpan.from;
      const near = (es: Entry[]) => es.slice().sort((a, b) => Math.abs(daysFrom(a.date, target)) - Math.abs(daysFrom(b.date, target)))[0];
      const inB = before.filter((e) => inS(e, baseSpan!));
      if (inB.length) base = near(inB);
      else {
        base = near(before);
        const unpr = g.es.filter((e) => e.per === null && inS(e, baseSpan!));
        pre.push(unpr.length
          ? `${cap(baseSpan.label)} kamu beli ${nm(g.name)} (${fmtDay(unpr[0].date, today)}, ${rs(unpr[0].paid)}), tapi jumlahnya nggak dicatat. Yang terdekat yang ada jumlahnya: ${fmtDay(base.date, today)}.`
          : `Sekitar ${baseSpan.label} kamu nggak beli ${nm(g.name)}. Yang terdekat ${fmtDay(base.date, today)}.`);
        chipOther = before.filter((e) => e !== base && (base.date < target ? e.date > target : e.date < target)).sort((a, b) => Math.abs(daysFrom(a.date, target)) - Math.abs(daysFrom(b.date, target)))[0];
      }
    } else base = before[before.length - 1];
    const c = change(base.per!, cur.per!);
    const first = g.priced[0];
    const em = kit.em;
    const main = c.dir === 'sama'
      ? `harga ${nm(g.name)} masih sama${em}: ${perTxt(cur)}, sama seperti ${fmtDay(base.date, today)}.`
      : `harga ${nm(g.name)} ${c.txt}${em}: dari ${perTxt(base)} ${when(base, today)} jadi ${perTxt(cur)} ${when(cur, today)}.`;
    let tail = '';
    if (!baseSpan && first !== base && g.priced.length >= 3) {
      const cf = change(first.per!, cur.per!);
      tail = cf.dir === 'sama' ? ` Sama dengan harga pertama yang kamu catat (${fmtDay(first.date, today)}).` : ` Sejak pertama kamu catat (${perTxt(first)}, ${fmtDay(first.date, today)}) ${cf.txt}.`;
    }
    const text = `${pre.length ? pre.join(' ') + ' ' + cap(main) : kit.Hey(main)}${tail}`;
    const alts = others(gs, g, (n) => `harga ${n} naik${baseSpan ? ' dibanding ' + spanWords(baseSpan, today) : ''}`) || [];
    if (chipOther) alts.unshift({ label: `Bandingkan dengan ${fmtDay(chipOther.date, today)}`, ask: `harga ${g.name} ${dayWords(chipOther.date, today)} vs sekarang` });
    return {
      kind: 'ok', text, big: c.big, bigSub: `${rs(base.per!)} → ${rs(cur.per!)}${g.unit ? ' per ' + g.unit : ''}`, tone: c.tone,
      chart: chartOf(g, cur, base), ...rowsOf(g.es, today),
      how: howOf(g, kit, [`Dibandingkan: ${fmtDay(base.date, today)} (${perTxt(base)}) dan ${fmtDay(cur.date, today)} (${perTxt(cur)}).`]),
      assume, alts: alts.length ? alts : undefined,
      next: [{ label: 'Paling murah kapan?', ask: `kapan ${g.name} paling murah` }, { label: 'Rata-rata harganya', ask: `rata-rata harga ${g.name}` }, baseSpan ? { label: 'Dibanding sebelumnya', ask: `harga ${g.name} naik?` } : { label: 'Dibanding 3 bulan lalu', ask: `harga ${g.name} naik dibanding 3 bulan lalu` }],
    };
  }

  /* ---- cheapest / dearest */
  if (mode === 'cheap' || mode === 'dear') {
    const cheap = mode === 'cheap', word = cheap ? 'murah' : 'mahal';
    const pricedGs = gs.filter((x) => x.priced.length);
    const g0 = latestGroup(pricedGs.length ? pricedGs : gs);
    if (!g0.priced.length) return noAmount(g0, gs, kit);
    const same = pricedGs.filter((x) => x.unit === g0.unit);
    if (same.length > 1 && !/\bkapan\b/.test(r.norm)) {
      const ranked = same.map((x) => ({ x, e: x.priced[x.priced.length - 1] })).sort((a, b) => (cheap ? a.e.per! - b.e.per! : b.e.per! - a.e.per!));
      const [top, ...rest] = ranked;
      return {
        kind: 'ok', text: `${kit.Hey(`${kit.subj} paling ${word}`)}${g0.unit ? ` (harga terakhir per ${g0.unit})` : ''}${kit.em}: ${Nm(top.x.name)} ${perTxt(top.e)} (${fmtDay(top.e.date, today)}).${rest.length ? ` Lalu ${rest.slice(0, 3).map((o) => `${nm(o.x.name)} ${perTxt(o.e)}`).join(', ')}.` : ''}`,
        big: rs(top.e.per!), bigSub: `${Nm(top.x.name)}${g0.unit ? ' · per ' + g0.unit : ''}`, tone: 'flat',
        rows: ranked.slice(0, 6).map((o) => rowOf(o.e, today)),
        how: [...kit.howBase, `Tiap penjual dan varian dibandingkan dengan harga terakhirnya${g0.unit ? ` per ${g0.unit}` : ''}.`, g0.unit ? `Harga per ${g0.unit} = harga yang dibayar ÷ jumlah yang dibeli.` : ''].filter(Boolean),
        next: [{ label: `Paling ${cheap ? 'mahal' : 'murah'}`, ask: `${kit.subj} paling ${cheap ? 'mahal' : 'murah'}` }, { label: `${Nm(top.x.name)} naik?`, ask: `harga ${top.x.name} naik?` }],
      };
    }
    const g = g0, vals = g.priced.map((e) => e.per!);
    const lo = Math.min(...vals), hi = Math.max(...vals), pickV = cheap ? lo : hi, other = cheap ? hi : lo;
    const at = g.priced.filter((e) => Math.abs(e.per! - pickV) < 0.5), atO = g.priced.filter((e) => Math.abs(e.per! - other) < 0.5);
    const days = (es: Entry[]) => es.slice(-4).map((e) => fmtDay(e.date, today)).join(', ');
    return {
      kind: 'ok', text: `${kit.Hey(`${nm(g.name)} paling ${word} ${rs(pickV)}${g.unit ? '/' + g.unit : ''}`)}${kit.em} — ${days(at)}.${lo !== hi ? ` Paling ${cheap ? 'mahal' : 'murah'} ${rs(other)} (${days(atO)}).` : ' Harganya selalu sama.'}`,
      big: rs(pickV), bigSub: `${g.unit ? 'per ' + g.unit + ' · ' : ''}${at.length > 1 ? at.length + ' kali' : fmtDay(at[0].date, today)}`, tone: 'flat',
      chart: chartOf(g, at[at.length - 1]), ...rowsOf(g.es, today), how: howOf(g, kit),
      assume: gs.length > 1 ? `Aku pakai ${nm(g.name)}, yang terakhir kamu beli.` : undefined, alts: others(gs, g, (n) => `kapan ${n} paling ${word}`),
      next: [{ label: 'Harganya naik?', ask: `harga ${g.name} naik?` }, { label: 'Rata-rata harganya', ask: `rata-rata harga ${g.name}` }],
    };
  }

  /* ---- average price */
  if (mode === 'avg') {
    const g = latestGroup(gs.filter((x) => x.priced.length).length ? gs.filter((x) => x.priced.length) : gs);
    if (!g.priced.length) return noAmount(g, gs, kit);
    const sp = spans[0];
    const use = sp && sp.unit !== 'now' ? g.priced.filter((e) => inS(e, sp)) : g.priced;
    if (!use.length) return { kind: 'empty', text: `${kit.Hey(`${sp!.label} nggak ada pembelian ${nm(g.name)}`)}. Terakhir ${fmtDay(lastOf(g).date, today)}.`, how: howOf(g, kit) };
    const vals = use.map((e) => e.per!), avgV = vals.reduce((a, b) => a + b, 0) / vals.length;
    const range = sp && sp.unit !== 'now' ? sp.label : `${fmtRange(use[0].date, use[use.length - 1].date, today)}`;
    return {
      kind: 'ok', text: `${kit.Hey(`rata-rata harga ${nm(g.name)} ${rs(avgV)}${g.unit ? '/' + g.unit : ''}`)}${kit.em}, dari ${use.length} pembelian (${range}).${use.length > 1 ? ` Termurah ${rs(Math.min(...vals))}, termahal ${rs(Math.max(...vals))}.` : ''}`,
      big: rs(avgV), bigSub: `${g.unit ? 'per ' + g.unit + ' · ' : ''}${use.length} pembelian`, tone: 'flat',
      chart: chartOf(g), ...rowsOf(use, today), how: howOf(g, kit, [`Rata-rata dari ${use.length} harga per ${g.unit || 'pembelian'}.`]),
      assume: gs.length > 1 ? `Aku pakai ${nm(g.name)}, yang terakhir kamu beli.` : undefined, alts: others(gs, g, (n) => `rata-rata harga ${n}`),
      next: [{ label: 'Harganya naik?', ask: `harga ${g.name} naik?` }, { label: 'Paling murah kapan?', ask: `kapan ${g.name} paling murah` }],
    };
  }

  /* ---- the price (now, or in a period) */
  const sp = spans.find((s) => s.unit !== 'now');
  if (sp) {
    const inP = gs.map((x) => ({ x, es: x.es.filter((e) => inS(e, sp)) })).filter((o) => o.es.length).sort((a, b) => byDate(b.es[b.es.length - 1], a.es[a.es.length - 1]));
    if (!inP.length) {
      const g = latestGroup(gs), l = lastOf(g);
      return { kind: 'empty', text: `${kit.Hey(`${sp.label} nggak ada pembelian ${kit.subj}`)}. Terakhir ${fmtDay(l.date, today)}: ${nm(g.name)} ${l.per !== null ? perTxt(l) : rs(l.paid)}.`, ...rowsOf(g.es, today, 3), how: howOf(g, kit) };
    }
    const one = (e: Entry, withName: boolean) => `${withName ? nm(e.name) + ' ' : ''}${e.per !== null ? `${perTxt(e)} ${when(e, today)}` : `${rs(e.paid)} (${fmtDay(e.date, today)}, jumlah tidak dicatat)`}`;
    const parts = inP.length === 1 ? inP[0].es.slice(-4).reverse().map((e) => one(e, false)) : inP.slice(0, 4).map((o) => one(o.es[o.es.length - 1], true));
    const top = inP[0].es[inP[0].es.length - 1], g = inP[0].x;
    return {
      kind: 'ok', text: `${kit.Hey(`harga ${inP.length === 1 ? nm(g.name) : kit.subj} ${sp.label}`)}${kit.em}: ${parts.join(', ')}${inP.length > 4 ? `, dan ${inP.length - 4} lainnya` : ''}.`,
      big: top.per !== null ? rs(top.per) : rs(top.paid), bigSub: `${inP.length > 1 ? Nm(g.name) + ' · ' : ''}${top.per !== null && g.unit ? 'per ' + g.unit + ' · ' : ''}${fmtDay(top.date, today)}`, tone: 'flat',
      chart: inP.length === 1 ? chartOf(g, top) : undefined, ...rowsOf(inP.flatMap((o) => o.es), today, 8), how: howOf(g, kit),
      next: [{ label: 'Harganya naik?', ask: `harga ${g.name} naik?` }, { label: 'Paling murah kapan?', ask: `kapan ${g.name} paling murah` }],
    };
  }
  const g = latestGroup(gs.filter((x) => x.priced.length).length ? gs.filter((x) => x.priced.length) : gs);
  if (!g.priced.length) return noAmount(g, gs, kit);
  const cur = g.priced[g.priced.length - 1], prev = g.priced[g.priced.length - 2], l = lastOf(g);
  const vals = g.priced.map((e) => e.per!);
  let text = `${kit.Hey(`harga ${nm(g.name)} terakhir ${perTxt(cur)}`)}${kit.em} — ${sayDay(cur.date, today)}${said(cur) ? ` (${said(cur).slice(2)})` : ''}.`;
  if (prev) { const c = change(prev.per!, cur.per!); text += ` Sebelumnya ${perTxt(prev)} (${fmtDay(prev.date, today)}), ${c.dir === 'sama' ? 'jadi sama' : c.txt}.`; }
  if (g.priced.length >= 3 && Math.min(...vals) !== Math.max(...vals)) text += ` Selama ini ${rs(Math.min(...vals))}–${rs(Math.max(...vals))}.`;
  if (l !== cur) text += ` (${fmtDay(l.date, today)} kamu beli ${rs(l.paid)}, tapi jumlahnya nggak dicatat jadi nggak ikut.)`;
  return {
    kind: 'ok', text, big: perTxt(cur), bigSub: `terakhir · ${fmtDay(cur.date, today)}`, tone: 'flat',
    chart: chartOf(g, cur, prev), ...rowsOf(g.es, today), how: howOf(g, kit),
    assume: gs.length > 1 ? `Aku pakai ${nm(g.name)}, yang terakhir kamu beli. Penjual dan varian lain nggak dicampur.` : undefined,
    alts: others(gs, g, (n) => `harga ${n}`),
    next: [{ label: 'Dibanding 3 bulan lalu', ask: `harga ${g.name} naik dibanding 3 bulan lalu` }, { label: 'Paling murah kapan?', ask: `kapan ${g.name} paling murah` }, { label: 'Rata-rata harganya', ask: `rata-rata harga ${g.name}` }],
  };
}

/** Which prices went up (or down): each product's latest price against the purchase before it. */
function risers(r: Read, gs: Group[], kit: PriceKit): Answer {
  const today = kit.today, down = /\b(turun|penurunan|turunnya|lebih murah)\b/.test(r.norm) && !/\b(naik|kenaikan|naiknya)\b/.test(r.norm);
  const sp = r.q.spans.filter((s) => s.unit !== 'wd' && s.unit !== 'all' && s.unit !== 'now')[0];
  const from = sp ? sp.from : addD(today, -92), to = sp ? sp.to : today;
  const moves = gs.filter((g) => g.unit && g.priced.length >= 2).map((g) => {
    const cur = g.priced[g.priced.length - 1], prev = g.priced[g.priced.length - 2];
    return { g, cur, prev, c: change(prev.per!, cur.per!) };
  }).filter((m) => m.cur.date >= from && m.cur.date <= to && m.c.dir !== 'sama');
  const ups = moves.filter((m) => m.c.dir === 'naik').sort((a, b) => b.c.p - a.c.p), downs = moves.filter((m) => m.c.dir === 'turun').sort((a, b) => a.c.p - b.c.p);
  const main = down ? downs : ups, other = down ? ups : downs, word = down ? 'turun' : 'naik';
  const range = sp ? sp.label : '3 bulan terakhir';
  const line = (m: (typeof moves)[0]) => `${nm(m.g.name)} ${m.c.txt.replace(/^(naik|turun) /, '')} jadi ${perTxt(m.cur)}`;
  if (!main.length) {
    return { kind: 'ok', text: `${kit.Hey(`${range} belum ada harga yang ${word}`)} dibanding pembelian sebelumnya${other.length ? `. Yang ${down ? 'naik' : 'turun'}: ${other.slice(0, 3).map(line).join(', ')}.` : '.'}`, rows: other.slice(0, 6).map((m) => rowOf(m.cur, today)), how: [...kit.howBase, 'Tiap barang dibandingkan dengan pembelian sebelumnya, per satuannya (per kg, per porsi, …).', 'Barang tanpa satuan (misal ongkos ojek) nggak ikut.'] };
  }
  return {
    kind: 'ok', text: `${kit.Hey(`${range} ada ${main.length} barang yang harganya ${word}`)}: ${main.slice(0, 4).map(line).join('; ')}${main.length > 4 ? `; dan ${main.length - 4} lainnya` : ''}.${other.length ? ` Yang ${down ? 'naik' : 'turun'}: ${other.slice(0, 2).map(line).join('; ')}.` : ''}`,
    big: String(main.length), bigSub: `barang ${word} · ${range}`, tone: down ? 'down' : 'up',
    rows: main.slice(0, 6).map((m) => rowOf(m.cur, today)),
    how: [...kit.howBase, 'Tiap barang (per penjual dan varian) dibandingkan dengan pembelian sebelumnya, per satuannya (per kg, per porsi, …).', 'Barang tanpa satuan (misal ongkos ojek) nggak ikut.'],
    next: main.slice(0, 3).map((m) => ({ label: `Lihat ${nm(m.g.name)}`, ask: `harga ${m.g.name} naik?` })),
  };
}
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
void pick;
