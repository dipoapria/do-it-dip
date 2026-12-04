// Dwit's shop comparisons (stage 2c): the same kind of thing at two or more shops or sellers ("telur lebih murah di
// Indomaret atau Alfamart?"), two sellers or services ("bakso Solo atau Pak Budi", "gojek atau grab ke kantor"), two
// shops as a whole ("belanja di Indomaret vs Alfamart"), and "di toko mana paling murah". Prices are per unit (per kg,
// per liter, per porsi); services without a unit use the 3-month average per trip. Pure: no storage or UI.
import type { Tx } from '../model.ts';
import { norm, rs, titleish } from './text.ts';
import { addD, daysFrom, fmtDay } from './when.ts';
import { matchAll, resolve, type Lex, type Unit } from './lexicon.ts';
import { select, type Hit } from './run.ts';
import { change, entriesOf, groupsOf, rowOf, type Entry } from './price.ts';
import type { Answer, Row } from './say.ts';
import type { Query, Read } from './parse.ts';

/** Shops that are shops even before they appear in the notes. */
export const CHAINS = ['indomaret', 'alfamart', 'alfamidi', 'superindo', 'hypermart', 'transmart', 'carrefour', 'giant', 'lottemart', 'lotte mart', 'hero', 'ranch market', 'farmers market', 'foodhall', 'yogya', 'griya', 'borma', 'matahari', 'guardian', 'watsons', 'century', 'kimia farma', 'apotek', 'tokopedia', 'shopee', 'lazada', 'blibli', 'bukalapak', 'tiktok shop', 'grabmart', 'gomart', 'astro', 'sayurbox', 'segari', 'pasar', 'warung', 'minimarket', 'supermarket', 'indogrosir', 'lulu', 'aeon', 'familymart', 'lawson', 'circle k'];
const CHAIN_RE = new RegExp(`\\b(${CHAINS.join('|')})\\b`);
/** The shop a purchase was made at: the receipt's name, "di pasar" / "dari tokopedia" in the note, or a chain named. */
export function storeOf(t: Tx): string | null {
  if (t.rcptName) { const s = norm(t.rcptName).replace(/^(belanja|struk|nota|beli|bayar)\s+/, '').trim(); if (s) return s; }
  const n = norm(t.note || '');
  const m = n.match(/\b(?:di|dari)\s+([a-z]+(?: [a-z]+)?)/);
  if (m) {
    const c = m[1].match(CHAIN_RE); if (c) return c[1];
    const ws = m[1].split(' ').filter((w) => !/^(ribu|juta|harga|pakai|pake|via|kg|gram|liter|porsi|pcs)$/.test(w));
    if (ws.length) return ws.join(' ');
  }
  const c = n.match(CHAIN_RE);
  return c ? c[1] : null;
}
/** Every shop name known: the chains, and the shops in the notes and receipts. */
export function places(lex: Lex): Set<string> {
  const out = new Set(CHAINS);
  for (const d of lex.docs) { const s = storeOf(d.t); if (s) out.add(s); }
  return out;
}

const FILLER = /\b(lebih|murah|murahan|mahal|hemat|boros|mana|yang|harga|harganya|termurah|termahal|paling|bandingkan|banding|beda|bedanya|selisih|apa|berapa|kah|sih|ya|dong|nih|untuk|buat|beli|belanja|bayar|makan|minum|naik|pesan|order|kalau|kalo|enak|bagus|antara|sebaiknya|mending|pilih|cek|coba|tolong|saya|kamu|dwit|itu|ini|biasanya|rata-rata|per|sekali|jalan|perjalanan|ongkos|tarif|ongkir|toko|tempat)\b/g;
/**
 * The sides compared and what is compared at them, from the question's words (time and amounts already taken out):
 * "telur di indomaret atau alfamart" → telur at [indomaret, alfamart]; "gojek atau grab ke kantor" → ke kantor at
 * [gojek, grab]; "bakso solo atau bakso pak budi" → [bakso solo, bakso pak budi].
 */
