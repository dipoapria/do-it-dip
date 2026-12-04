// Dwit's money questions (stage 5b-2): where the money went (since payday, as a cash-flow waterfall), why the balance
// is low (against the same date last month), why income went down (last full month against the one before, per
// source), why net worth went down (against the end of last month: the saved monthly record when there is one,
// otherwise an estimate — wallets and debts exact, investments at what they cost), and why investments are down (per
// asset). Money moved to investments is moved, not lost. Information only: never advice to buy or sell. Pure.
import type { Tx, Wallet } from '../model.ts';
import { CATS } from '../model.ts';
import { position, type Asset } from '../invest.ts';
import { debtLeft, type Debt, type Goal } from '../plan.ts';
import { rs, rx } from './text.ts';
import { addD, addM, BULAN, daysFrom, fmtDay, fmtRange, type Span } from './when.ts';
import { balanceAt } from './wallets.ts';
import { holdingOf } from './assets.ts';
import { explain, groupText } from './why.ts';
import { perTx } from './rank.ts';
import { prevOf, windows } from './period.ts';
import type { Lex } from './lexicon.ts';
import type { Answer, Row } from './say.ts';
import type { Read } from './parse.ts';
import type { Hit } from './run.ts';

/** Net worth at one moment, as saved each month (overwritten each time the app opens, so the last one ≈ month end). */
export interface WorthSnap { d: string; cash: number; rdn: number; inv: number; recv: number; owed: number; a: Record<string, number> }
export interface MoneyKit {
  Hey: (s: string) => string; today: string; howBase: string[];
  wallets: Wallet[]; assets: Asset[]; debts: Debt[]; goals: Goal[];
  /** Saved monthly net worth records, by month ("2026-11"). */
  snaps: Record<string, WorthSnap>;
  rows: (hs: Hit[], n?: number) => { rows: Row[]; more: number };
}
type Fall = NonNullable<Answer['fall']>;
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const pct = (p: number) => { const a = Math.abs(p), v = a >= 10 ? Math.round(a) : Math.round(a * 10) / 10; return String(v).replace('.', ','); };
const isSalary = (t: Tx) => t.type === 'in' && (t.cat === 'gaji' || /\bgaji/i.test(t.note || ''));
const bookOf = (b?: string) => b || 'pribadi';
const monthEnd = (iso: string) => addD(addM(iso.slice(0, 8) + '01', 1), -1);

/** Net worth now (stored prices) or on a past day (investments at what they cost then), for one book's wallets. */
export function worthAt(txs: Tx[], wallets: Wallet[], assets: Asset[], debts: Debt[], day: string | null, book = 'pribadi'): WorthSnap & { est: boolean } {
  const upto = day ? txs.filter((t) => t.date <= day) : txs;
  const ws = wallets.filter((w) => book === 'all' || !w.book || w.book === 'pribadi' || w.book === book);
  const cash = ws.filter((w) => w.group !== 'Sekuritas').reduce((s, w) => s + balanceAt(upto, w), 0);
  const rdn = ws.filter((w) => w.group === 'Sekuritas').reduce((s, w) => s + balanceAt(upto, w), 0);
  const a: Record<string, number> = {};
  for (const x of assets) { const p = position(x, upto); if (p.units > 0) a[x.id] = Math.round(day ? p.cost : p.value); }
  const inv = Object.values(a).reduce((s, v) => s + v, 0);
  let recv = 0, owed = 0;
  for (const d of debts) { if (day && d.date > day) continue; const left = debtLeft(d, upto); if (d.kind === 'piutang') recv += left; else owed += left; }
  return { d: day || '', cash: Math.round(cash), rdn: Math.round(rdn), inv, recv: Math.round(recv), owed: Math.round(owed), a, est: !!day };
}
const net = (w: WorthSnap) => w.cash + w.rdn + w.inv + w.recv - w.owed;

