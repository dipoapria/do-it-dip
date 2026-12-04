// Dwit's rankings (stage 3a): what took the most this month (by category, with the biggest subcategory or item of the
// top ones), the biggest single transactions, and what is bought most often (by subcategory). Fixed expenses and
// balance adjustments are left out of "most spent" (as elsewhere in the app) but named. Pure: no storage or UI.
import { CATS } from '../model.ts';
import { rs } from './text.ts';
import { addD, daysFrom, fmtDay, type Span } from './when.ts';
import { matchAll, type Lex } from './lexicon.ts';
import { periodOf, within, type Hit } from './run.ts';
import { productOf } from './price.ts';
import type { Answer, Row } from './say.ts';
import type { Query, Read } from './parse.ts';

export interface RankKit {
  Hey: (s: string) => string; em: string; today: string; howBase: string[]; subj: string; isIn: boolean;
  rows: (hs: Hit[], n?: number) => { rows: Row[]; more: number };
}
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0);
const quote = (h: Hit) => `“${h.items.length ? h.items[0].name : h.t.rcptName || h.t.note}”`;
const sum = (hs: Hit[]) => hs.reduce((s, h) => s + h.amt, 0);

/** The period: the one named, else this month — or the last 30 days while the month is under a week old. */
export function rankPeriod(q: Query, today: string): { span: Span; note?: string } {
  const p = periodOf(q);
  if (p.span) {
    const started = p.span.from <= today && p.span.to >= today ? daysFrom(p.span.from, today) + 1 : 99;
    return { span: p.span, note: p.span.unit === 'month' && started < 7 ? `Bulan ini baru ${started} hari; tanya “30 hari terakhir” buat gambaran yang lebih lengkap.` : undefined };
  }
  const from = today.slice(0, 8) + '01', days = daysFrom(from, today) + 1;
  if (days < 7) return { span: { from: addD(today, -29), to: today, label: '30 hari terakhir', unit: 'range', anchor: today }, note: `Bulan ini baru ${days} hari, jadi aku pakai 30 hari terakhir.` };
  return { span: { from, to: today, label: 'bulan ini', unit: 'month', anchor: today } };
}
/** Every transaction the question is about, one by one: the parts of a receipt split by category stay apart. */
export function perTx(q: Query, lex: Lex, isIn: boolean): Hit[] {
  const out: Hit[] = [];
  for (const d of lex.docs) {
    const t = d.t;
    if (q.book !== 'all' && (t.book || 'pribadi') !== q.book) continue;
    if (isIn ? t.type !== 'in' : t.type !== 'out' || !t.cat) continue;
    if (q.wallets.length && !q.wallets.includes(t.wallet)) continue;
    let items: Hit['items'] = [];
    if (q.units.length) { const m = matchAll(d, q.units); if (!m.ok) continue; items = m.items.map((i) => t.items![i]); }
    out.push({ t, amt: items.length ? items.reduce((s, it) => s + it.amount, 0) : t.amount, items });
  }
  return out;
}