export function readSides(q: Query, r: Read, raw: string, lex: Lex): void {
  const body = ' ' + raw.replace(FILLER, ' ').replace(/[,?.!]/g, ' ').replace(/\s+/g, ' ').trim() + ' ';
  const P = /\s(?:atau|vs|versus|dibanding|dibandingkan|daripada|ketimbang)\s/g, S = /\s(?:dengan|dan|sama)\s/g;
  let parts = body.split(new RegExp(P.source).test(body) ? P : S).map((s) => s.trim()).filter(Boolean);
  const prod: string[] = [];
  // a destination said once is for every side ("gojek atau grab ke kantor")
  const last = parts[parts.length - 1] || '', dest = last.match(/^(.*?)\s+ke\s+(.+)$/);
  if (dest && parts.length > 1 && !parts.slice(0, -1).some((p) => /\bke\b/.test(p))) { parts[parts.length - 1] = dest[1]; q.dest = dest[2]; prod.push(...dest[2].split(' ')); }
  // "telur di indomaret …": what is bought, then where
  const first = parts[0] || '', at = first.match(/^(.*?)\s*\b(?:di|dari)\s+(.+)$/);
  if (at) { if (at[1]) prod.push(...at[1].split(' ')); parts[0] = at[2]; }
  else {
    const ws = first.split(' '), pl = places(lex);
    for (let j = 1; j < ws.length; j++) { const suf = ws.slice(j).join(' '); if (pl.has(suf)) { prod.push(...ws.slice(0, j)); parts[0] = suf; break; } }
  }
  parts = parts.map((p) => p.replace(/^(?:di|dari|ke)\s+/, '').trim()).filter(Boolean);
  const pl2 = places(lex);
  parts = parts.flatMap((p) => {
    const ws = p.split(' '), out: string[] = [];
    for (let i = 0; i < ws.length;) {
      let j = Math.min(ws.length, i + 3);
      while (j > i && !pl2.has(ws.slice(i, j).join(' '))) j--;
      if (j === i) return [p];
      out.push(ws.slice(i, j).join(' ')); i = j;
    }
    return out;
  });
  const real = (u: Unit) => u.k === 'w' || u.k === 'cat' || u.any.some((w) => lex.df.get(w) || norm(u.sub) === w);
  q.sides = parts.map((p) => { const us = resolve(p.split(' '), lex).units; return { label: p, units: us.every(real) ? us : [] }; });
  const pr = prod.length ? resolve(prod, lex) : null;
  q.units = pr ? pr.units : [];
  r.unknown = []; r.alts = [];
  r.notes = [...(pr ? pr.notes : []), ...q.sides.filter((s) => !s.units.length).map((s) => `“${s.label}” belum ada di catatan.`)];
}

/* ---------------- answers ---------------- */
export interface ShopKit { Hey: (s: string) => string; em: string; today: string; howBase: string[] }
type Bars = NonNullable<Answer['bars']>;
const Nm = (s: string) => titleish(s);
const byDate = (a: Entry, b: Entry) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.at - b.at);
const perTxt = (v: number, unit: string) => `${rs(v)}${unit ? '/' + unit : ''}`;
function pct(p: number): string { const a = Math.abs(p), v = a >= 10 ? Math.round(a) : Math.round(a * 10) / 10; return String(v).replace('.', ','); }
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** The purchases a set of units is about (product lines of receipts one by one). */
function hitsOf(q: Query, units: Unit[], lex: Lex): Hit[] {
  if (!units.length) return [];
  return select({ ...q, intent: 'list', units, flow: undefined, min: undefined, max: undefined, spans: [] }, lex).filter((h) => h.t.type === 'out');
}
/** Every product line bought at a shop, receipts unfolded into their products. */
function linesAt(q: Query, units: Unit[], lex: Lex): Hit[] {
  const out: Hit[] = [];
  for (const d of lex.docs) {
    const t = d.t;
    if (t.type !== 'out' || (q.book !== 'all' && (t.book || 'pribadi') !== q.book) || !units.length || !matchAll(d, units).ok) continue;
    if (t.items?.length) for (const it of t.items) out.push({ t, amt: it.amount, items: [it] });
    else out.push({ t, amt: t.amount, items: [] });
  }
  return out;
}
/** One basis for all: the same kind of thing gets one unit (per kg, per porsi …) whatever it is called at each shop. */
function priceAll(es: Entry[], key = 'all'): { unit: string } {
  for (const e of es) e.key = key;
  const g = groupsOf(es)[0];
  return { unit: g ? g.unit : '' };
}
interface Side { label: string; es: Entry[]; priced: Entry[]; last?: Entry; avg?: number; n3: number; avgAll?: number }
function sideOf(label: string, es: Entry[], today: string): Side {
  const priced = es.filter((e) => e.per !== null).sort(byDate);
  const from = addD(today, -92), in3 = priced.filter((e) => e.date >= from);
  const mean = (xs: Entry[]) => (xs.length ? xs.reduce((s, e) => s + e.per!, 0) / xs.length : undefined);
  return { label, es, priced, last: priced[priced.length - 1], avg: mean(in3), n3: in3.length, avgAll: mean(priced) };
}
const rowsFrom = (es: Entry[], today: string): Row[] => es.slice().sort(byDate).reverse().slice(0, 6).map((e) => rowOf(e, today));

