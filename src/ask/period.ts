// Dwit's period comparisons (stage 2b): this month against last month (or week, year, two named months), on the same
// days while a period is still running (1–3 Des vs 1–3 Nov), with the 3–5 biggest causes, a word when one big one-off
// or a fixed expense makes the difference, the 3-period average when no comparison was named, and a running-total
// chart. The same book-keeping as Rekap. Pure: no storage or UI.
import { CATS } from '../model.ts';
import { rs, rx } from './text.ts';
import { addD, addM, BULAN, daysFrom, fmtRange, type Span } from './when.ts';
import type { Hit } from './run.ts';
import type { Answer, Row } from './say.ts';
import type { Read } from './parse.ts';

export interface PeriodKit {
  Hey: (s: string) => string; em: string; subj: string; howBase: string[]; today: string;
  /** Money in (pemasukan, gaji) instead of spending. */
  isIn: boolean;
  rows: (hs: Hit[], n?: number) => { rows: Row[]; more: number };
}
interface Win { from: string; to: string }
type Chart2 = NonNullable<Answer['chart2']>;

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const plain = (s: Span) => s.label.replace(/ \(.*\)$/, '');
const inW = (h: Hit, w: Win) => h.t.date >= w.from && h.t.date <= w.to;
const sum = (hs: Hit[]) => hs.reduce((s, h) => s + h.amt, 0);
const quote = (h: Hit) => `“${h.items.length ? h.items[0].name : h.rcpt && h.t.rcptName ? h.t.rcptName : h.t.note}”`;
function pct(p: number): string { const a = Math.abs(p), v = a >= 10 ? Math.round(a) : Math.round(a * 10) / 10; return String(v).replace('.', ','); }

/** The period before, of the same kind: the month before, the week before, the year before. */
export function prevOf(s: Span): Span {
  const len = daysFrom(s.from, s.to) + 1;
  let from: string, to: string;
  if (s.unit === 'month') { from = addM(s.from, -1); to = addD(s.from, -1); }
  else if (s.unit === 'quarter') { from = addM(s.from, -3); to = addD(s.from, -1); }
  else if (s.unit === 'year') { from = addM(s.from, -12); to = addD(s.from, -1); }
  else { from = addD(s.from, -len); to = addD(s.from, -1); }
  const label = s.unit === 'month' ? BULAN[Number(from.slice(5, 7)) - 1] : s.unit === 'year' ? `tahun ${from.slice(0, 4)}` : s.unit === 'week' ? 'minggu sebelumnya' : 'periode sebelumnya';
  return { from, to, label, unit: s.unit, anchor: addD(s.anchor || s.to, -len) };
}
/** The windows compared: the same days while the later period is still running (1–3 Des vs 1–3 Nov). */
export function windows(cur: Span, base: Span, today: string): { a: Win; b: Win; partial: boolean; days: number } {
  if (cur.from > today || cur.to < today || cur.unit === 'day') return { a: { from: cur.from, to: cur.to < today ? cur.to : today }, b: { from: base.from, to: base.to }, partial: false, days: daysFrom(cur.from, cur.to) + 1 };
  const days = daysFrom(cur.from, today) + 1, bTo = addD(base.from, days - 1);
  return { a: { from: cur.from, to: today }, b: { from: base.from, to: bTo < base.to ? bTo : base.to }, partial: true, days };
}

