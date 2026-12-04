// Dwit's "kenapa" (stage 5b-1): why spending went up (or down) — overall, for one category, or for one thing — and
// why a budget burst. The change is taken apart by category, then inside the top ones by subcategory (or by place /
// item for one thing): more often, pricier per time, new (not bought in the 3 months before), big one-offs, fixed
// costs. Against the same days of the period before; when a "boros" question shows no rise there, against the average
// of the 3 periods before. Early in the month (< 7 days) with no period said: the last 30 days against the 30 before.
// The same book-keeping as Rekap. Pure: no storage or UI.
import { CATS } from '../model.ts';
import { stats } from '../stats.ts';
import { norm, rs, rx, STOP } from './text.ts';
import { addD, daysFrom, fmtDay, fmtRange, type Span } from './when.ts';
import { current, prevOf, windows } from './period.ts';
import { perTx } from './rank.ts';
import type { Hit } from './run.ts';
import type { Lex } from './lexicon.ts';
import type { Answer, Row } from './say.ts';
import type { Read } from './parse.ts';

export interface WhyKit {
  Hey: (s: string) => string; em: string; today: string; howBase: string[];
  /** The subject as said ("jajan", "bensin"), or ''. */
  subj: string;
  /** The book's monthly limits per category. */
  budgets: Record<string, number>;
  rows: (hs: Hit[], n?: number) => { rows: Row[]; more: number };
}
interface Win { from: string; to: string }
/** A transaction with its weight: 1, or 1/k when the base is the average of k periods. */
interface W { h: Hit; w: number }
interface Piece { kind: 'often' | 'pricier' | 'new' | 'big' | 'fixed' | 'adj'; name: string; d: number; txt: string; top?: number }
interface Group { key: string; name: string; a: number; b: number; d: number; pieces: Piece[] }
type Fall = NonNullable<Answer['fall']>;

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const plain = (s: Span) => s.label.replace(/ \(.*\)$/, '');
const inW = (h: Hit, w: Win) => h.t.date >= w.from && h.t.date <= w.to;
const sumW = (xs: W[]) => xs.reduce((s, x) => s + x.h.amt * x.w, 0);
const quote = (h: Hit) => `“${h.items.length ? h.items[0].name : h.t.rcptName || h.t.note || h.t.sub || ''}”`;
const pct = (p: number) => { const a = Math.abs(p), v = a >= 10 ? Math.round(a) : Math.round(a * 10) / 10; return String(v).replace('.', ','); };
const times = (n: number) => (Math.abs(n - Math.round(n)) < 0.05 ? String(Math.round(n)) : String(Math.round(n * 10) / 10).replace('.', ','));
/** How many times: one receipt (all its parts) is one time. */
const visits = (xs: W[]) => { const m = new Map<string, number>(); for (const x of xs) m.set(x.h.t.rcpt || x.h.t.id, x.w); return [...m.values()].reduce((s, w) => s + w, 0); };
/** Verbs that only say "paid for it" ("beli hp" is the phone; "servis motor", "makan siang" keep their verb). */
const PAID = /^(beli|membeli|bayar|bayarin|pesan|order|isi|ngisi|pakai|pake|kirim|transfer|tf|top|topup|dapat|dapet|terima|nerima|ke|di)$/;
/** A place or thing, for "new" and for examples: the first two words of the note that are not small words. */
export function itemKey(h: Hit): string {
  const ws = norm(h.items.length ? h.items[0].name : h.t.rcptName || h.t.note || '').replace(/\b\d[\d.,]*\b/g, ' ').split(' ').filter((w) => w.length > 1 && !STOP.has(w) && !PAID.test(w));
  return ws.slice(0, 2).join(' ') || `${h.t.cat}|${h.t.sub}`;
}
const keyName = (k: string, h?: Hit) => (k.includes('|') ? h?.t.sub || k.split('|')[1] : k.split(' ').map((w) => (w.length <= 2 ? w.toUpperCase() : w.charAt(0).toUpperCase() + w.slice(1))).join(' '));