/** Two or more sides compared on one product (or as products themselves): latest per unit, or the average per trip. */
function compareSides(q: Query, sides: Side[], unit: string, what: string, kit: ShopKit, noShop: number, how: string[]): Answer {
  const today = kit.today, em = kit.em;
  const has = sides.filter((s) => s.priced.length), none = sides.filter((s) => !s.es.length), unpriced = sides.filter((s) => s.es.length && !s.priced.length);
  const tip = noShop ? ` ${noShop} pembelian ${what} tanpa nama toko nggak ikut; biar ikut, tulis tokonya, misal “${what} 1 kg di pasar”.` : '';
  const dest = q.dest;
  const whatAt = (s: Side) => (dest ? `${Nm(s.label)} ke ${dest}` : what ? `${what} di ${Nm(s.label)}` : Nm(s.label));
  const missing = [...none.map((s) => (dest ? `belum pernah ${whatAt(s)}` : what ? `belum pernah beli ${whatAt(s)}` : `belum ada catatan ${Nm(s.label)}`)), ...unpriced.map((s) => `${whatAt(s)} jumlahnya nggak dicatat`)];
  const tripW = dest || /transport/.test(has[0]?.last?.h.t.cat || '') ? 'sekali jalan' : 'sekali beli';
  if (has.length < 2) {
    const s = has[0];
    const lead = missing.length ? cap(missing.join(', ')) + ' (yang tercatat).' : '';
    const got = !s ? '' : !unit
      ? ` ${cap(whatAt(s))} rata-rata ${rs(s.avgAll!)} ${tripW} (${s.priced.length}x).`
      : ` ${dest ? cap(whatAt(s)) : what ? `Di ${Nm(s.label)}` : Nm(s.label)} terakhir ${perTxt(s.last!.per!, unit)} (${fmtDay(s.last!.date, today)}).`;
    return { kind: s ? 'ok' : 'empty', text: `${kit.Hey(lead || 'Belum bisa dibandingkan.')}${got}${tip}`, rows: s ? rowsFrom(s.es, today) : undefined, how };
  }
  // services and things without a unit: the average per trip over the last 3 months (else all time)
  const avgMode = !unit;
  const all3 = has.every((s) => s.n3 > 0);
  const val = (s: Side) => (avgMode ? (all3 ? s.avg! : s.avgAll!) : s.last!.per!);
  const ranked = has.slice().sort((a, b) => val(a) - val(b) || byDate(b.last!, a.last!));
  const best = ranked[0], worst = ranked[ranked.length - 1];
  const c = change(val(worst), val(best)), small = c.dir !== 'sama' && Math.abs(c.p) < 5;
  const by = (s: Side) => `${small ? 'sedikit ' : ''}lebih murah ${rs(val(worst) - val(s))} (−${pct(Math.abs(c.p))}%)`;
  const trip = q.dest || /transport/.test(best.last!.h.t.cat || '') ? 'sekali jalan' : 'sekali beli';
  const one = (s: Side) => avgMode ? `${Nm(s.label)} ${rs(val(s))} ${trip} (${all3 ? s.n3 : s.priced.length}x)` : `${Nm(s.label)} ${perTxt(val(s), unit)} (${fmtDay(s.last!.date, today)})`;
  let text: string;
  const subj = what && !dest ? `${what} ` : '';
  if (c.dir === 'sama') text = kit.Hey(`${subj}harganya sama${em}: ${ranked.map(one).join(', ')}.`);
  else if (avgMode) text = `${kit.Hey(`rata-rata ${all3 ? '3 bulan terakhir' : 'selama ini'}${q.dest ? ` ke ${q.dest}` : ''}`)}${em}: ${ranked.map(one).join(', ')} — ${small ? 'hampir sama, ' : ''}${Nm(best.label)} ${by(best)}.`;
  else {
    const tail = (s: Side) => `${perTxt(val(s), unit)} (${fmtDay(s.last!.date, today)})`;
    const lead = what ? `${what} ${ranked.length === 2 ? 'lebih' : 'paling'} murah di ${Nm(best.label)}` : `${Nm(best.label)} ${ranked.length === 2 ? 'lebih' : 'paling'} murah`;
    text = ranked.length === 2 && small
      ? `${kit.Hey(`${what ? `harga ${what}` : 'harganya'} hampir sama`)}${em}: ${Nm(best.label)} ${tail(best)} vs ${Nm(worst.label)} ${tail(worst)} — ${Nm(best.label)} ${by(best)}.`
      : ranked.length === 2
      ? `${kit.Hey(lead)}${em}: ${tail(best)} vs ${Nm(worst.label)} ${tail(worst)} — selisih ${rs(val(worst) - val(best))} (−${pct(Math.abs(c.p))}%).`
      : `${kit.Hey(lead)}${em}: ${tail(best)}. Lalu ${ranked.slice(1).map(one).join(', ')}.`;
  }
  // prices from far-apart dates are not a fair match: say so, and give the 3-month averages
  if (!avgMode) {
    const ds = ranked.map((s) => s.last!.date).sort(), far = daysFrom(ds[0], ds[ds.length - 1]) > 60;
    if (far) {
      text += ` Tapi tanggalnya berjauhan (${fmtDay(ds[0], today)} vs ${fmtDay(ds[ds.length - 1], today)}), jadi kurang adil.`;
      const w3 = ranked.filter((s) => s.n3);
      if (w3.length >= 2) text += ` Rata-rata 3 bulan terakhir: ${w3.map((s) => `${Nm(s.label)} ${perTxt(s.avg!, unit)}`).join(', ')}.`;
      else if (w3.length === 1) text += ` Dalam 3 bulan terakhir cuma ada di ${Nm(w3[0].label)} (rata-rata ${perTxt(w3[0].avg!, unit)}).`;
    }
  }
  if (missing.length) text += ` ${cap(missing.join(', '))} (yang tercatat).`;
  text += tip;
  const bars: Bars = { unit: avgMode ? trip : unit, items: ranked.map((s) => ({ label: Nm(s.label), v: Math.round(val(s)), sub: avgMode ? `${all3 ? s.n3 : s.priced.length}x` : fmtDay(s.last!.date, today), best: s === best && c.dir !== 'sama' && !small })) };
  return {
    kind: 'ok', text, big: c.dir === 'sama' ? 'Sama' : small ? 'Hampir sama' : Nm(best.label), bigSub: c.dir === 'sama' ? perTxt(val(best), avgMode ? '' : unit) : small ? `${Nm(best.label)} ${by(best)}` : by(best), tone: c.dir === 'sama' || small ? 'flat' : 'good',
    bars, rows: rowsFrom(ranked.flatMap((s) => s.priced.slice(-3)), today), how,
    next: ranked.slice(0, 2).map((s) => ({ label: `Harga di ${Nm(s.label)} naik?`, ask: `harga ${what || s.label}${what ? ` di ${s.label}` : ''} naik?` })),
  };
}