/** What changed most, by category (or by subcategory when one category is asked about). */
function causes(A: Hit[], B: Hit[], bySub: boolean) {
  const key = (h: Hit) => (bySub ? h.t.sub || '-' : h.t.cat || '-');
  const name = (k: string) => (bySub ? k : CATS[k]?.n || k);
  const m = new Map<string, { k: string; a: number; b: number; ea?: Hit; eb?: Hit }>();
  const add = (h: Hit, side: 'a' | 'b') => {
    const k = key(h), e = m.get(k) || { k, a: 0, b: 0 };
    e[side] += h.amt;
    const ex = side === 'a' ? 'ea' : 'eb';
    if (!e[ex] || h.amt > e[ex]!.amt) e[ex] = h;
    m.set(k, e);
  };
  A.forEach((h) => add(h, 'a')); B.forEach((h) => add(h, 'b'));
  const all = [...m.values()].map((e) => ({ ...e, name: name(e.k), d: e.a - e.b })).filter((e) => Math.abs(e.d) >= 1).sort((x, y) => Math.abs(y.d) - Math.abs(x.d));
  // 3 to 5: past the third, only what still matters (at least a tenth of the biggest change)
  return all.filter((e, i) => i < 3 || (i < 5 && Math.abs(e.d) >= Math.abs(all[0].d) * 0.1));
}
/** The running total per day (or per month for long periods), for the chart. */
function running(hs: Hit[], w: Win, len: number, byMonth: boolean): number[] {
  const out = new Array(len).fill(0);
  for (const h of hs) {
    if (!inW(h, w)) continue;
    const i = byMonth ? (Number(h.t.date.slice(0, 4)) - Number(w.from.slice(0, 4))) * 12 + Number(h.t.date.slice(5, 7)) - Number(w.from.slice(5, 7)) : daysFrom(w.from, h.t.date);
    if (i >= 0 && i < len) out[i] += h.amt;
  }
  for (let i = 1; i < len; i++) out[i] += out[i - 1];
  return out.map((v) => Math.round(v));
}