/** The change inside one group, taken apart (the pieces add up to the group's change). */
function pieces(A: W[], B: W[], before: Set<string>, cut: number, inner: 'sub' | 'key', isAvg: boolean, bName: string, inc = false): Piece[] {
  const out: Piece[] = [], bw = isAvg ? 'biasanya ±' : 'dulu ';
  // amounts from an average of periods are rounded to the thousand ("226,7rb" reads like a fact, it is not)
  const m = (x: number) => rs(isAvg ? Math.round(x / 1000) * 1000 : x);
  const vs = (a: number, b: number) => (isAvg ? `${times(a)}x, biasanya ±${times(b)}x` : `${times(a)}x vs ${times(b)}x`);
  // balance adjustments: counted (as Rekap), but not a habit
  const adjA = A.filter((x) => x.h.t.adj || /^selisih/.test(x.h.t.cat || '')), adjB = B.filter((x) => x.h.t.adj || /^selisih/.test(x.h.t.cat || ''));
  const dAdj = sumW(adjA) - sumW(adjB);
  if (Math.abs(dAdj) >= 1) out.push({ kind: 'adj', name: 'Selisih saldo', d: dAdj, txt: `penyesuaian saldo ${dAdj > 0 ? '+' : '−'}${m(Math.abs(dAdj))}` });
  const rest = (xs: W[], skip: W[]) => xs.filter((x) => !skip.includes(x));
  let a = rest(A, adjA), b = rest(B, adjB);
  // fixed costs (rent, instalments)
  // (money in has no fixed costs or one-offs to set apart: a salary is big every month)
  const fA = inc ? [] : a.filter((x) => x.h.t.fixed), fB = inc ? [] : b.filter((x) => x.h.t.fixed), dF = sumW(fA) - sumW(fB);
  if (Math.abs(dF) >= 1) {
    const names = [...new Set([...fA, ...fB].map((x) => x.h.t.note || x.h.t.sub || ''))].filter(Boolean).slice(0, 2).join(', ');
    out.push({ kind: 'fixed', name: names || 'Pengeluaran tetap', d: dF, txt: `pengeluaran tetap ${names ? `(${names}) ` : ''}${dF > 0 ? '+' : '−'}${m(Math.abs(dF))}` });
  }
  a = rest(a, fA); b = rest(b, fB);
  // big one-offs, on either side
  const gA = inc ? [] : a.filter((x) => x.h.amt >= cut), gB = inc ? [] : b.filter((x) => x.h.amt >= cut), dG = sumW(gA) - sumW(gB);
  if (gA.length || gB.length) {
    const top = gA.slice().sort((x, y) => y.h.amt - x.h.amt)[0], topB = gB.slice().sort((x, y) => y.h.amt - x.h.amt)[0];
    const txt = top ? `${quote(top.h)} ${m(top.h.amt)} (sekali besar${topB ? `; ${bName} ada ${quote(topB.h)} ${m(topB.h.amt)}` : ''})${gA.length > 1 ? ` dan ${gA.length - 1} lainnya` : ''}` : `${bName} ada ${quote(topB!.h)} ${m(topB!.h.amt)}`;
    if (Math.abs(dG) >= 1) out.push({ kind: 'big', name: top ? quote(top.h).slice(1, -1) : 'Sekali besar', d: dG, txt, top: top?.h.amt });
  }
  a = rest(a, gA); b = rest(b, gB);
  // new: places or things not bought in the 3 months before
  const nA = a.filter((x) => !before.has(itemKey(x.h)));
  if (nA.length) {
    const by = new Map<string, { v: number; h: Hit }>();
    for (const x of nA) { const k = itemKey(x.h), e = by.get(k) || { v: 0, h: x.h }; e.v += x.h.amt; by.set(k, e); }
    const list = [...by.entries()].sort((x, y) => y[1].v - x[1].v);
    const v = list.reduce((s, [, e]) => s + e.v, 0);
    out.push({ kind: 'new', name: list.length === 1 ? keyName(list[0][0], list[0][1].h) : 'Hal baru', d: v, txt: `ada yang baru: ${list.slice(0, 2).map(([k, e]) => `${keyName(k, e.h)} ${m(e.v)}`).join(', ')}${list.length > 2 ? ` dan ${list.length - 2} lainnya` : ''}` });
  }
  a = rest(a, nA);
  // the rest by subcategory (or place / thing): how often, and how much each time
  const gk = (x: W) => (inner === 'sub' ? `${x.h.t.cat}|${x.h.t.sub || '-'}` : itemKey(x.h));
  const keys = new Set([...a, ...b].map(gk));
  for (const k of keys) {
    const ga = a.filter((x) => gk(x) === k), gb = b.filter((x) => gk(x) === k);
    const sa = sumW(ga), sb = sumW(gb), na = visits(ga), nb = visits(gb);
    const any = ga[0]?.h || gb[0]?.h;
    const name = inner === 'sub' ? any?.t.sub || 'Lainnya' : keyName(k, any);
    // an example name inside a subcategory: the place / thing bought most often now
    const exs = new Map<string, number>(); for (const x of ga) exs.set(itemKey(x.h), (exs.get(itemKey(x.h)) || 0) + 1);
    const ex = inner === 'sub' ? [...exs.entries()].sort((x, y) => y[1] - x[1])[0]?.[0] : undefined;
    const exTxt = ex && !ex.includes('|') && !norm(keyName(ex)).includes(norm(name)) && !norm(name).includes(norm(keyName(ex))) ? `, mis. ${keyName(ex)}` : '';
    if (!nb && na) { out.push({ kind: 'often', name, d: sa, txt: `${name} ${times(na)}x, ${isAvg ? 'biasanya' : bName} nggak ada (+${m(sa)})${exTxt}` }); continue; }
    if (!na && nb) { out.push({ kind: 'often', name, d: -sb, txt: `${name} nggak ada lagi (−${m(sb)})` }); continue; }
    if (!na && !nb) continue;
    const ab = sb / nb, freq = (na - nb) * ab, price = sa - sb - freq;
    if (Math.abs(freq) >= 1) out.push({ kind: 'often', name, d: freq, txt: `${name} ${freq > 0 ? 'lebih sering' : 'lebih jarang'} (${vs(na, nb)}, ${freq > 0 ? '+' : '−'}${m(Math.abs(freq))})${freq > 0 ? exTxt : ''}` });
    if (Math.abs(price) >= 1) out.push({ kind: 'pricier', name, d: price, txt: `${name} ${inc ? (price > 0 ? 'lebih besar' : 'lebih kecil') : price > 0 ? 'lebih mahal' : 'lebih murah'} per kali (rata-rata ${m(sa / na)}, ${bw}${m(ab)}, ${price > 0 ? '+' : '−'}${m(Math.abs(price))})${price > 0 ? exTxt : ''}` });
  }
  return out.sort((x, y) => Math.abs(y.d) - Math.abs(x.d));
}