/** "Belanja di Indomaret vs Alfamart": the last 3 months at each, and the things bought at both. */
function compareShops(q: Query, lex: Lex, kit: ShopKit): Answer {
  const today = kit.today, from = addD(today, -92), sides = q.sides!;
  const stat = sides.map((s) => {
    const hs = hitsOf(q, s.units, lex).filter((h) => h.t.date >= from && h.t.date <= today);
    const visits = new Set(hs.map((h) => h.rcpt || h.t.rcpt || h.t.id)).size, sum = hs.reduce((a, h) => a + h.amt, 0);
    return { s, hs, visits, sum };
  });
  let text = `${kit.Hey('3 bulan terakhir')}${kit.em}: ${stat.map((x) => (x.visits ? `${Nm(x.s.label)} ${x.visits}x, total ${rs(x.sum)} (rata-rata ${rs(x.sum / x.visits)} sekali belanja)` : `${Nm(x.s.label)} belum ada`)).join('; ')}.`;
  // things bought at every shop compared, by kind (the first word: "telur ayam" and "telur" are both telur)
  const per = sides.map((s) => entriesOf(linesAt(q, s.units, lex)));
  const head = (e: Entry) => e.name.split(' ')[0];
  const kinds = [...new Set(per[0].map(head))].filter((k) => per.every((es) => es.some((e) => head(e) === k)));
  const items: { k: string; unit: string; sides: Side[] }[] = [];
  for (const k of kinds) {
    const es = per.map((x) => x.filter((e) => head(e) === k).map((e) => ({ ...e })));
    const { unit } = priceAll(es.flat(), k);
    const ss = es.map((x, i) => sideOf(sides[i].label, x, today));
    if (ss.every((s) => s.last)) items.push({ k, unit, sides: ss });
  }
  if (items.length) {
    const wins = new Map<string, string[]>();
    for (const it of items) { const b = it.sides.slice().sort((a, c) => a.last!.per! - c.last!.per!)[0]; if (it.sides.every((s) => Math.abs(s.last!.per! - b.last!.per!) < 0.5)) continue; const l = wins.get(b.label) || []; l.push(it.k); wins.set(b.label, l); }
    const ws = [...wins.entries()].sort((a, b) => b[1].length - a[1].length);
    text += ` Dari ${items.length} barang yang sama-sama kamu beli, ${ws.length ? ws.map(([l, ks]) => `${Nm(l)} lebih murah di ${ks.length} (${ks.join(', ')})`).join(', ') : 'harganya sama semua'}.`;
    text += ` ${items.slice(0, 4).map((it) => `${cap(it.k)}: ${it.sides.map((s) => `${Nm(s.label)} ${perTxt(s.last!.per!, it.unit)}`).join(' vs ')}`).join('; ')}.`;
  } else text += ' Belum ada barang yang sama-sama kamu beli di sana, jadi harganya belum bisa dibandingkan.';
  const bars: Bars = { unit: 'total 3 bulan', items: stat.map((x) => ({ label: Nm(x.s.label), v: Math.round(x.sum), sub: `${x.visits}x`, best: false })) };
  return {
    kind: 'ok', text, big: stat.map((x) => `${x.visits}x`).join(' · '), bigSub: `belanja 3 bulan terakhir · ${stat.map((x) => Nm(x.s.label)).join(' vs ')}`, tone: 'flat', bars,
    how: [...kit.howBase, `3 bulan terakhir = ${fmtDay(from, today)} sampai hari ini; struk yang dipecah per kategori dihitung sekali belanja.`, 'Barang dianggap sama kalau jenisnya sama (kata pertamanya), harganya dibandingkan per satuan dari pembelian terakhir di tiap toko.'],
    next: items.slice(0, 2).map((it) => ({ label: `${cap(it.k)} di mana termurah?`, ask: `${it.k} paling murah di mana` })),
  };
}