/** The answer to "bulan ini lebih boros dari bulan lalu?", "jajan minggu ini vs minggu lalu", "pengeluaran naik?". */
export function compareAnswer(r: Read, all: Hit[], kit: PeriodKit): Answer {
  const q = r.q, today = kit.today, isIn = kit.isIn;
  const hs = all.filter((h) => (isIn ? h.t.type === 'in' : h.t.type === 'out'));
  const sp = q.spans.filter((s) => s.unit !== 'wd' && s.unit !== 'all' && s.unit !== 'now');
  // which period is "now" and which one it is compared with
  let cur: Span, base: Span, named = true;
  if (sp.length >= 2) { const [x, y] = sp; [cur, base] = x.from >= y.from ? [x, y] : [y, x]; }
  else if (sp.length === 1) {
    const s = sp[0];
    // "naik dibanding bulan lalu": the period named is the one compared with
    const against = /\b(dibanding|dibandingkan|banding|vs|versus|daripada)\b/.test(r.norm) || /\bdari (bulan|minggu|tahun|kuartal)\b/.test(r.norm);
    if (s.to >= today && s.from <= today) { cur = s; base = prevOf(s); named = false; }
    else if (against) { base = s; cur = current(['month', 'week', 'year', 'quarter'].includes(s.unit) ? s.unit : 'month', today); }
    else { cur = s; base = prevOf(s); named = false; }
  } else { cur = current('month', today); base = prevOf(cur); named = false; }
  if (base.from === cur.from) base = prevOf(cur);

  const { a, b, partial, days } = windows(cur, base, today);
  const A = hs.filter((h) => inW(h, a)), B = hs.filter((h) => inW(h, b));
  const sa = sum(A), sb = sum(B), d = sa - sb, up = d > 0;
  const aName = plain(cur), bName = plain(base), bFull = full(base);
  const aWin = fmtRange(a.from, a.to, today), bWin = fmtRange(b.from, b.to, today);
  const what = q.units.length ? kit.subj : isIn ? 'pemasukan' : 'pengeluaran';
  const p = sb ? (d / sb) * 100 : 0, small = sb > 0 && Math.abs(p) < 5;
  const chg = (x: number, y: number) => { const r2 = y > 0 && x / y >= 3 ? x / y : 0, pp = y ? ((x - y) / y) * 100 : 0; return r2 ? `${one(r2)}x lipat` : `${x >= y ? '+' : '−'}${pct(pp)}%`; };
  const word = (dd: number) => (isIn ? (dd > 0 ? 'naik' : 'turun') : dd > 0 ? 'lebih boros' : 'lebih hemat');
  const verdict = small ? `hampir sama (${up ? 'naik' : 'turun'} ${rs(Math.abs(d))}, ${chg(sa, sb)})` : `${word(d)} ${rs(Math.abs(d))} (${chg(sa, sb)})`;
  const em = kit.em;

  // what helps to read it: the usual payday, last period in full, a period that only just started
  const later: string[] = [];
  if (partial) {
    if (isIn) { const pd = payday(all); if (pd && Number(today.slice(8)) < pd) later.push(`Gaji biasanya masuk tanggal ${pd}, jadi belum kelihatan.`); }
    const fullB = sum(hs.filter((h) => inW(h, { from: base.from, to: base.to })));
    if (b.to < base.to && fullB > 0) later.push(`${cap(bFull)} penuh: ${rs(fullB)}.`);
    if (['month', 'quarter', 'year'].includes(cur.unit) && days <= 3) later.push(`${cap(aName)} baru ${days} hari, jadi masih bisa berubah.`);
  }
  if (!sa && !sb) {
    return { kind: 'empty', text: `${kit.Hey(`${partial ? `${aName} (${aWin})` : aName} dan ${partial ? bWin : bName} belum ada ${what}`)}${em}.${later.length ? ' ' + later.join(' ') : ''}`, how: kit.howBase };
  }
  const n = (x: Hit[]) => (q.units.length ? ` (${x.length}x)` : '');
  let text: string;
  if (!sb) text = `${kit.Hey(`${partial ? `${aName} (${aWin})` : aName} ${what} ${rs(sa)}${n(A)}`)}${em}, sedangkan ${partial ? bWin : bName} belum ada.`;
  else if (q.units.length || isIn) text = `${kit.Hey(`${what} ${partial ? `${aName} (${aWin})` : aName} ${rs(sa)}${n(A)}, ${partial ? `${bName} di hari yang sama` : bName} ${rs(sb)}${n(B)}`)}${em} — ${verdict}.`;
  else text = `${kit.Hey(`${partial ? `${aName} (${aWin})` : aName} kamu ${verdict}`)}${em} dibanding ${partial ? bWin : bName}: ${rs(sa)} vs ${rs(sb)}.`;

  // the biggest causes: of everything by category; of one category by subcategory
  const oneCat = q.units.length === 1 && q.units[0].k === 'cat';
  const cs = q.units.length && !oneCat ? [] : causes(A, B, oneCat);
  if (cs.length && sb) {
    const fmtC = (c: (typeof cs)[0]) => {
      const ex = c.d > 0 ? c.ea : c.eb;
      const show = !!ex && ex.amt >= Math.abs(c.d) * 0.5 && !/^selisih/.test(ex.t.cat || '') && quote(ex).slice(1, -1).toLowerCase() !== c.name.toLowerCase();
      return `${c.name} ${c.d > 0 ? '+' : '−'}${rs(Math.abs(c.d))}${show ? ` (${c.d > 0 ? '' : 'sebelumnya ada '}${quote(ex!)})` : ''}`;
    };
    if (small) text += ` Yang paling berubah: ${cs.slice(0, 3).map(fmtC).join(', ')}.`;
    else {
      const same = cs.filter((c) => Math.sign(c.d) === Math.sign(d)), opp = cs.filter((c) => Math.sign(c.d) !== Math.sign(d));
      const lead = isIn ? (up ? 'Yang naik' : 'Yang turun') : up ? 'Paling banyak naik di' : 'Paling hemat di';
      text += ` ${lead}: ${same.map(fmtC).join(', ')}${opp.length ? `; ${up ? 'yang turun' : 'yang naik'}: ${opp.map(fmtC).join(', ')}` : ''}.`;
    }
  }
  // one big purchase, or fixed expenses, that make the difference: counted, but said
  const extra: string[] = [];
  if (!isIn && sb && !small) {
    const side = up ? A : B, big = side.filter((h) => !h.t.fixed).sort((x, y) => y.amt - x.amt)[0];
    if (big && big.amt >= (up ? sa : sb) * 0.25 && big.amt >= Math.abs(d) * 0.5) {
      const rest = up ? sa - big.amt - sb : sa - (sb - big.amt), flip = Math.abs(rest) >= 1 && Math.sign(rest) !== Math.sign(d);
      extra.push(up
        ? `Tanpa ${quote(big)} (${rs(big.amt)}), ${flip ? `kamu malah lebih hemat ${rs(Math.abs(rest))}` : `selisihnya tinggal ${rs(Math.abs(rest))}`}.`
        : `${partial ? bWin : cap(bName)} ada ${quote(big)} (${rs(big.amt)}); tanpa itu, ${flip ? `${aName} sebenarnya lebih boros ${rs(Math.abs(rest))}` : `selisihnya tinggal ${rs(Math.abs(rest))}`}.`);
    }
    const fa = sum(A.filter((h) => h.t.fixed)), fb = sum(B.filter((h) => h.t.fixed));
    if (fa !== fb && Math.abs(fa - fb) >= Math.abs(d) * 0.3) {
      const rest = (sa - fa) - (sb - fb);
      const names = [...new Set([...A, ...B].filter((h) => h.t.fixed).map((h) => h.t.note || h.t.sub || ''))].slice(0, 2).join(', ');
      extra.push(`Di luar pengeluaran tetap (${names}), ${Math.abs(rest) < 1 ? 'sama saja' : `kamu ${rest > 0 ? 'lebih boros' : 'lebih hemat'} ${rs(Math.abs(rest))}`}.`);
    }
  }
  // no comparison named: also against the average of the periods before, on the same days
  let avg3: number | null = null;
  if (!named && ['month', 'week', 'quarter', 'year'].includes(cur.unit)) {
    let s3 = 0, k = 0, pv = base;
    const first = firstDate(all);
    for (let i = 0; i < 3; i++) { const w = windows(cur, pv, today).b; if (w.to < first) break; s3 += sum(hs.filter((h) => inW(h, w))); k++; pv = prevOf(pv); }
    if (k >= 2) {
      avg3 = s3 / k;
      const da = sa - avg3, pa = avg3 ? (da / avg3) * 100 : 0;
      const unitN = cur.unit === 'month' ? 'bulan' : cur.unit === 'week' ? 'minggu' : cur.unit === 'quarter' ? 'kuartal' : 'tahun';
      extra.push(`Dibanding rata-rata ${k} ${unitN} sebelumnya${partial ? ' di hari yang sama' : ''} (${rs(avg3)}), ${Math.abs(pa) < 5 ? 'hampir sama' : `${word(da)} ${rs(Math.abs(da))} (${chg(sa, avg3)})`}.`);
    }
  }
  const tail = [...extra, ...later];
  if (tail.length) text += ' ' + tail.join(' ');

  const ratio = sb > 0 && sa / sb >= 3 ? sa / sb : 0;
  const tone: Answer['tone'] = !sb || small ? 'flat' : isIn ? (up ? 'good' : 'bad') : up ? 'bad' : 'good';
  const how = [...kit.howBase,
    `Dibandingkan: ${fmtRange(a.from, a.to, today)} (${rx(sa)}${q.units.length ? `, ${A.length} transaksi` : ''}) dan ${fmtRange(b.from, b.to, today)} (${rx(sb)}${q.units.length ? `, ${B.length} transaksi` : ''})${partial ? ', di hari yang sama' : ''}.`,
    !isIn && !q.units.length ? 'Sama dengan Rekap: transfer antardompet, investasi, dan pinjaman nggak dihitung sebagai pengeluaran.' : '',
    avg3 !== null ? `Rata-rata pembanding dari periode-periode sebelumnya di rentang hari yang sama: ${rx(avg3)}.` : '',
    'Selisih di bawah 5% disebut “hampir sama”.',
  ].filter(Boolean);
  const topCat = cs[0] && !q.units.length ? cs[0].name : '';
  const next: { label: string; ask: string }[] = [];
  if (cur.unit === 'month') next.push({ label: 'Minggu ini vs minggu lalu', ask: `${what} minggu ini vs minggu lalu` });
  if (cur.unit === 'week') next.push({ label: 'Bulan ini vs bulan lalu', ask: `${what} bulan ini vs bulan lalu` });
  if (topCat) next.push({ label: `${topCat} saja`, ask: `${topCat.toLowerCase()} ${aName} vs ${bName}` });
  if (!q.units.length && !isIn) next.push({ label: 'Pemasukan juga', ask: `pemasukan ${aName} vs ${bName}` });
  // spending that changed: the full explanation is one tap away
  if (!isIn && sb && !small) next.unshift({ label: 'Kenapa?', ask: `kenapa ${what} ${aName} ${up ? 'naik' : 'turun'}${named ? ` dibanding ${bName}` : ''}` });
  return {
    kind: 'ok', text, big: !sb ? rs(sa) : ratio ? `${one(ratio)}x` : `${d > 0 ? '+' : d < 0 ? '−' : ''}${pct(p)}%`,
    bigSub: `${rs(sb)} → ${rs(sa)} · ${partial ? `${aWin} vs ${bWin}` : `${bName} → ${aName}`}`, tone,
    chart2: chart2(hs, cur, base, a), ...kit.rows(A.slice().sort((x, y) => y.amt - x.amt), 5), how, next: next.slice(0, 3),
  };
}
const one = (x: number) => String(Math.round(x * 10) / 10).replace('.', ',');
const full = (s: Span) => s.label.match(/\(([^)]+)\)$/)?.[1] || s.label;
export function current(unit: Span['unit'], today: string): Span {
  if (unit === 'week') { const wd = (new Date(today + 'T00:00:00Z').getUTCDay() + 6) % 7, from = addD(today, -wd); return { from, to: addD(from, 6), label: 'minggu ini', unit, anchor: today }; }
  if (unit === 'year') return { from: today.slice(0, 4) + '-01-01', to: today.slice(0, 4) + '-12-31', label: 'tahun ini', unit, anchor: today };
  if (unit === 'quarter') { const m = Math.floor((Number(today.slice(5, 7)) - 1) / 3) * 3 + 1, from = `${today.slice(0, 4)}-${String(m).padStart(2, '0')}-01`; return { from, to: addD(addM(from, 3), -1), label: 'kuartal ini', unit, anchor: today }; }
  const from = today.slice(0, 8) + '01';
  return { from, to: addD(addM(from, 1), -1), label: 'bulan ini', unit: 'month', anchor: today };
}
const firstDate = (hs: Hit[]) => hs.reduce((m, h) => (h.t.date < m ? h.t.date : m), '9999');
/** The usual payday (day of the month salary comes in). */
function payday(hs: Hit[]): number | null {
  const days = hs.filter((h) => h.t.type === 'in' && (h.t.cat === 'gaji' || /gaji/i.test(h.t.note || ''))).map((h) => Number(h.t.date.slice(8)));
  if (!days.length) return null;
  const m = new Map<number, number>(); for (const x of days) m.set(x, (m.get(x) || 0) + 1);
  return [...m.entries()].sort((x, y) => y[1] - x[1])[0][0];
}
/** Running totals of the two periods; the earlier one in full, so the rest of last month shows where it went. */
function chart2(hs: Hit[], cur: Span, base: Span, a: Win): Chart2 | undefined {
  const long = daysFrom(base.from, base.to) > 62;
  const lenB = long ? 12 * (Number(base.to.slice(0, 4)) - Number(base.from.slice(0, 4))) + Number(base.to.slice(5, 7)) - Number(base.from.slice(5, 7)) + 1 : daysFrom(base.from, base.to) + 1;
  const lenA = long ? 12 * (Number(a.to.slice(0, 4)) - Number(a.from.slice(0, 4))) + Number(a.to.slice(5, 7)) - Number(a.from.slice(5, 7)) + 1 : daysFrom(a.from, a.to) + 1;
  if (Math.max(lenA, lenB) < 3) return undefined;
  const vb = running(hs, { from: base.from, to: base.to }, lenB, long), va = running(hs, a, lenA, long);
  const at = Math.min(lenA, lenB) - 1;
  return { a: { label: cur.label.replace(/ \(.*\)$/, ''), v: va }, b: { label: base.label.replace(/ \(.*\)$/, ''), v: vb }, at, unit: long ? 'bulan' : 'hari', from: [a.from, base.from] };
}