/* ---------------- money in and out of the everyday wallets ---------------- */
interface Flow { start: number; end: number; ins: Map<string, number>; outs: Map<string, number>; moved: number; outTx: Tx[]; inSum: number; outSum: number; example: Map<string, Tx> }
function flowsOf(txs: Tx[], wallets: Wallet[], debts: Debt[], book: string, from: string, to: string): Flow {
  const ws = wallets.filter((w) => book === 'all' || !w.book || w.book === 'pribadi' || w.book === book);
  const day = ws.filter((w) => w.group !== 'Sekuritas'), D = new Set(day.map((w) => w.id));
  const start = day.reduce((s, w) => s + balanceAt(txs, w, addD(from, -1)), 0);
  const ins = new Map<string, number>(), outs = new Map<string, number>(), example = new Map<string, Tx>();
  const add = (m: Map<string, number>, k: string, v: number, t?: Tx) => { m.set(k, (m.get(k) || 0) + v); if (t && (!example.has(k) || t.amount > example.get(k)!.amount)) example.set(k, t); };
  const debtOf = (w: string) => debts.find((d) => 'debt:' + d.id === w);
  const nameOf = (id: string) => wallets.find((w) => w.id === id);
  let moved = 0;
  const outTx: Tx[] = [];
  for (const t of txs) {
    if (t.date < from || t.date > to) continue;
    if (t.type === 'in' && D.has(t.wallet)) add(ins, isSalary(t) ? 'Gaji' : t.debt ? 'Utang/piutang' : t.inv ? 'Hasil investasi' : CATS[t.cat || '']?.n || 'Pemasukan lain', t.amount);
    else if (t.type === 'out' && D.has(t.wallet)) { add(outs, t.debt ? 'Bayar utang' : CATS[t.cat || '']?.n || 'Lainnya', t.amount, t); outTx.push(t); }
    else if (t.type === 'tf') {
      const fromD = D.has(t.wallet), toD = !!t.to && D.has(t.to);
      if (fromD && !toD) {
        const dest = t.to || '', dw = nameOf(dest), dd = debtOf(dest);
        const k = dest.startsWith('inv:') || dw?.group === 'Sekuritas' ? 'Dipindah ke investasi' : dd ? (dd.kind === 'utang' ? 'Bayar utang' : 'Dipinjamkan') : `Dipindah ke ${dw?.name || 'dompet lain'}`;
        if (k === 'Dipindah ke investasi') moved += t.amount;
        add(outs, k, t.amount, t); outTx.push(t);
      } else if (!fromD && toD) {
        const src = t.wallet, sw = nameOf(src), sd = debtOf(src);
        add(ins, src.startsWith('inv:') || sw?.group === 'Sekuritas' ? 'Dari investasi' : sd ? (sd.kind === 'utang' ? 'Pinjaman masuk' : 'Piutang kembali') : `Dari ${sw?.name || 'dompet lain'}`, t.amount);
      }
    }
  }
  const inSum = [...ins.values()].reduce((s, v) => s + v, 0), outSum = [...outs.values()].reduce((s, v) => s + v, 0);
  return { start, end: start + inSum - outSum, ins, outs, moved, outTx, inSum, outSum, example };
}
/** The flows as a waterfall: balance at the start → money in → the biggest destinations (+ the rest) → balance now. */
function flowFall(f: Flow, fromLabel: string): Fall {
  const ins = [...f.ins.entries()].sort((a, b) => b[1] - a[1]), outs = [...f.outs.entries()].sort((a, b) => b[1] - a[1]);
  const steps = [...ins.slice(0, 2).map(([k, v]) => ({ label: k, v: Math.round(v) }))];
  const insRest = ins.slice(2).reduce((s, [, v]) => s + v, 0);
  if (insRest >= 1) steps.push({ label: 'Masuk lainnya', v: Math.round(insRest) });
  for (const [k, v] of outs.slice(0, 5)) steps.push({ label: k.replace(/^Dipindah ke /, 'Ke '), v: -Math.round(v) });
  const outRest = outs.slice(5).reduce((s, [, v]) => s + v, 0);
  if (outRest >= 1) steps.push({ label: 'Keluar lainnya', v: -Math.round(outRest) });
  return { from: { label: fromLabel, v: Math.round(f.start) }, steps, to: { label: 'Sekarang', v: Math.round(f.end) }, good: 'up' };
}
/** "Tempat tinggal 1,5jt (sewa kos), Makan & Minum 900rb, dipindah ke investasi 2jt (pindah, bukan hilang)". */
function outsText(f: Flow, n = 4): string {
  const outs = [...f.outs.entries()].sort((a, b) => b[1] - a[1]);
  const part = (k: string, v: number) => {
    const ex = f.example.get(k), lab = /^(Dipindah|Bayar|Dipinjamkan)/.test(k) ? k.charAt(0).toLowerCase() + k.slice(1) : k;
    const note = ex && ex.amount >= v * 0.4 && !/^(Dipindah|Bayar)/.test(k) && ex.note ? ` (${ex.note.toLowerCase()})` : '';
    return `${lab} ${rs(v)}${note}${k === 'Dipindah ke investasi' ? ' (pindah, bukan hilang)' : ''}`;
  };
  const shown = outs.slice(0, n).map(([k, v]) => part(k, v)), rest = outs.slice(n).reduce((s, [, v]) => s + v, 0);
  return shown.join(', ') + (rest >= 1 ? `, lainnya ${rs(rest)}` : '');
}
/** Money set aside for savings goals in a window (it stays in the wallets). */
function setAside(goals: Goal[], from: string, to: string): { v: number; names: string[] } {
  let v = 0; const names = new Set<string>();
  for (const g of goals) for (const e of g.log) if (e.date >= from && e.date <= to) { v += e.amount; if (e.amount > 0) names.add(g.name); }
  return { v, names: [...names] };
}