/** The answer to a comparison of shops, sellers or services. */
export function shopsAnswer(r: Read, lex: Lex, kit: ShopKit): Answer {
  const q = r.q, sides = q.sides || [], today = kit.today;
  if (sides.length < 2) return { kind: 'unknown', text: 'Mau bandingin apa sama apa? Coba misalnya “telur lebih murah di Indomaret atau Alfamart?”.', how: kit.howBase };
  const pl = places(lex);
  const what = q.units.map((u) => u.label).join(' ');
  // shops only: the shops as a whole
  if (!q.units.length && sides.every((s) => pl.has(s.label))) return compareShops(q, lex, kit);
  // a side never in the notes has no purchases (not "every purchase of the product")
  const es = sides.map((s) => (s.units.length ? entriesOf(hitsOf(q, [...q.units, ...s.units], lex)) : []));
  const flat = es.flat().map((e) => e);
  const { unit } = priceAll(flat);
  const ss = sides.map((s, i) => sideOf(s.label, es[i], today));
  // purchases of the product with no shop noted (only when shops are compared)
  const shopsCompared = q.units.length && sides.every((s) => pl.has(s.label) || s.units.length);
  const noShop = shopsCompared && !q.dest ? entriesOf(hitsOf(q, q.units, lex)).filter((e) => !storeOf(e.h.t)).length : 0;
  const how = [...kit.howBase,
    unit ? `Harga per ${unit} = harga yang dibayar ÷ jumlah yang dibeli; tiap ${what ? 'toko' : 'pilihan'} pakai pembelian terakhirnya.` : 'Tanpa satuan, dibandingkan rata-rata sekali beli/jalan dalam 3 bulan terakhir.',
    what ? `Barang dianggap sama kalau jenisnya sama (“${what}”), walau namanya beda di tiap toko.` : '',
    'Tanggal yang berjauhan (lebih dari 2 bulan) diberi catatan.',
  ].filter(Boolean);
  return compareSides(q, ss, unit, what, kit, noShop, how);
}