/** The windows: what is explained, the same days before, and up to 3 periods before (for the average). */
function windowsOf(r: Read, today: string): { a: Win; b: Win; avg: Win[]; aName: string; bName: string; aShort: string; bShort: string; aFull: string; named: boolean; note?: string; unitN: string } {
  const sp = r.q.spans.filter((s) => s.unit !== 'wd' && s.unit !== 'all' && s.unit !== 'now');
  if (!sp.length && Number(today.slice(8)) < 7) {
    const a = { from: addD(today, -29), to: today }, b = { from: addD(today, -59), to: addD(today, -30) };
    return { a, b, avg: [b, { from: addD(today, -89), to: addD(today, -60) }, { from: addD(today, -119), to: addD(today, -90) }], aName: '30 hari terakhir', bName: '30 hari sebelumnya', aShort: '30 hari terakhir', bShort: '30 hari sebelumnya', aFull: '30 hari terakhir', named: false, unitN: 'periode 30 hari', note: `Bulan baru jalan ${Number(today.slice(8))} hari, jadi kupakai 30 hari terakhir (${fmtRange(a.from, a.to, today)}) dibanding 30 hari sebelumnya.` };
  }
  let cur: Span, base: Span, named = false;
  if (sp.length >= 2) { const [x, y] = sp; [cur, base] = x.from >= y.from ? [x, y] : [y, x]; named = true; }
  else if (sp.length === 1) { cur = sp[0]; base = prevOf(cur); }
  else { cur = current('month', today); base = prevOf(cur); }
  const w = windows(cur, base, today), avg: Win[] = [];
  let pv = base;
  for (let i = 0; i < 3; i++) { avg.push(windows(cur, pv, today).b); pv = prevOf(pv); }
  const unitN = cur.unit === 'week' ? 'minggu' : cur.unit === 'year' ? 'tahun' : cur.unit === 'quarter' ? 'kuartal' : 'bulan';
  const aName = w.partial ? `${plain(cur)} (${fmtRange(w.a.from, w.a.to, today)})` : plain(cur), bName = w.partial ? fmtRange(w.b.from, w.b.to, today) : plain(base);
  // the name on the chart: "bulan lalu (November)" → November
  const aFull = w.partial ? plain(cur) : cur.label.match(/\(([^)]+)\)$/)?.[1] || plain(cur);
  return { a: w.a, b: w.b, avg, aName, bName, aShort: plain(cur), bShort: w.partial ? fmtRange(w.b.from, w.b.to, today) : plain(base), aFull, named, unitN };
}