/** The answer to "uangku habis ke mana?", "kenapa saldoku tinggal segini?", "kenapa pemasukan turun?", "kenapa
 *  kekayaanku turun?", "kenapa investasiku rugi?" (the Query's `why` says which). */
export function moneyAnswer(r: Read, lex: Lex, kit: MoneyKit): Answer {
  const q = r.q, today = kit.today, all = lex.docs.map((d) => d.t), how = [...kit.howBase];
  const bt = all.filter((t) => q.book === 'all' || bookOf(t.book) === q.book);

  /* ---- where the money went: since payday (or the period said) */
  if (q.why === 'where' || q.why === 'balance') {
    let from: string, to = today, fromLabel: string, lead: string;
    const sp = q.spans.filter((s) => s.unit !== 'wd' && s.unit !== 'all' && s.unit !== 'now')[0];
    const sal = bt.filter((t) => isSalary(t) && t.date <= today).map((t) => t.date).sort().pop();
    if (q.why === 'balance') { const then = addM(today, -1); from = addD(then, 1); fromLabel = fmtDay(then, today); lead = ''; }
    else if (sp) { from = sp.from; to = sp.to < today ? sp.to : today; fromLabel = `Saldo ${fmtDay(addD(from, -1), today)}`; lead = `${sp.label.replace(/ \(.*\)$/, '')} (${fmtRange(from, to, today)})`; }
    else if (sal && daysFrom(sal, today) <= 40) { from = sal; fromLabel = `Sebelum gajian`; lead = `sejak gajian ${fmtDay(sal, today)} (${daysFrom(sal, today) + 1} hari)`; }
    else { from = today.slice(0, 8) + '01'; fromLabel = `Saldo awal bulan`; lead = `bulan ini (${fmtRange(from, today, today)})`; }
    const f = flowsOf(all, kit.wallets, kit.debts, q.book, from, to);
    if (!f.inSum && !f.outSum) return { kind: 'empty', text: `${kit.Hey(q.why === 'balance' ? `dalam sebulan terakhir belum ada uang masuk atau keluar di dompet harian` : `${lead} belum ada uang masuk atau keluar`)}.`, how };
    const goal = setAside(kit.goals, from, to);
    const goalTxt = goal.v > 0 ? ` Dari situ, ${rs(goal.v)} sudah disisihkan untuk ${goal.names.length === 1 ? `target ${goal.names[0]}` : 'target tabungan'} (masih di dompet).` : '';
    const moved = f.moved > 0 ? f.moved : 0;
    let text: string, tone: Answer['tone'];
    if (q.why === 'balance') {
      const d = f.end - f.start, then = addM(today, -1);
      text = `${kit.Hey(`saldo dompet harianmu sekarang ${rs(f.end)}, tanggal ${fmtDay(then, today)} ${rs(f.start)}`)} — ${Math.abs(d) < 1 ? 'sama saja' : `${d < 0 ? 'turun' : 'naik'} ${rs(Math.abs(d))}`}. Dalam sebulan itu uang masuk ${rs(f.inSum)} ${d < 0 ? 'tapi' : 'dan'} keluar ${rs(f.outSum)}: ${outsText(f)}.`;
      // salary that has not come in yet this time, but did last time
      const sals = bt.filter(isSalary).map((t) => t.date).sort();
      const lastSal = sals.filter((x) => x <= today).pop(), inWin = sals.some((x) => x >= from && x <= today);
      if (!inWin && lastSal) text += ` Gaji belum masuk lagi sejak ${fmtDay(lastSal, today)}.`;
      if (moved && d < 0 && moved >= Math.abs(d) * 0.3) text += ` Tanpa uang yang dipindah ke investasi (${rs(moved)}), saldomu ${moved > -d ? `malah naik ${rs(moved + d)}` : `cuma turun ${rs(-d - moved)}`}.`;
      tone = d < 0 ? 'bad' : 'good';
    } else {
      const share = f.inSum > 0 ? Math.round((f.outSum / f.inSum) * 100) : null;
      text = `${kit.Hey(`${lead}, uang masuk ${rs(f.inSum)} dan keluar ${rs(f.outSum)}`)}${share !== null ? ` (${share}% dari yang masuk)` : ''}: ${outsText(f)}. Saldo dompet harian dari ${rs(f.start)} jadi ${rs(f.end)}.`;
      tone = 'flat';
    }
    text += goalTxt;
    const top = f.outTx.slice().sort((a, b) => b.amount - a.amount).map((t) => ({ t, amt: t.amount, items: [] as Hit['items'] }));
    return {
      kind: 'ok', text, big: q.why === 'balance' ? `${f.end - f.start >= 0 ? '+' : '−'}${rs(Math.abs(f.end - f.start))}` : `−${rs(f.outSum)}`, bigSub: q.why === 'balance' ? `${rs(f.start)} → ${rs(f.end)} · ${fmtDay(addM(today, -1), today)} → sekarang` : `keluar dari ${rs(f.inSum)} yang masuk · ${fmtRange(from, to, today)}`, tone,
      fall: flowFall(f, fromLabel), ...kit.rows(top, 5),
      how: [...how, `Dompet harian (sama dengan Beranda), ${fmtRange(from, to, today)}: saldo awal ${rx(f.start)} + masuk ${rx(f.inSum)} − keluar ${rx(f.outSum)} = ${rx(f.end)}.`, 'Transfer antardompet harian nggak dihitung; uang yang dipindah ke investasi atau sekuritas dihitung keluar dari dompet, tapi bukan hilang. Uang yang disisihkan untuk target tetap di dompet.'],
      next: q.why === 'balance' ? [{ label: 'Uang ke mana sejak gajian?', ask: 'uangku habis ke mana aja' }, { label: 'Cukup sampai gajian?', ask: 'cukup nggak sampai gajian' }] : [{ label: 'Kenapa boros?', ask: 'kenapa bulan ini boros' }, { label: 'Cukup sampai gajian?', ask: 'cukup nggak sampai gajian' }],
    };
  }

  /* ---- income: last full month against the one before (or the periods said), per source */
  if (q.why === 'income') {
    const hs = perTx(q, lex, true).filter((h) => !h.t.debt);
    const sp = q.spans.filter((s) => s.unit !== 'wd' && s.unit !== 'all' && s.unit !== 'now');
    let a: { from: string; to: string }, b: { from: string; to: string }, aName: string, bName: string, partial = false;
    if (sp.length) {
      let cur: Span, base: Span;
      if (sp.length >= 2) { const [x, y] = sp; [cur, base] = x.from >= y.from ? [x, y] : [y, x]; } else { cur = sp[0]; base = prevOf(cur); }
      const w = windows(cur, base, today); a = w.a; b = w.b; partial = w.partial;
      aName = w.partial ? `${cur.label.replace(/ \(.*\)$/, '')} (${fmtRange(a.from, a.to, today)})` : cur.label.match(/\(([^)]+)\)$/)?.[1] || cur.label;
      bName = w.partial ? fmtRange(b.from, b.to, today) : base.label.replace(/ \(.*\)$/, '');
    } else {
      const m1 = addM(today.slice(0, 8) + '01', -1), m2 = addM(today.slice(0, 8) + '01', -2);
      a = { from: m1, to: monthEnd(m1) }; b = { from: m2, to: monthEnd(m2) };
      aName = BULAN[Number(m1.slice(5, 7)) - 1]; bName = BULAN[Number(m2.slice(5, 7)) - 1];
    }
    const what = q.units.length ? q.units[0].label.toLowerCase() : 'pemasukan';
    const ex = explain(hs, a, [b], 'cat', false, { a: aName, b: bName, one: cap(what) }, today, true);
    // a period that is still running: when salary usually comes in
    let payNote = '';
    if (partial) { const ds = bt.filter(isSalary).map((t) => Number(t.date.slice(8))), cnt = new Map<number, number>(); for (const x of ds) cnt.set(x, (cnt.get(x) || 0) + 1); const pd = [...cnt.entries()].sort((x, y) => y[1] - x[1])[0]?.[0]; if (pd && Number(today.slice(8)) < pd) payNote = ` Gaji biasanya masuk tanggal ${pd}, jadi belum kelihatan.`; }
    if (!ex.A && !ex.B) return { kind: 'empty', text: `${kit.Hey(`${aName} dan ${bName} belum ada ${what}`)}.${payNote}`, how };
    const small = ex.B > 0 && Math.abs(ex.d) / ex.B < 0.05, down = q.whyDir !== 'up';
    let text = `${kit.Hey(`${what} ${aName} ${rs(ex.A)}, ${bName} ${rs(ex.B)}`)} — ${Math.abs(ex.d) < 1 ? 'sama persis' : small ? `hampir sama (${ex.d >= 0 ? 'naik' : 'turun'} ${rs(Math.abs(ex.d))})` : `${ex.d < 0 ? 'turun' : 'naik'} ${rs(Math.abs(ex.d))}${ex.B ? ` (${ex.d >= 0 ? '+' : '−'}${pct((ex.d / ex.B) * 100)}%)` : ''}`}.`;
    if (down && ex.d > 0 && !small) text = `${kit.Hey(`${what} ${aName} sebenarnya nggak turun`)}: ${rs(ex.A)}, ${bName} ${rs(ex.B)} — naik ${rs(ex.d)}.`;
    if (!small) {
      const dir = Math.sign(ex.d), same = ex.groups.filter((g) => Math.sign(g.d) === dir && Math.abs(g.d) >= 1), opp = ex.groups.filter((g) => Math.sign(g.d) === -dir && Math.abs(g.d) >= 1);
      if (same.length) text += ` ${dir < 0 ? 'Yang turun' : 'Yang naik'}: ${same.slice(0, 3).map((g, i) => (i < 2 ? groupText(g, false) : `**${g.name} ${g.d > 0 ? '+' : '−'}${rs(Math.abs(g.d))}**`)).join('; ')}.`;
      if (opp.length) text += ` ${dir < 0 ? 'Yang naik' : 'Yang turun'}: ${opp.slice(0, 2).map((g) => `${g.name} ${g.d > 0 ? '+' : '−'}${rs(Math.abs(g.d))}`).join(', ')}.`;
    }
    text += payNote;
    return {
      kind: 'ok', text, big: `${ex.d >= 0 ? '+' : '−'}${rs(Math.abs(ex.d))}`, bigSub: `${rs(ex.B)} → ${rs(ex.A)} · ${bName} → ${aName}`, tone: small ? 'flat' : ex.d < 0 ? 'bad' : 'good',
      fall: { ...ex.fall, good: 'up' }, ...kit.rows(hs.filter((h) => h.t.date >= a.from && h.t.date <= a.to).sort((x, y) => y.amt - x.amt), 5),
      how: [...how, `Dibandingkan: ${fmtRange(a.from, a.to, today)} (${rx(ex.A)}) dan ${fmtRange(b.from, b.to, today)} (${rx(ex.B)}).`, 'Per sumber (kategori pemasukan): lebih jarang / lebih kecil per kali / ada yang baru / nggak ada lagi. Uang kembali dari piutang dan transfer antardompet bukan pemasukan.'],
      next: [{ label: 'Pemasukan bulan ini', ask: 'pemasukan bulan ini' }, { label: 'Uang ke mana?', ask: 'uangku habis ke mana aja' }],
    };
  }

  /* ---- net worth: now against the end of last month (the saved record, or an estimate) */
  if (q.why === 'worth' || q.why === 'invest') {
    const prevKey = addM(today.slice(0, 8) + '01', -1).slice(0, 7), snap = kit.snaps[prevKey];
    const E = monthEnd(addM(today.slice(0, 8) + '01', -1));
    const thenW: WorthSnap & { est?: boolean } = snap ? { ...snap, est: false } : worthAt(all, kit.wallets, kit.assets, kit.debts, E, q.book === 'all' ? 'all' : 'pribadi');
    const nowW = worthAt(all, kit.wallets, kit.assets, kit.debts, null, q.book === 'all' ? 'all' : 'pribadi');
    const from = thenW.d || E, thenLbl = snap ? `catatan ${fmtDay(snap.d, today)}` : `akhir ${BULAN[Number(E.slice(5, 7)) - 1]}`;
    const win = all.filter((t) => t.date > from && t.date <= today && bookOf(t.book) === 'pribadi');
    // money put into investments (buys − sells) and the move in value beyond it, per asset
    const buys = new Map<string, number>();
    for (const t of win) if (t.type === 'tf' && t.inv) { const into = (t.to || '').startsWith('inv:'); buys.set(t.inv, (buys.get(t.inv) || 0) + (into ? t.amount : -t.amount)); }
    const netBuys = [...buys.values()].reduce((s, v) => s + v, 0);
    const moves = kit.assets.map((x) => ({ x, v: (nowW.a[x.id] || 0) - (thenW.a[x.id] || 0) - (buys.get(x.id) || 0) })).filter((m) => Math.abs(m.v) >= 1).sort((p, z) => Math.abs(z.v) - Math.abs(p.v));
    const market = nowW.inv - thenW.inv - netBuys;
    const estNote = thenW.est && Object.keys(thenW.a).length ? ` Nilai investasi ${thenLbl} kuhitung dari modalnya karena harga waktu itu nggak tersimpan; mulai sekarang kekayaanmu kucatat tiap bulan, jadi bulan depan perbandingannya persis.` : '';
    const priceDay = kit.assets.map((x) => (x.priceAt || '').slice(0, 10)).filter(Boolean).sort().pop();

    if (q.why === 'invest') {
      const ps = kit.assets.map((x) => ({ x, p: position(x, all) })).filter((z) => z.p.units > 0);
      if (!ps.length) return { kind: 'empty', text: `${kit.Hey('kamu belum punya investasi yang tercatat')}. Bisa ditambah di Dompet → Investasi.`, how };
      const value = ps.reduce((s, z) => s + z.p.value, 0), cost = ps.reduce((s, z) => s + z.p.cost, 0), gain = value - cost;
      const byGain = ps.slice().sort((p, z) => p.p.gain - z.p.gain), losers = byGain.filter((z) => z.p.gain < -0.5), winners = byGain.filter((z) => z.p.gain > 0.5).reverse();
      const gp = (z: (typeof ps)[0]) => `${z.x.code || z.x.name} ${z.p.gain > 0 ? '+' : '−'}${rs(Math.abs(z.p.gain))}${z.p.gainPct !== null ? ` (${z.p.gain > 0 ? '+' : '−'}${pct(Math.abs(z.p.gainPct) * 100)}%)` : ''}`;
      const asked = q.whyDir === 'down' && gain > 0.5 ? `secara total investasimu nggak rugi: untung ${rs(gain)} dari modal` : q.whyDir === 'up' && gain < -0.5 ? `secara total investasimu nggak untung: rugi ${rs(-gain)} dari modal` : '';
      let text = `${kit.Hey(asked || `investasimu ${Math.abs(gain) < 1 ? 'impas' : gain < 0 ? `rugi ${rs(-gain)}` : `untung ${rs(gain)}`} dari modal`)} (nilai ${rs(value)}, modal ${rs(cost)}${priceDay ? `; harga per ${fmtDay(priceDay, today)}` : ''}).`;
      if (losers.length) text += ` Yang paling turun: ${losers.slice(0, 2).map(gp).join(', ')}.`;
      if (winners.length) text += ` Yang naik: ${winners.slice(0, 2).map(gp).join(', ')}.`;
      if (snap && moves.length) text += ` Dibanding ${thenLbl}, nilainya ${market < 0 ? 'turun' : 'naik'} ${rs(Math.abs(market))} di luar uang yang kamu tambah atau tarik.`;
      const bought = [...buys.entries()].filter(([, v]) => Math.abs(v) >= 1).map(([id, v]) => { const x = kit.assets.find((z) => z.id === id); return `${v > 0 ? 'beli' : 'jual'} ${x?.code || x?.name || id} ${rs(Math.abs(v))}`; });
      if (bought.length) text += ` Sejak ${fmtDay(from, today)} kamu ${bought.slice(0, 3).join(', ')}.`;
      text += ' Ini informasi, bukan saran beli atau jual.';
      return {
        kind: 'ok', text, big: `${gain >= 0 ? '+' : '−'}${rs(Math.abs(gain))}`, bigSub: `nilai ${rs(value)} · modal ${rs(cost)}`, tone: gain < 0 ? 'bad' : 'good',
        holdings: byGain.map((z) => holdingOf(z.x, z.p, today)),
        how: [...how, 'Untung/rugi = nilai sekarang (harga terakhir yang tersimpan) − modal barang yang masih dipegang (metode rata-rata), sama dengan di Dompet → Investasi.', snap ? `Pembanding bulanan dari catatan kekayaan ${fmtDay(snap.d, today)}.` : 'Harga di masa lalu nggak tersimpan; mulai sekarang nilainya kucatat tiap bulan.'],
        next: [{ label: 'Kenapa kekayaanku turun?', ask: 'kenapa kekayaanku turun' }, { label: 'Nilai investasiku', ask: 'nilai investasiku berapa' }],
      };
    }

    const income = win.filter((t) => t.type === 'in' && !t.debt).reduce((s, t) => s + t.amount, 0);
    const spend = win.filter((t) => t.type === 'out' && !t.debt).reduce((s, t) => s + t.amount, 0);
    const nowN = net(nowW), thenN = net(thenW), d = nowN - thenN, other = d - (income - spend + market);
    const parts: string[] = [];
    const flow = income - spend;
    if (Math.abs(flow) >= 1) parts.push(!income ? `pengeluaran ${rs(spend)} (belum ada pemasukan sejak ${fmtDay(from, today)})` : flow < 0 ? `pengeluaran ${rs(spend)} lebih besar dari pemasukan ${rs(income)} (−${rs(-flow)})` : `pemasukan ${rs(income)} lebih besar dari pengeluaran ${rs(spend)} (+${rs(flow)})`);
    if (Math.abs(market) >= 1) parts.push(`nilai investasi ${market < 0 ? 'turun' : 'naik'} ${rs(Math.abs(market))}${moves.length ? ` (${moves.slice(0, 2).map((m) => `${m.x.code || m.x.name} ${m.v > 0 ? '+' : '−'}${rs(Math.abs(m.v))}`).join(', ')})` : ''}`);
    if (Math.abs(other) >= 1000) parts.push(`lainnya ${other > 0 ? '+' : '−'}${rs(Math.abs(other))} (utang/piutang baru atau penyesuaian)`);
    const ordered = parts;
    const notAsked = q.whyDir === 'down' && d > 0.5 ? 'sebenarnya nggak turun: ' : q.whyDir === 'up' && d < -0.5 ? 'sebenarnya nggak naik: ' : '';
    let text = `${kit.Hey(`${notAsked}kekayaan bersihmu sekarang ${rs(nowN)}, ${thenLbl} ${rs(thenN)}`)} — ${Math.abs(d) < 1 ? 'sama saja' : `${d < 0 ? 'turun' : 'naik'} ${rs(Math.abs(d))}`}.${ordered.length ? ` ${d < 0 ? 'Penyebabnya' : 'Asalnya'}: ${ordered.join('; ')}.` : ''}`;
    if (netBuys >= 1) text += ` Uang ${rs(netBuys)} yang dibelikan investasi cuma pindah, bukan hilang.`;
    text += estNote;
    const steps = [{ label: 'Pemasukan', v: Math.round(income) }, { label: 'Pengeluaran', v: -Math.round(spend) }, { label: `Investasi ${market < 0 ? 'turun' : 'naik'}`, v: Math.round(market) }, { label: 'Lainnya', v: Math.round(other) }].filter((s) => Math.abs(s.v) >= 1);
    return {
      kind: 'ok', text, big: `${d >= 0 ? '+' : '−'}${rs(Math.abs(d))}`, bigSub: `${rs(thenN)} → ${rs(nowN)} · ${thenLbl} → sekarang`, tone: d < 0 ? 'bad' : 'good',
      fall: { from: { label: cap(thenLbl), v: Math.round(thenN) }, steps, to: { label: 'Sekarang', v: Math.round(nowN) }, good: 'up' },
      how: [...how, `Kekayaan bersih = dompet harian + kas sekuritas + investasi + piutang − utang (sama dengan kartu di Dompet). Sekarang: ${rx(nowW.cash)} + ${rx(nowW.rdn)} + ${rx(nowW.inv)} + ${rx(nowW.recv)} − ${rx(nowW.owed)}.`,
        `${cap(thenLbl)}: ${rx(thenW.cash)} + ${rx(thenW.rdn)} + ${rx(thenW.inv)}${thenW.est ? ' (investasi pada modalnya)' : ''} + ${rx(thenW.recv)} − ${rx(thenW.owed)}.`,
        'Bayar utang dan menerima piutang nggak mengubah kekayaan (uang berkurang, utang juga berkurang); membeli investasi juga nggak, uangnya cuma pindah.'],
      next: [{ label: 'Kenapa investasiku turun?', ask: 'kenapa investasiku turun' }, { label: 'Uang ke mana?', ask: 'uangku habis ke mana aja' }],
    };
  }
  return { kind: 'unknown', text: 'Aku belum paham pertanyaan ini.', how };
}