/** "Telur paling murah di mana?": every shop that sold it, cheapest first (null when fewer than two shops are known). */
export function shopsRank(r: Read, all: Hit[], kit: ShopKit, cheap: boolean): Answer | null {
  const q = r.q, today = kit.today;
  const es = entriesOf(all.filter((h) => h.t.type === 'out'));
  const { unit } = priceAll(es);
  const by = new Map<string, Entry[]>();
  let noShop = 0;
  for (const e of es) { const s = storeOf(e.h.t); if (!s) { noShop++; continue; } const l = by.get(s) || []; l.push(e); by.set(s, l); }
  const ss = [...by.entries()].map(([l, x]) => sideOf(l, x, today)).filter((s) => s.last);
  if (ss.length < 2) return null;
  const ranked = ss.sort((a, b) => (cheap ? a.last!.per! - b.last!.per! : b.last!.per! - a.last!.per!) || byDate(b.last!, a.last!));
  const what = q.units.map((u) => u.label).join(' ');
  const one = (s: Side) => `${Nm(s.label)} ${perTxt(s.last!.per!, unit)} (${fmtDay(s.last!.date, today)})`;
  let text = `${kit.Hey(`${what} paling ${cheap ? 'murah' : 'mahal'} di ${Nm(ranked[0].label)}`)}${kit.em}: ${perTxt(ranked[0].last!.per!, unit)} (${fmtDay(ranked[0].last!.date, today)}). Lalu ${ranked.slice(1).map(one).join(', ')}.`;
  const ds = ranked.map((s) => s.last!.date).sort();
  if (daysFrom(ds[0], ds[ds.length - 1]) > 60) text += ` Tanggalnya berjauhan (${fmtDay(ds[0], today)} – ${fmtDay(ds[ds.length - 1], today)}), jadi anggap kisaran saja.`;
  if (noShop) text += ` ${noShop} pembelian ${what} tanpa nama toko nggak ikut; biar ikut, tulis tokonya, misal “${what} 1 kg di pasar”.`;
  return {
    kind: 'ok', text, big: Nm(ranked[0].label), bigSub: `${perTxt(ranked[0].last!.per!, unit)} · harga terakhir`, tone: cheap ? 'good' : 'flat',
    bars: { unit, items: ranked.map((s, i) => ({ label: Nm(s.label), v: Math.round(s.last!.per!), sub: fmtDay(s.last!.date, today), best: i === 0 && cheap })) },
    rows: rowsFrom(ranked.map((s) => s.last!), today),
    how: [...kit.howBase, `Tiap toko pakai harga terakhirnya${unit ? ` per ${unit}` : ''}; tokonya dari nama struk atau “di …” di catatan.`],
    next: ranked.slice(0, 2).length === 2 ? [{ label: `${Nm(ranked[0].label)} vs ${Nm(ranked[1].label)}`, ask: `${what} di ${ranked[0].label} atau ${ranked[1].label}` }] : undefined,
  };
}