export interface Explained { groups: Group[]; d: number; A: number; B: number; fall: Fall; isAvg: boolean }
/** Take the change apart: groups (categories / subcategories / one thing) with their pieces, and the waterfall. */
export function explain(hs: Hit[], a: Win, bs: Win[], level: 'cat' | 'sub' | 'one', isAvg: boolean, names: { a: string; b: string; one: string }, today: string, inc = false): Explained {
  const A: W[] = hs.filter((h) => inW(h, a)).map((h) => ({ h, w: 1 }));
  const B: W[] = bs.flatMap((b) => hs.filter((h) => inW(h, b)).map((h) => ({ h, w: 1 / bs.length })));
  // what was bought in the 3 months before (for "new"), and what is a big one-off
  const before = new Set(hs.filter((h) => h.t.date >= addD(a.from, -91) && h.t.date < a.from).map(itemKey));
  // a usual day, without the big ones themselves (a new phone must not raise the bar it is measured against)
  const days = Math.max(1, daysFrom(a.from, a.to) + 1), daily = sumW(A.filter((x) => !x.h.t.fixed && x.h.amt < 300_000)) / days, cut = Math.max(300_000, daily * 4);
  const bName = isAvg ? 'biasanya' : names.b;
  const gk = (x: W) => (level === 'cat' ? x.h.t.cat || '-' : level === 'sub' ? x.h.t.sub || '-' : 'one');
  const groups: Group[] = [];
  for (const k of new Set([...A, ...B].map(gk))) {
    const ga = A.filter((x) => gk(x) === k), gb = B.filter((x) => gk(x) === k), sa = sumW(ga), sb = isAvg ? Math.round(sumW(gb) / 1000) * 1000 : sumW(gb);
    const subs = new Set([...ga, ...gb].map((x) => x.h.t.sub || '-'));
    const inner = level === 'cat' && subs.size >= 2 ? 'sub' : 'key';
    groups.push({ key: k, name: level === 'cat' ? CATS[k]?.n || k : level === 'sub' ? k : names.one, a: sa, b: sb, d: sa - sb, pieces: pieces(ga, gb, before, cut, inner, isAvg, bName, inc) });
  }
  groups.sort((x, y) => Math.abs(y.d) - Math.abs(x.d));
  const R = (x: number) => (isAvg ? Math.round(x / 1000) * 1000 : x);
  const sA = sumW(A), sB = R(sumW(B)), d = sA - sB;
  // the waterfall: base → up to 5 steps (+ the rest) → now; one thing: its pieces are the steps
  const steps0 = level === 'one' ? (groups[0]?.pieces || []).map((p) => ({ label: cap(p.kind === 'new' ? `baru: ${p.name}` : p.kind === 'big' ? p.name : p.kind === 'often' ? `${p.name} ${p.d > 0 ? 'lebih sering' : 'lebih jarang'}` : p.kind === 'pricier' ? `${p.name} ${p.d > 0 ? 'lebih mahal' : 'lebih murah'}` : p.name), v: Math.round(p.d) }))
    : groups.filter((g) => Math.abs(g.d) >= 1).map((g) => ({ label: g.name, v: Math.round(g.d) }));
  const steps = steps0.slice(0, 5), restV = steps0.slice(5).reduce((s, x) => s + x.v, 0);
  if (Math.abs(restV) >= 1) steps.push({ label: 'Lainnya', v: restV });
  return { groups, d, A: sA, B: sB, isAvg, fall: { from: { label: isAvg ? 'Rata-rata' : cap(names.b), v: Math.round(sB) }, steps, to: { label: cap(names.a), v: Math.round(sA) } } };
}
/** One group in words: "**Makan & Minum +450rb** — ngopi lebih sering (…) dan ada yang baru: Sushi Tei 280rb". */
export function groupText(g: Group, one: boolean): string {
  const dir = Math.sign(g.d), main = g.pieces.filter((p) => Math.sign(p.d) === dir).slice(0, 2);
  const why = main.map((p) => p.txt).join(' dan ');
  return one ? why : `**${g.name} ${g.d > 0 ? '+' : '−'}${rs(Math.abs(g.d))}**${why ? ` — ${why}` : ''}`;
}