/** The answer to "paling boros buat apa", "transaksi paling besar", "paling sering beli apa". */
export function rankAnswer(r: Read, lex: Lex, all: Hit[], kit: RankKit): Answer {
  const q = r.q, today = kit.today, isIn = kit.isIn, mode = q.rank || 'cat', asc = !!q.rankAsc;
  const n = q.rankN || 5;
  const { span, note } = rankPeriod(q, today);
  const lbl = span.label.replace(/ \(.*\)$/, '');
  const per = within(perTx(q, lex, isIn), { span }).filter((h) => !h.t.adj && h.t.cat !== 'selisih');
  const flowW = isIn ? 'pemasukan' : 'pengeluaran';
  if (!per.length) return { kind: 'empty', text: `${kit.Hey(`${lbl} belum ada ${q.units.length ? kit.subj : flowW}`)}.${note ? ' ' + note : ''}`, how: kit.howBase };
  const em = kit.em;

  /* ---- the biggest single transactions (a receipt is one purchase) */
  if (mode === 'tx') {
    const whole = within(all, { span }).filter((h) => (isIn ? h.t.type === 'in' : h.t.type === 'out') && !h.t.adj).sort((a, b) => (asc ? a.amt - b.amt : b.amt - a.amt));
    const top = whole.slice(0, n);
    const line = (h: Hit) => `${quote(h)} ${rs(h.amt)} (${fmtDay(h.t.date, today)})`;
    return {
      kind: 'ok', text: `${kit.Hey(`transaksi paling ${asc ? 'kecil' : 'besar'} ${lbl}`)}${em}: ${top.map(line).join(', ')}.${note ? ' ' + note : ''}`,
      big: rs(top[0].amt), bigSub: `${quote(top[0])} · ${fmtDay(top[0].t.date, today)}`, tone: 'flat',
      bars: { unit: '', title: `Transaksi paling ${asc ? 'kecil' : 'besar'} · ${lbl}`, items: top.map((h) => ({ label: (h.items.length ? h.items[0].name : h.t.rcptName || h.t.note).slice(0, 22), v: Math.round(h.amt), sub: fmtDay(h.t.date, today) })) },
      ...kit.rows(top, n), how: [...kit.howBase, `${whole.length} transaksi ${lbl}; struk yang dipecah per kategori dihitung satu.`],
      next: [{ label: 'Paling boros buat apa?', ask: `${lbl} paling boros buat apa` }, { label: 'Paling sering', ask: `${lbl} paling sering beli apa` }],
    };
  }

  // what is ranked: categories; subcategories inside one category; items inside anything else
  const dim: 'cat' | 'sub' | 'item' = !q.units.length ? 'cat' : q.units.length === 1 && q.units[0].k === 'cat' ? 'sub' : 'item';
  const keyOf = (h: Hit) => (dim === 'cat' ? h.t.cat || '-' : dim === 'sub' ? h.t.sub || '-' : productOf(h.items.length ? h.items[0].name : h.t.note || h.t.rcptName || '').name || '-');
  const nameOf = (k: string) => (dim === 'cat' ? CATS[k]?.n || k : k);
  const fixed = mode === 'cat' && !isIn ? per.filter((h) => h.t.fixed) : [];
  const use = per.filter((h) => !fixed.includes(h));
  const groups = new Map<string, Hit[]>();
  for (const h of use) { const k = keyOf(h), l = groups.get(k) || []; l.push(h); groups.set(k, l); }
  const tot = sum(use);

  /* ---- most often (by subcategory, or items inside a subject) */
  if (mode === 'freq') {
    const fdim = q.units.length ? dim : 'sub';
    const fk = (h: Hit) => (fdim === 'cat' ? h.t.cat || '-' : fdim === 'sub' ? h.t.sub || '-' : keyOf(h));
    const fg = new Map<string, Hit[]>();
    for (const h of use.concat(fixed)) { const k = fk(h), l = fg.get(k) || []; l.push(h); fg.set(k, l); }
    const ranked = [...fg.entries()].sort((a, b) => (asc ? a[1].length - b[1].length : b[1].length - a[1].length) || sum(b[1]) - sum(a[1])).slice(0, n);
    const nm = (k: string) => (fdim === 'cat' ? CATS[k]?.n || k : k);
    const [k0, h0] = ranked[0];
    return {
      kind: 'ok', text: `${kit.Hey(`${lbl} paling ${asc ? 'jarang' : 'sering'}: ${nm(k0)} ${h0.length}x`)} (total ${rs(sum(h0))})${em}.${ranked.length > 1 ? ` Lalu ${ranked.slice(1).map(([k, hs]) => `${nm(k)} ${hs.length}x`).join(', ')}.` : ''}${note ? ' ' + note : ''}`,
      big: `${h0.length}x`, bigSub: `${nm(k0)} · ${rs(sum(h0))}`, tone: 'flat',
      bars: { unit: 'kali', title: `Paling ${asc ? 'jarang' : 'sering'} · ${lbl}`, items: ranked.map(([k, hs], i) => ({ label: nm(k), v: hs.length, sub: rs(sum(hs)), hot: i === 0 })) },
      ...kit.rows(h0.slice().sort((a, b) => (a.t.date < b.t.date ? 1 : -1)), 5),
      how: [...kit.howBase, `Dihitung per ${fdim === 'sub' ? 'subkategori' : fdim === 'cat' ? 'kategori' : 'barang'}: berapa kali muncul ${lbl}.`],
      next: [{ label: 'Paling boros buat apa?', ask: `${lbl} paling boros buat apa` }, { label: `Kapan saja ${nm(k0)}?`, ask: `kapan saja ${nm(k0).toLowerCase()} ${lbl}` }],
    };
  }

  /* ---- the most spent (by category, with what is inside the top ones) */
  const ranked = [...groups.entries()].map(([k, hs]) => ({ k, hs, v: sum(hs) })).sort((a, b) => (asc ? a.v - b.v : b.v - a.v));
  const top = ranked.slice(0, n);
  const t0 = top[0];
  let text = `${kit.Hey(`${lbl} paling ${asc ? 'sedikit' : 'banyak'} ${isIn ? 'dari' : 'buat'} ${nameOf(t0.k)}`)}: ${rs(t0.v)} (${pct(t0.v, tot)}%)${em}.`;
  if (top.length > 1) text += ` Lalu ${top.slice(1).map((x) => `${nameOf(x.k)} ${rs(x.v)} (${pct(x.v, tot)}%)`).join(', ')}.`;
  // inside the top one or two: the biggest subcategory or item, and the purchase that made most of it
  if (!asc && dim !== 'item') {
    const inside = top.slice(0, 2).map((x) => {
      const big = x.hs.slice().sort((a, b) => b.amt - a.amt)[0];
      if (big.amt >= x.v * 0.5 && x.hs.length > 1) return `di ${nameOf(x.k)} paling besar ${quote(big)} ${rs(big.amt)}`;
      if (dim === 'cat') {
        const subs = new Map<string, number>(); for (const h of x.hs) subs.set(h.t.sub || '-', (subs.get(h.t.sub || '-') || 0) + h.amt);
        const [s0, v0] = [...subs.entries()].sort((a, b) => b[1] - a[1])[0];
        if (subs.size > 1) return `di ${nameOf(x.k)} paling banyak ${s0} ${rs(v0)}`;
      }
      return '';
    }).filter(Boolean);
    if (inside.length) text += ` ${cap(inside.join('; '))}.`;
  }
  if (fixed.length) {
    const names = [...new Set(fixed.map((h) => h.t.note || h.t.sub || ''))].slice(0, 2).join(', ');
    text += ` Pengeluaran tetap (${names}, ${rs(sum(fixed))}) nggak ikut peringkat.`;
  }
  if (note) text += ' ' + note;
  return {
    kind: 'ok', text, big: nameOf(t0.k), bigSub: `${rs(t0.v)} · ${pct(t0.v, tot)}% ${lbl}`, tone: 'flat',
    bars: { unit: '', title: `Paling ${asc ? 'sedikit' : 'banyak'} ${isIn ? 'dari' : 'buat'} · ${lbl}`, items: top.map((x, i) => ({ label: nameOf(x.k), v: Math.round(x.v), sub: `${pct(x.v, tot)}%`, hot: i === 0 && !asc })) },
    ...kit.rows(use.slice().sort((a, b) => b.amt - a.amt), 5),
    how: [...kit.howBase, `${lbl}: ${use.length} transaksi, total ${rs(tot)} (tanpa pengeluaran tetap dan selisih saldo).`, dim === 'cat' ? 'Struk yang dipecah per kategori dihitung di kategorinya masing-masing.' : '', ranked.length > n ? `Ditampilkan ${n} teratas dari ${ranked.length}; tanya “top 10” atau “semua” untuk lebih banyak.` : ''].filter(Boolean),
    next: [{ label: 'Paling sering', ask: `${lbl} paling sering beli apa` }, { label: 'Transaksi terbesar', ask: `transaksi paling besar ${lbl}` }, ...(dim === 'cat' ? [{ label: `${nameOf(t0.k)} buat apa saja?`, ask: `${nameOf(t0.k).toLowerCase()} ${lbl} paling banyak buat apa` }] : [])],
  };
}