/** The answer to "kenapa bulan ini boros?", "kenapa jajan banyak?", "kenapa bensin naik?", "kenapa anggaran makan jebol?". */
export function whyAnswer(r: Read, lex: Lex, kit: WhyKit): Answer {
  const q = r.q, today = kit.today;
  if (q.why === 'budget') return budgetWhy(r, lex, kit);
  const hs = perTx(q, lex, false);
  const W0 = windowsOf(r, today), down = q.whyDir === 'down';
  const oneCat = q.units.length === 1 && q.units[0].k === 'cat';
  const level: 'cat' | 'sub' | 'one' = !q.units.length ? 'cat' : oneCat ? 'sub' : 'one';
  const what = q.units.length ? kit.subj || 'itu' : 'pengeluaran';
  const names = { a: W0.aFull, b: W0.bShort, one: cap(what) };
  let ex = explain(hs, W0.a, [W0.b], level, false, names, today);
  if (!ex.A && !ex.B) return { kind: 'empty', text: `${kit.Hey(`${W0.aName} dan ${W0.bName} belum ada ${what}`)}, jadi belum ada yang bisa dijelaskan.`, how: kit.howBase };
  // a "boros" question with no rise against last period: the average of the periods before, if that shows one
  const first = hs.reduce((m, h) => (h.t.date < m ? h.t.date : m), today);
  const avgWins = W0.avg.filter((w) => w.to >= first);
  const avgEx = avgWins.length >= 2 ? explain(hs, W0.a, avgWins, level, true, names, today) : null;
  const small = (e: Explained) => !e.B || Math.abs(e.d) / e.B < 0.05;
  let lead = '';
  const chg = (e: Explained) => (e.B ? `${e.d >= 0 ? '+' : '−'}${pct((e.d / e.B) * 100)}%` : 'baru');
  const word = (dd: number) => (q.units.length ? (dd > 0 ? 'naik' : 'turun') : dd > 0 ? 'lebih boros' : 'lebih hemat');
  const against = (e: Explained) => (e.isAvg ? `rata-rata ${avgWins.length} ${W0.unitN} sebelumnya${W0.note ? '' : ' di hari yang sama'} (${rs(e.B)})` : `${W0.bName} (${rs(e.B)})`);
  let explainIt = true;
  if (!down && ex.d <= 0) {
    if (avgEx && avgEx.d > 0 && !small(avgEx)) {
      lead = `${kit.Hey(`dibanding ${W0.bName} ${what} ${W0.aShort} sebenarnya ${small(ex) ? 'hampir sama' : `${word(ex.d)} ${rs(Math.abs(ex.d))}`}`)}, tapi dibanding ${against(avgEx)} memang ${word(avgEx.d)} ${rs(avgEx.d)} (${chg(avgEx)}): ${rs(avgEx.A)}.`;
      ex = avgEx;
    } else {
      const big2 = ex.groups.filter((g) => g.a > 0).sort((x, y) => y.a - x.a).slice(0, 2);
      lead = `${kit.Hey(`${what} ${W0.aName} nggak boros kok`)} 👍 ${small(ex) ? `Hampir sama dengan ${W0.bName} (${rs(ex.A)} vs ${rs(ex.B)})` : `${cap(word(ex.d))} ${rs(Math.abs(ex.d))} dari ${W0.bName} (${rs(ex.A)} vs ${rs(ex.B)})`}${avgEx ? `, dan ${small(avgEx) ? 'hampir sama dengan' : `${word(avgEx.d)} ${rs(Math.abs(avgEx.d))} dari`} rata-rata ${avgWins.length} ${W0.unitN} sebelumnya (${rs(avgEx.B)})` : ''}.${level !== 'one' && big2.length ? ` Yang paling banyak ${W0.aShort}: ${big2.map((g) => `${g.name} ${rs(g.a)}`).join(', ')}.` : ''}`;
      explainIt = !small(ex);
    }
  } else if (down && ex.d >= 0) {
    lead = `${kit.Hey(`${what} ${W0.aName} sebenarnya nggak ${q.units.length ? 'turun' : 'lebih hemat'}`)}: ${small(ex) ? `hampir sama dengan ${W0.bName}` : `${word(ex.d)} ${rs(ex.d)} dari ${W0.bName}`} (${rs(ex.A)} vs ${rs(ex.B)}).`;
  } else {
    lead = `${kit.Hey(q.units.length ? `${what} ${W0.aName} ${rs(ex.A)}, ${W0.bName} ${rs(ex.B)} — ${word(ex.d)} ${rs(Math.abs(ex.d))} (${chg(ex)})` : `${W0.aName} kamu ${word(ex.d)} ${rs(Math.abs(ex.d))} (${chg(ex)})`)}${kit.em}${q.units.length ? '.' : ` dibanding ${W0.bName}: ${rs(ex.A)} vs ${rs(ex.B)}.`}`;
  }
  let text = lead;
  if (explainIt) {
    const dir = Math.sign(ex.d), same = ex.groups.filter((g) => Math.sign(g.d) === dir && Math.abs(g.d) >= 1), opp = ex.groups.filter((g) => Math.sign(g.d) === -dir && Math.abs(g.d) >= 1);
    if (level === 'one') { const t = groupText(ex.groups[0], true); if (t) text += ` ${cap(dir > 0 ? 'penyebabnya' : 'yang bikin turun')}: ${t}.`; }
    else {
      const top = same.slice(0, 3).map((g, i) => (i < 2 ? groupText(g, false) : `**${g.name} ${g.d > 0 ? '+' : '−'}${rs(Math.abs(g.d))}**`));
      if (top.length) text += ` ${dir > 0 ? 'Penyebab utamanya' : 'Paling hemat di'}: ${top.join('; ')}.`;
      if (opp.length) text += ` ${dir > 0 ? 'Yang turun' : 'Yang naik'}: ${opp.slice(0, 2).map((g) => `${g.name} ${g.d > 0 ? '+' : '−'}${rs(Math.abs(g.d))}`).join(', ')}.`;
    }
    // one big purchase that makes the difference on its own
    const bigs = ex.groups.flatMap((g) => g.pieces.filter((p) => p.kind === 'big' && p.top));
    const big = bigs.sort((x, y) => y.top! - x.top!)[0];
    if (big && dir > 0 && big.top! >= ex.d * 0.5) { const rest = ex.d - big.top!; text += ` Tanpa “${big.name}” (${rs(big.top!)}), ${rest < -1 ? `kamu malah lebih hemat ${rs(-rest)}` : `selisihnya tinggal ${rs(Math.max(0, rest))}`}.`; }
  }
  const A = hs.filter((h) => inW(h, W0.a));
  const topCat = level === 'cat' ? ex.groups.find((g) => g.d > 0) : undefined;
  return {
    kind: 'ok', text, big: !ex.B ? rs(ex.A) : `${ex.d >= 0 ? '+' : '−'}${rs(Math.abs(ex.d))}`, bigSub: `${rs(ex.B)} → ${rs(ex.A)} · ${ex.isAvg ? `rata-rata → ${W0.aFull}` : `${W0.bShort} → ${W0.aFull}`}`,
    tone: small(ex) ? 'flat' : ex.d > 0 ? 'bad' : 'good', fall: ex.fall, assume: W0.note,
    ...kit.rows(A.slice().sort((x, y) => y.amt - x.amt), 5),
    how: [...kit.howBase,
      `Dibandingkan: ${fmtRange(W0.a.from, W0.a.to, today)} (${rx(ex.A)}) dan ${ex.isAvg ? `rata-rata ${avgWins.map((w) => fmtRange(w.from, w.to, today)).join(', ')}` : fmtRange(W0.b.from, W0.b.to, today)} (${rx(ex.B)}).`,
      'Lebih sering = selisih jumlah kali × harga rata-rata sebelumnya; lebih mahal per kali = sisanya (selisih harga rata-rata × jumlah kali sekarang). Satu struk dihitung sekali.',
      'Hal baru = tempat/barang yang nggak ada dalam 3 bulan sebelumnya; sekali besar = transaksi di atas 300rb dan 4× rata-rata belanja harian; pengeluaran tetap dipisah.',
      'Sama dengan Rekap: transfer antardompet, investasi, dan pinjaman nggak dihitung sebagai pengeluaran.'],
    next: [
      ...(topCat ? [{ label: `Kenapa ${topCat.name} naik?`, ask: `kenapa ${topCat.name.toLowerCase()} ${W0.aShort} naik` }] : []),
      { label: 'Transaksi terbesar', ask: `transaksi paling besar ${W0.aShort === '30 hari terakhir' ? 'bulan ini' : W0.aShort}` },
      { label: 'Anggaranku aman?', ask: 'aman nggak bulan ini' },
    ].slice(0, 3),
  };
}

/** "kenapa anggaran makan jebol?": when it crossed, the causes against last month, the biggest spends, usual use. */
function budgetWhy(r: Read, lex: Lex, kit: WhyKit): Answer {
  const q = r.q, today = kit.today, mk = today.slice(0, 7), lim = Object.entries(kit.budgets || {}).filter(([, v]) => v > 0);
  if (!lim.length) return { kind: 'ok', text: `${kit.Hey('kamu belum pasang anggaran')}, jadi belum ada yang bisa jebol 😄 Bisa dipasang di Rekap → Anggaran.`, how: kit.howBase };
  const txs = lex.docs.map((d) => d.t).filter((t) => q.book === 'all' || (t.book || 'pribadi') === q.book);
  const st = stats(txs, mk), dim = Number(addD(addD(mk + '-01', 32).slice(0, 8) + '01', -1).slice(8)), day = Number(today.slice(8));
  const used = (c: string) => (st.byCat[c] || 0) / (kit.budgets[c] || 1);
  const cu = q.units.find((u) => u.k === 'cat' || u.k === 'sub') as { cat: string } | undefined;
  let cat = cu ? cu.cat : '';
  if (!cat) {
    const worst = lim.map(([c]) => c).sort((x, y) => used(y) - used(x))[0];
    if (used(worst) < Math.max(0.8, day / dim + 0.1)) return { kind: 'ok', text: `${kit.Hey('semua anggaran masih aman')} 👍 Yang paling banyak terpakai: ${CATS[worst]?.n || worst} ${Math.round(used(worst) * 100)}% (bulan sudah jalan ${Math.round((day / dim) * 100)}%).`, how: kit.howBase, next: [{ label: 'Semua anggaran', ask: 'aman nggak bulan ini' }] };
    cat = worst;
  }
  const name = CATS[cat]?.n || cat, L = kit.budgets[cat] || 0;
  if (!L) {
    const a = whyAnswer({ ...r, q: { ...q, why: 'spend', units: [{ k: 'cat', cat, label: name }] } }, lex, { ...kit, subj: name });
    return { ...a, text: `${name} belum punya anggaran, jadi belum bisa jebol 😄 ${a.text}` };
  }
  const S = st.byCat[cat] || 0, u = S / L, pace = day / dim;
  // when it crossed the limit
  let cum = 0, cross = '';
  for (const t of txs.filter((x) => x.type === 'out' && x.cat === cat && x.date.startsWith(mk)).sort((a, b) => (a.date < b.date ? -1 : 1))) { cum += t.amount; if (!cross && cum > L) cross = t.date; }
  // usual use: the last 3 full months against today's limit
  const prev = [1, 2, 3].map((i) => { const d = new Date(Date.UTC(Number(mk.slice(0, 4)), Number(mk.slice(5, 7)) - 1 - i, 1)); return d.toISOString().slice(0, 7); }).map((m) => stats(txs, m).byCat[cat] || 0).filter((v) => v > 0);
  const usual = prev.length ? prev.reduce((s, v) => s + v, 0) / prev.length : 0;
  let text: string;
  if (S > L) text = `${kit.Hey(`anggaran ${name} lewat ${rs(S - L)}`)} (terpakai ${Math.round(u * 100)}% dari ${rs(L)}) — sudah lewat sejak ${fmtDay(cross, today)}, waktu bulan baru jalan ${Math.round((Number(cross.slice(8)) / dim) * 100)}%.`;
  else if (u >= 0.8 || u > pace + 0.1) text = `${kit.Hey(`anggaran ${name} belum lewat, tapi sudah terpakai ${Math.round(u * 100)}%`)} (${rs(S)} dari ${rs(L)}) padahal bulan baru jalan ${Math.round(pace * 100)}%.`;
  else text = `${kit.Hey(`anggaran ${name} masih aman`)} 👍 Terpakai ${Math.round(u * 100)}% (${rs(S)} dari ${rs(L)}), bulan sudah jalan ${Math.round(pace * 100)}%.`;
  // the causes against last month (same days), or the usual when last month was higher
  const hs = perTx({ ...q, units: [{ k: 'cat', cat, label: name }] }, lex, false);
  const cur = current('month', today), base = prevOf(cur), w = windows(cur, base, today);
  const bName = fmtRange(w.b.from, w.b.to, today), names = { a: 'bulan ini', b: bName, one: name };
  let ex = explain(hs, w.a, [w.b], 'sub', false, names, today);
  if (ex.d <= 0) {
    const avg: Win[] = []; let pv = base; for (let i = 0; i < 3; i++) { avg.push(windows(cur, pv, today).b); pv = prevOf(pv); }
    const e2 = explain(hs, w.a, avg, 'sub', true, names, today);
    if (e2.d > 0) ex = e2;
  }
  if (ex.d > 0 && S > L * 0.5) {
    const top = ex.groups.filter((g) => g.d > 0).slice(0, 2).map((g) => groupText(g, false));
    text += ` Dibanding ${ex.isAvg ? `biasanya di hari yang sama (${rs(ex.B)})` : `${bName} (${rs(ex.B)})`} naik ${rs(ex.d)}${top.length ? `: ${top.join('; ')}` : ''}.`;
  }
  if (usual) text += ` Biasanya kamu pakai ±${Math.round((usual / L) * 100)}% anggaran ini (rata-rata ${prev.length} bulan ${rs(usual)})${usual > L * 1.1 ? ' — batasnya memang di bawah kebiasaanmu' : ''}.`;
  const A = hs.filter((h) => inW(h, w.a)).sort((x, y) => y.amt - x.amt);
  return {
    kind: 'ok', text, big: S > L ? `−${rs(S - L)}` : `${Math.round(u * 100)}%`, bigSub: S > L ? `lewat dari ${rs(L)} · ${name}` : `terpakai dari ${rs(L)} · ${name}`, tone: S > L ? 'bad' : u >= 0.8 || u > pace + 0.1 ? 'flat' : 'good',
    progress: [{ id: cat, kind: 'budget', label: name, sub: `${rs(S)} dari ${rs(L)}`, v: S, max: L, tone: S > L ? 'over' : u >= 0.8 || u > pace + 0.1 ? 'warn' : 'ok' }],
    // the waterfall only with the causes it shows
    fall: ex.d > 0 && S > L * 0.5 ? ex.fall : undefined, ...kit.rows(A, 3),
    how: [...kit.howBase, `Anggaran ${name} ${rx(L)}; terpakai bulan ini ${rx(S)} (sama dengan kartu Anggaran di Rekap).`, cross ? `Lewat batas pada ${fmtDay(cross, today)}, saat totalnya melewati ${rx(L)}.` : '', `Pembanding: ${ex.isAvg ? 'rata-rata 3 bulan sebelumnya di hari yang sama' : `${bName}`} (${rx(ex.B)}).`, usual ? `“Biasanya” = rata-rata ${prev.length} bulan penuh terakhir dibanding batas anggaran sekarang.` : ''].filter(Boolean),
    next: [{ label: 'Semua anggaran', ask: 'aman nggak bulan ini' }, { label: `Kenapa ${name} naik?`, ask: `kenapa ${name.toLowerCase()} bulan ini naik` }],
  };
}
