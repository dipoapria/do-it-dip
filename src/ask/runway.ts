// Dwit's runway (stage 5a): is the money enough until payday (or the end of the month, or a date), how many days it
// lasts, how much is safe to spend per day, whether a purchase or a new instalment still fits, and when payday is.
// Money = the everyday wallets as on Beranda, without what is set aside for savings goals (named as a reserve, with
// the securities cash). Needs = scheduled bills (Jadwal rutin), debts' monthly instalments, fixed expenses guessed
// from last month, and the daily spending per category: the larger of the 3-month habit (without fixed costs and big
// one-offs) and what is left of its budget. Scheduled income on the way (other recurring income, bond coupons and
// deposit interest) is added on its day. Payday: the one the person said → the salary schedule → salary history.
// Pure: no storage or UI.
import type { Tx, Wallet } from '../model.ts';
import { CATS } from '../model.ts';
import { nextAfter, type Rule } from '../recurring.ts';
import { position, type Asset } from '../invest.ts';
import { schedule } from '../invfixed.ts';
import { allocated, debtLeft, monthlyInstalments, type Debt, type Goal } from '../plan.ts';
import { stats } from '../stats.ts';
import { norm, rs, rx, titleish } from './text.ts';
import { addD, addM, daysFrom, fmtDay, HARI, sayDay, weekday } from './when.ts';
import { catTarget, type Lex } from './lexicon.ts';
import { catOfPhrase } from './teach.ts';
import { balanceAt } from './wallets.ts';
import type { Answer } from './say.ts';
import type { Read } from './parse.ts';

export interface RunwayKit {
  Hey: (s: string) => string; today: string; howBase: string[];
  wallets: Wallet[]; rules: Rule[]; debts: Debt[]; goals: Goal[]; assets: Asset[];
  /** The book's monthly limits per category. */
  budgets: Record<string, number>;
  /** The payday the person told Dwit (1–31; 31 = the end of the month), or 0. */
  payDay: number;
}
/* ---------------- payday ---------------- */

export interface Payday {
  /** The day salary is expected (moved for a weekend when the history shows it), and the day it is due. */
  date: string; nominal: string;
  /** 1–31 (31 = the end of the month). */
  day: number;
  src: 'aku' | 'jadwal' | 'riwayat';
  amount: number; wallet: string;
  /** Where the date came from, the weekend, a salary that has not come in yet. */
  why: string;
}
const isSalary = (t: { type: string; cat?: string | null; note?: string }) => t.type === 'in' && (t.cat === 'gaji' || /\bgaji/.test(norm(t.note || '')));
const monthEnd = (iso: string) => addD(addM(iso.slice(0, 8) + '01', 1), -1);
const onDay = (iso: string, day: number) => { const e = monthEnd(iso), d = Math.min(day, Number(e.slice(8))); return iso.slice(0, 8) + String(d).padStart(2, '0'); };
const dayWord = (d: number) => (d >= 31 ? 'akhir bulan' : `tgl ${d}`);
const bookOf = (b?: string) => b || 'pribadi';
const localDate = (ms: number) => { const d = new Date(ms); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

/** The next payday, or null when nothing says it (no payday said, no salary schedule, no salary in the last 2 months). */
export function findPayday(today: string, txs: Tx[], rules: Rule[], book: string, stated: number): Payday | null {
  const sal = txs.filter((t) => isSalary(t) && (book === 'all' || bookOf(t.book) === book) && t.date <= today && t.date >= addM(today, -6)).sort((a, b) => (a.date < b.date ? -1 : 1));
  const rule = rules.find((r) => r.active && r.type === 'in' && (book === 'all' || bookOf(r.book) === book) && isSalary(r));
  const last = sal[sal.length - 1];
  const paidSince = (d: string) => sal.some((t) => t.date >= d && t.date <= today);
  const amount = rule?.amount || last?.amount || 0, wallet = rule?.wallet || last?.wallet || '';
  // a weekly salary: just the next one on the schedule
  if (!stated && rule && rule.every === 'week') {
    let d = nextAfter(rule, addD(today, -1));
    if (paidSince(addD(d, -3))) d = nextAfter(rule, d);
    return { date: d, nominal: d, day: rule.day, src: 'jadwal', amount, wallet, why: `dari jadwal rutin “${rule.note || 'Gaji'}” (tiap ${HARI[rule.day]})` };
  }
  let N = 0, src: Payday['src'] = 'riwayat', why = '';
  if (stated > 0) { N = stated; src = 'aku'; why = `katamu gajian tiap ${dayWord(N)}`; }
  else if (rule) { N = rule.day; src = 'jadwal'; why = `dari jadwal rutin “${rule.note || 'Gaji'}” (tiap ${dayWord(N)})`; }
  else {
    if (!last || last.date < addD(today, -62)) return null;
    const recent = sal.slice(-6);
    const nearEnd = recent.every((t) => daysFrom(t.date, monthEnd(t.date)) <= 3);
    if (nearEnd && new Set(recent.map((t) => t.date.slice(8))).size >= 2) N = 31;
    else {
      const count = new Map<number, number>();
      for (const t of recent) count.set(Number(t.date.slice(8)), (count.get(Number(t.date.slice(8))) || 0) + 1);
      const top = Math.max(...count.values());
      N = Number([...recent].reverse().find((t) => count.get(Number(t.date.slice(8))) === top)!.date.slice(8));
    }
    why = `dari riwayat: gaji biasanya masuk ${dayWord(N)}`;
  }
  // a weekend payday: earlier (the Friday before) or later (the Monday after) when the history shows it
  let early = 0, late = 0, keep = 0;
  for (const t of sal) {
    const nm = onDay(t.date, N), wd = weekday(nm);
    if (wd !== 0 && wd !== 6) continue;
    if (t.date === nm) keep++;
    else if (t.date < nm && daysFrom(t.date, nm) <= 3 && weekday(t.date) === 5) early++;
    else if (t.date > nm && daysFrom(nm, t.date) <= 3 && weekday(t.date) === 1) late++;
  }
  const shift = early > Math.max(late, keep) ? 'early' : late > Math.max(early, keep) ? 'late' : keep ? 'keep' : null;
  const moved = (nm: string) => { const wd = weekday(nm); if (wd !== 0 && wd !== 6) return nm; return shift === 'early' ? addD(nm, wd === 6 ? -1 : -2) : shift === 'late' ? addD(nm, wd === 6 ? 2 : 1) : nm; };
  let lateNote = '';
  for (let k = 0; k < 3; k++) {
    const nm = onDay(addM(today.slice(0, 8) + '01', k), N), d = moved(nm);
    if (d < today) {
      if (k === 0 && daysFrom(d, today) <= 10 && !paidSince(addD(d, -7))) lateNote = ` Gaji ${fmtDay(d, today)} belum tercatat, jadi kuanggap yang berikutnya.`;
      continue;
    }
    // already in: it came early, or today
    if (paidSince(addD(d, -7))) continue;
    const wd = weekday(nm);
    if (wd === 0 || wd === 6) {
      why += d !== nm
        ? `; ${fmtDay(nm, today)} jatuh hari ${HARI[wd]}, dan dulu gaji pernah masuk ${shift === 'early' ? 'Jumat sebelumnya' : 'Senin sesudahnya'}`
        : shift === 'keep' ? '' : `; ${fmtDay(nm, today)} jatuh hari ${HARI[wd]} dan belum ada contohnya di riwayat, jadi kuanggap tetap tanggal itu`;
    }
    return { date: d, nominal: nm, day: N, src, amount, wallet, why: why + lateNote };
  }
  return null;
}

/* ---------------- the plan: money, what goes out and comes in, day by day ---------------- */

interface Flow { date: string; label: string; v: number; kind: 'bill' | 'debt' | 'fixed' | 'in' | 'buy'; cat?: string | null; late?: boolean }
export interface Plan {
  days: number; eff: number; tf: number;
  cash: number; set: number; money: number; rdn: number; rdnNames: string[];
  flows: Flow[]; outs: number; ins: number;
  flex: number; perCat: { cat: string; v: number; budget: boolean }[]; daily: number; baseDays: number; big: Tx[];
  end: number; need: number; pts: number[]; runOut: string | null; safe: number; tight: boolean;
}
/** Words that pick out a debt in a schedule's note ("Kredit motor" → kredit, motor; own words first). */
const named = (text: string, name: string) => {
  const ws = norm(name).split(' ').filter((w) => w.length >= 3), own = ws.filter((w) => !/^(dana|kredit|utang|hutang|pinjam|pinjaman|cicilan|bayar)$/.test(w));
  const has = (w: string) => (' ' + text + ' ').includes(' ' + w + ' ');
  return own.length ? own.some(has) : ws.length > 0 && ws.every(has);
};

export function makePlan(kit: RunwayKit, lex: Lex, book: string, end: string, o: { salary?: Payday | null; budgets?: boolean; buy?: { v: number; label: string; cat?: string | null } } = {}): Plan {
  const today = kit.today, all = lex.docs.map((d) => d.t), bt = all.filter((t) => book === 'all' || bookOf(t.book) === book);
  const days = Math.max(0, daysFrom(today, end));
  // money: the everyday wallets as on Beranda, less what is set aside for savings goals; securities cash apart
  const ws = kit.wallets.filter((w) => book === 'all' || !w.book || w.book === 'pribadi' || w.book === book);
  const dayW = ws.filter((w) => w.group !== 'Sekuritas'), rdnW = ws.filter((w) => w.group === 'Sekuritas'), dayIds = new Set(dayW.map((w) => w.id));
  const cash = dayW.reduce((s, w) => s + balanceAt(all, w), 0);
  const set = book === 'pribadi' || book === 'all' ? allocated(kit.goals) : 0;
  const rdn = rdnW.reduce((s, w) => s + balanceAt(all, w), 0);

  // the spending habit: 3 months before today, without fixed costs, schedules, debts, adjustments and big one-offs
  const first = bt.reduce((m, t) => (t.date < m ? t.date : m), today), from = addD(today, -91), base = first > from ? first : from;
  const baseDays = Math.max(0, daysFrom(base, today));
  const isFlex = (t: Tx) => t.type === 'out' && !!t.cat && !t.fixed && !t.adj && !t.rec && !t.debt;
  const past = bt.filter((t) => isFlex(t) && t.date >= base && t.date < today);
  const d0 = baseDays ? past.reduce((s, t) => s + t.amount, 0) / baseDays : 0, cut = Math.max(300_000, d0 * 4);
  const big = past.filter((t) => t.amount >= cut), use = past.filter((t) => t.amount < cut);
  const daily = baseDays ? use.reduce((s, t) => s + t.amount, 0) / baseDays : 0;
  const spentToday = bt.filter((t) => isFlex(t) && t.date === today && t.amount < cut).reduce((s, t) => s + t.amount, 0);
  const tf = days ? (daily > 0 ? Math.max(0, 1 - spentToday / daily) : 1) : 0, eff = days ? days - 1 + tf : 0;

  const flows: Flow[] = [];
  const push = (f: Flow) => flows.push({ ...f, date: f.date < today ? today : f.date, late: f.date < today });
  // scheduled bills and income (Jadwal rutin): occurrences not handled yet; overdue ones of the last month count today
  for (const r of kit.rules) {
    if (!r.active || (book !== 'all' && bookOf(r.book) !== book)) continue;
    const out = (r.type === 'out' && dayIds.has(r.wallet)) || (r.type === 'tf' && dayIds.has(r.wallet) && !(r.to && dayIds.has(r.to)));
    const inc = (r.type === 'in' && dayIds.has(r.wallet)) || (r.type === 'tf' && !!r.to && dayIds.has(r.to) && !dayIds.has(r.wallet));
    if (!out && !inc) continue;
    if (inc && isSalary(r) && !o.salary) continue; // payday is the end of the window: its salary is not on the way
    const born = addD(localDate(r.createdAt), -1);
    let cur = [r.last || '', born, addD(today, -31)].sort().pop()!;
    for (let i = 0; i < 60; i++) {
      const d = nextAfter(r, cur); if (d >= end) break; cur = d;
      push({ date: d, label: r.note ? titleish(r.note) : CATS[r.cat || '']?.n || (inc ? 'Pemasukan rutin' : 'Tagihan rutin'), v: r.amount, kind: out ? 'bill' : 'in', cat: r.cat });
    }
  }
  // salary inside the window (a date after payday) when it has no schedule
  const sal = o.salary;
  if (sal && sal.date < end && sal.amount > 0 && !kit.rules.some((r) => r.active && r.type === 'in' && isSalary(r)) && (!sal.wallet || dayIds.has(sal.wallet))) push({ date: sal.date, label: 'Gaji (perkiraan)', v: sal.amount, kind: 'in', cat: 'gaji' });
  // debts' monthly instalments (or the whole rest on its due date), unless a schedule already pays it
  for (const d of kit.debts) {
    if (d.kind !== 'utang') continue;
    let left = debtLeft(d, all);
    if (left <= 0 || kit.rules.some((r) => r.active && r.type !== 'in' && named(norm(r.note), d.name))) continue;
    if (d.monthly > 0) {
      const pays = all.filter((t) => t.debt === d.id && !t.debtInit).map((t) => t.date).sort(), base0 = pays[pays.length - 1] || d.date;
      for (let k = 1; k < 400 && left > 0; k++) {
        const due = addM(base0, k);
        if (due >= end) break;
        if (due < addD(today, -20)) continue;
        const v = Math.min(d.monthly, left); left -= v;
        push({ date: due, label: `Cicilan ${d.name}`, v, kind: 'debt', cat: 'tagihan' });
      }
    } else if (d.due && d.due >= today && d.due < end) push({ date: d.due, label: `Pelunasan ${d.name}`, v: left, kind: 'debt', cat: 'tagihan' });
  }
  // fixed expenses without a schedule (rent marked fixed): paid in the same days last month and not yet since
  const ruleKeys = new Set(kit.rules.filter((r) => r.active).map((r) => norm(r.note)).filter(Boolean));
  const fx = new Map<string, Tx>();
  for (const t of bt) {
    if (t.type !== 'out' || !t.fixed || t.rec || t.debt || t.date < addD(today, -75) || t.date > today) continue;
    const k = norm(t.note || t.rcptName || '') || `${t.cat}|${t.sub}`, prev = fx.get(k);
    if (!prev || t.date > prev.date) fx.set(k, t);
  }
  for (const [k, t] of fx) {
    if (ruleKeys.has(k)) continue;
    for (let m = 1; m < 12; m++) {
      const due = addM(t.date, m);
      if (due >= end) break;
      if (due < addD(today, -5)) continue;
      push({ date: due, label: titleish(t.note || t.rcptName || '') || CATS[t.cat || '']?.n || 'Pengeluaran tetap', v: t.amount, kind: 'fixed', cat: t.cat });
    }
  }
  // bond coupons and deposit interest paid into an everyday wallet
  if (book === 'pribadi' || book === 'all') for (const a of kit.assets) {
    if ((a.type !== 'obligasi' && a.type !== 'deposito') || !a.payTo || !dayIds.has(a.payTo)) continue;
    const p = position(a, all);
    if (!p.units) continue;
    for (const pay of schedule(a, p.units)) if (pay.due >= today && pay.due < end && (!a.paidTo || pay.due > a.paidTo)) push({ date: pay.due, label: `${a.type === 'obligasi' ? 'Kupon' : 'Bunga'} ${a.code || a.name}`, v: pay.net, kind: 'in' });
  }
  if (o.buy) flows.push({ date: today, label: o.buy.label, v: o.buy.v, kind: 'buy', cat: o.buy.cat });
  flows.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));

  // daily spending per category: the habit, or what is left of its budget (pro-rated to the window), whichever is more
  const habit = new Map<string, number>();
  for (const t of use) habit.set(t.cat!, (habit.get(t.cat!) || 0) + t.amount);
  const budgets = o.budgets === false ? {} : kit.budgets || {};
  const mk = today.slice(0, 7), mEnd = monthEnd(today), st = stats(bt, mk);
  const dThis = Math.min(days, daysFrom(today, mEnd) + 1), dNext = days - dThis;
  const leftDays = daysFrom(today, mEnd) + 1, ratio = dThis ? Math.min(1, (dThis - 1 + tf) / Math.max(1e-9, leftDays - 1 + tf)) : 0;
  const nextDim = Number(monthEnd(addM(mk + '-01', 1)).slice(8));
  const planned = new Map<string, number>();
  for (const f of flows) if (f.kind !== 'in' && f.cat && f.date <= mEnd) planned.set(f.cat, (planned.get(f.cat) || 0) + f.v);
  const perCat: Plan['perCat'] = [];
  for (const cat of new Set([...habit.keys(), ...Object.keys(budgets).filter((c) => budgets[c] > 0)])) {
    const est = baseDays ? ((habit.get(cat) || 0) / baseDays) * eff : 0, lim = budgets[cat] || 0;
    const bud = lim > 0 ? Math.max(0, Math.max(0, lim - (st.byCat[cat] || 0)) * ratio - (planned.get(cat) || 0)) + (lim * Math.max(0, dNext)) / nextDim : 0;
    if (est > 0 || bud > 0) perCat.push({ cat, v: Math.max(est, bud), budget: bud > est });
  }
  perCat.sort((a, b) => b.v - a.v);
  const flex = perCat.reduce((s, c) => s + c.v, 0);

  // day by day: spending spread over the days left (today only what is left of a usual day), flows on their day
  const money = cash - set, per = eff > 0 ? flex / eff : 0, pts = [money];
  let b = money, runOut: string | null = null;
  for (let i = 0; i < days; i++) {
    const d = addD(today, i);
    b -= per * (i === 0 ? tf : 1);
    for (const f of flows) if (f.date === d) b += f.kind === 'in' ? f.v : -f.v;
    pts.push(b);
    if (b < 0 && !runOut) runOut = d;
  }
  const outs = flows.filter((f) => f.kind !== 'in').reduce((s, f) => s + f.v, 0), ins = flows.filter((f) => f.kind === 'in').reduce((s, f) => s + f.v, 0);
  const need = flex + outs, endBal = days ? b : money - outs + ins;
  return {
    days, eff, tf, cash, set, money, rdn, rdnNames: rdnW.map((w) => w.name), flows, outs, ins, flex, perCat, daily, baseDays, big,
    end: endBal, need, pts, runOut, safe: eff > 0 ? (money - outs + ins) / eff : 0, tight: endBal >= 0 && endBal < Math.max(0.1 * need, 2 * daily),
  };
}

/* ---------------- the answer ---------------- */

/** A rough amount for an estimate: 10rb steps under 1jt, 50rb steps above (a guess is not to the rupiah). */
const ab = (n: number) => { const a = Math.abs(n), s = a < 100_000 ? 1000 : a < 1_000_000 ? 10_000 : 50_000; return Math.sign(n) * Math.round(a / s) * s; };
const ra = (n: number) => rs(ab(n));
type Ledger = NonNullable<Answer['ledger']>;

function ledgerOf(p: Plan, today: string, endLabel: string, withFlex = true): Ledger {
  const rows: Ledger = [{ label: 'Uang sekarang', sub: p.set ? `dompet harian, di luar ${rs(p.set)} untuk target` : 'dompet harian (sama dengan Beranda)', v: p.money, kind: 'start' }];
  if (withFlex && p.flex > 0) rows.push({ label: 'Belanja harian (perkiraan)', sub: `±${ra(p.flex / Math.max(1, p.eff))}/hari × ${p.days} hari${p.perCat.some((c) => c.budget) ? ' · ikut sisa anggaran' : ''}`, v: -Math.round(p.flex), kind: 'out' });
  const shown = p.flows.slice(0, 7);
  for (const f of shown) rows.push({ label: f.label, sub: `${f.late ? 'belum tercatat · ' : ''}${fmtDay(f.date, today)}${f.kind === 'fixed' ? ' · tebakan dari bulan lalu' : f.kind === 'debt' ? ' · dari Utang' : f.kind === 'bill' ? ' · jadwal rutin' : f.kind === 'buy' ? ' · kalau jadi beli' : ''}`, v: f.kind === 'in' ? f.v : -f.v, kind: f.kind === 'in' ? 'in' : 'out' });
  const rest = p.flows.slice(7);
  if (rest.length) { const v = rest.reduce((s, f) => s + (f.kind === 'in' ? f.v : -f.v), 0); rows.push({ label: `${rest.length} lainnya`, sub: rest.map((f) => f.label).slice(0, 3).join(', '), v, kind: v >= 0 ? 'in' : 'out' }); }
  if (withFlex) rows.push({ label: `Perkiraan sisa ${endLabel}`, v: ab(p.end), kind: 'end' });
  return rows;
}
export function reserveText(p: Plan, goals: Goal[]): string {
  const parts: string[] = [];
  if (p.set > 0) { const g = goals.filter((x) => !x.done && x.log.reduce((s, e) => s + e.amount, 0) > 0).map((x) => x.name); parts.push(`${rs(p.set)} yang disisihkan untuk target${g.length === 1 ? ` ${g[0]}` : ''}`); }
  if (p.rdn >= 1000) parts.push(`kas ${p.rdnNames.join(', ')} ${rs(p.rdn)}`);
  return parts.length ? ` Masih ada ${parts.join(' dan ')} kalau darurat.` : '';
}
function howOf(p: Plan, kit: RunwayKit, endTxt: string): string[] {
  const out = [
    `Uang = saldo dompet harian ${rx(p.cash)} (sama dengan Beranda)${p.set ? ` − ${rx(p.set)} yang disisihkan untuk target tabungan` : ''} = ${rx(p.money)}.`,
    `Belanja harian = rata-rata ${p.baseDays} hari terakhir per kategori (${rx(p.daily)}/hari), tanpa pengeluaran tetap, jadwal rutin, cicilan utang, dan pembelian besar sekali-sekali${p.big.length ? ` (${p.big.length} transaksi)` : ''}; untuk kategori yang punya anggaran dipakai sisa anggarannya kalau lebih besar. Hari ini dihitung sisa harinya saja.`,
  ];
  if (p.flows.length) out.push(`Dihitung pada tanggalnya: ${p.flows.map((f) => `${f.label} ${f.kind === 'in' ? '+' : '−'}${rx(f.v)} (${fmtDay(f.date, kit.today)})`).join('; ')}.`);
  out.push(`Perkiraan sisa ${endTxt} = ${rx(p.money)} − ${rx(p.need)}${p.ins ? ` + ${rx(p.ins)}` : ''} = ${rx(p.end)}. “Pas-pasan” = sisa kurang dari 10% kebutuhan atau kurang dari belanja 2 hari.`);
  if (p.baseDays < 28) out.push(`Catatanmu baru ${p.baseDays} hari, jadi perkiraan belanja hariannya masih kasar.`);
  return out;
}
const chartOf = (p: Plan, today: string, endLabel: string, end: string) => ({
  pts: p.pts.map((v) => Math.round(v)), from: today, end, endLabel,
  marks: p.flows.filter((f) => f.v >= Math.max(50_000, p.daily)).slice(0, 6).map((f) => ({ i: daysFrom(today, f.date) + 1, label: f.label, kind: (f.kind === 'in' ? 'in' : 'out') as 'in' | 'out' })),
});

/** What is left at payday without and with an extra amount paid today (for "sisihkan 2jt sekarang", "kubayar 2jt"). */
export function spareAfter(kit: RunwayKit, lex: Lex, book: string, extra: number): { pay: Payday; before: number; after: number; tight: boolean } | null {
  const pay = findPayday(kit.today, lex.docs.map((d) => d.t), kit.rules, book, kit.payDay);
  if (!pay || pay.date <= kit.today) return null;
  const a = makePlan(kit, lex, book, pay.date), b = makePlan(kit, lex, book, pay.date, { buy: { v: extra, label: 'sekaligus' } });
  return { pay, before: a.end, after: b.end, tight: b.tight };
}

/** The answer to a runway question (the Query's `rmode` says which). */
export function runwayAnswer(r: Read, lex: Lex, kit: RunwayKit): Answer {
  const q = r.q, today = kit.today, mode = q.rmode || 'payday', all = lex.docs.map((d) => d.t);
  const pay = findPayday(today, all, kit.rules, q.book, kit.payDay);
  const howBase = [...kit.howBase];
  const askPay = (): Answer => ({
    kind: 'chat', text: `${kit.Hey('aku belum tahu kamu gajian tanggal berapa')} — di jadwal rutin dan catatan 2 bulan terakhir belum ada gaji. Biasanya tanggal berapa? Sekali aja, nanti kuingat.`,
    next: [1, 25, 28, 31].map((d) => ({ label: d === 31 ? 'Akhir bulan' : `Tanggal ${d}`, ask: d === 31 ? 'gajianku tiap akhir bulan' : `gajianku tanggal ${d}` })), payAsk: r.raw || r.norm,
  });
  const payTxt = (p: Payday) => `${p.date === today ? 'hari ini' : sayDay(p.date, today)} (${daysFrom(today, p.date)} hari lagi)`;

  /* ---- a payday said */
  if (mode === 'setpay') {
    const N = q.payDay || 0, rule = kit.rules.find((x) => x.active && x.type === 'in' && isSalary(x) && x.every === 'month');
    const other = rule && rule.day !== N ? ` Di jadwal rutin, gaji tercatat ${dayWord(rule.day)} — mulai sekarang aku pakai ${dayWord(N)} sesuai katamu.` : '';
    return { kind: 'chat', text: `Oke, gajianmu tiap ${N >= 31 ? 'akhir bulan' : `tanggal ${N}`} kuingat 👍${other}`, payDay: N, next: [{ label: 'Cukup sampai gajian?', ask: 'cukup nggak sampai gajian' }] };
  }
  /* ---- when is payday */
  if (mode === 'when') {
    if (!pay) return askPay();
    const d = daysFrom(today, pay.date);
    return {
      kind: 'ok', text: d === 0 ? `${kit.Hey('hari ini gajian')} 🎉 (belum tercatat masuk).` : `${kit.Hey(`gajian berikutnya ${sayDay(pay.date, today)}`)} — ${d} hari lagi.`,
      big: d === 0 ? 'Hari ini' : `${d} hari`, bigSub: `gajian ${fmtDay(pay.date, today)}`, tone: 'flat', assume: `Tanggalnya ${pay.why}. Bukan itu? Ketik “gajianku tanggal …”.`, how: howBase,
      next: [{ label: 'Cukup sampai gajian?', ask: 'cukup nggak sampai gajian' }, { label: 'Sehari boleh berapa?', ask: 'sehari boleh habis berapa sampai gajian' }],
    };
  }

  /* ---- a new instalment: the instalment ratio and the monthly room */
  if (mode === 'credit') {
    const bt = all.filter((t) => q.book === 'all' || bookOf(t.book) === q.book), X = q.cost || 0;
    const months = [1, 2, 3].map((i) => addM(today.slice(0, 8) + '01', -i).slice(0, 7)), ms = months.map((m) => stats(bt, m));
    const incs = ms.map((s) => s.inc).filter((v) => v > 0), outs = ms.map((s) => s.out).filter((v) => v > 0);
    const inc = incs.length ? incs.reduce((a, b) => a + b, 0) / incs.length : 0, out = outs.length ? outs.reduce((a, b) => a + b, 0) / outs.length : 0;
    const inst = monthlyInstalments(kit.debts, all), tot = inst + X, ratio = inc ? tot / inc : null, room = inc - out;
    const what = q.costWhat ? ` ${q.costWhat}` : '';
    let text: string;
    if (ratio === null) text = `${kit.Hey(`cicilan baru${what} ${rs(X)}/bulan bikin total cicilanmu ${rs(tot)}/bulan`)}, tapi 3 bulan terakhir belum ada pemasukan buat dibandingkan. Patokan aman: total cicilan maksimal 30% dari pemasukan.`;
    else {
      const verdict = ratio <= 0.3 ? 'masih di bawah batas aman 30%' : ratio <= 0.4 ? 'sudah lewat batas aman 30%, mulai berat' : 'jauh di atas batas aman 30%';
      text = `${kit.Hey(`cicilan baru${what} ${rs(X)}/bulan bikin total cicilanmu ${rs(tot)} = ${Math.round(ratio * 100)}% dari pemasukan rata-rata (${rs(inc)})`)} — ${verdict}.`;
      if (out > 0) text += ` Rata-rata 3 bulan, pemasukan ${rs(inc)} dan pengeluaran ${rs(out)}, jadi sisa ${rs(room)}/bulan; ${room - X >= 0 ? `setelah cicilan baru tinggal ${rs(room - X)}` : `cicilan baru bikin pengeluaran lebih besar ${rs(X - room)} dari pemasukan`}.`;
    }
    if (q.tenor) text += ` Totalnya ${rs(X * q.tenor)} selama ${q.tenor} bulan.`;
    return {
      kind: 'ok', text, big: ratio === null ? rs(tot) : `${Math.round(ratio * 100)}%`, bigSub: ratio === null ? 'total cicilan per bulan' : `cicilan ${rs(tot)} ÷ pemasukan ${rs(inc)}`, tone: ratio === null ? 'flat' : ratio <= 0.3 && room - X >= 0 ? 'good' : 'bad',
      how: [...howBase, `Cicilan sekarang ${rx(inst)}/bulan (utang yang masih berjalan) + cicilan baru ${rx(X)}.`, `Pemasukan dan pengeluaran = rata-rata 3 bulan penuh terakhir (${months.slice().reverse().join(', ')}); pengeluaran sudah termasuk cicilan yang dibayar.`, 'Batas aman 30% sama dengan catatan perencana di Rekap.'],
      next: [{ label: 'Cicilanku sekarang', ask: 'cicilanku aman nggak' }, { label: 'Cukup sampai gajian?', ask: 'cukup nggak sampai gajian' }],
    };
  }

  /* ---- how many days the money lasts (without the next salary) */
  if (mode === 'days') {
    const p = makePlan(kit, lex, q.book, addD(today, 186), { budgets: false });
    if (p.daily <= 0 && !p.flows.length) return { kind: 'empty', text: `${kit.Hey('catatan pengeluaranmu 3 bulan terakhir masih kosong')}, jadi belum bisa kuhitung tahan berapa hari.`, how: howBase };
    const n = p.runOut ? daysFrom(today, p.runOut) : null;
    let text = n === null ? `${kit.Hey(`uangmu (${rs(p.money)}) tahan lebih dari 6 bulan`)} kalau belanja seperti biasa, bahkan tanpa gaji 👍` : `${kit.Hey(`tanpa gaji berikutnya, uangmu (${rs(p.money)}) tahan sekitar ${n} hari`)} — sampai ±${sayDay(p.runOut!, today)}, kalau belanja seperti biasa (±${ra(p.daily)}/hari) plus tagihan dan cicilannya.`;
    if (pay && n !== null) text += daysFrom(today, pay.date) < n ? ` Gajian ${payTxt(pay)}, jadi aman.` : ` Padahal gajian baru ${payTxt(pay)} — kurang ${daysFrom(p.runOut!, pay.date)} hari.`;
    text += reserveText(p, kit.goals);
    const cut = n === null ? p.pts.length - 1 : Math.min(p.pts.length - 1, n + 8);
    return {
      kind: 'ok', text, big: n === null ? '> 6 bulan' : `±${n} hari`, bigSub: n === null ? 'tanpa gaji, belanja seperti biasa' : `sampai ${fmtDay(p.runOut!, today)}`, tone: n === null || (pay && daysFrom(today, pay.date) < n) ? 'good' : 'bad',
      proj: { ...chartOf(p, today, n === null ? '6 bulan' : 'habis', addD(today, cut)), pts: p.pts.slice(0, cut + 1).map((v) => Math.round(v)) },
      how: [...howBase, ...howOf(p, kit, 'nanti').slice(0, 3), 'Tanpa gaji dan tanpa anggaran: belanja harian memakai kebiasaan saja; jadwal rutin, cicilan, dan pengeluaran tetap berulang tiap bulan.'],
      next: [{ label: 'Cukup sampai gajian?', ask: 'cukup nggak sampai gajian' }, { label: 'Sehari boleh berapa?', ask: 'sehari boleh habis berapa sampai gajian' }],
    };
  }

  // the end of the window: payday, the end of the month, or a date (through that day)
  let end: string, endLbl: string, endTxt: string;
  if (q.until === 'eom') { end = addD(monthEnd(today), 1); endLbl = 'akhir bulan'; endTxt = `akhir bulan, ${fmtDay(monthEnd(today), today)}`; }
  else if (typeof q.until === 'number') {
    let d = onDay(today, q.until);
    if (d < today) d = onDay(addM(today.slice(0, 8) + '01', 1), q.until);
    end = addD(d, 1); endLbl = `tgl ${Number(d.slice(8))}`; endTxt = `${sayDay(d, today)}`;
  } else {
    if (!pay) return askPay();
    end = pay.date; endLbl = 'saat gajian'; endTxt = `gajian ${sayDay(pay.date, today)}`;
    if (end === today) return { kind: 'ok', text: `${kit.Hey('hari ini kan gajian')} 🎉 Gajinya belum tercatat masuk; setelah masuk, tanya lagi buat hitungan sampai gajian berikutnya.`, assume: `Tanggalnya ${pay.why}.`, how: howBase };
  }
  const salary = q.until !== undefined && pay && pay.date < end ? pay : null;
  // days left to the day named (payday itself is not covered; the end of the month or a date is)
  const days = daysFrom(today, q.until === undefined ? end : addD(end, -1)), assume = q.until === undefined ? `Gajian kuanggap ${fmtDay(pay!.date, today)}, ${pay!.why}. Bukan itu? Ketik “gajianku tanggal …”.` : salary ? (salary.amount > 0 ? `Termasuk gaji ${fmtDay(salary.date, today)} — ${salary.why}.` : `Gaji ${fmtDay(salary.date, today)} belum ikut dihitung — jumlahnya belum ada di jadwal rutin atau catatan.`) : undefined;
  const next = [
    mode !== 'perday' ? { label: 'Sehari boleh berapa?', ask: `sehari boleh habis berapa sampai ${q.until === undefined ? 'gajian' : q.until === 'eom' ? 'akhir bulan' : `tanggal ${q.until}`}` } : { label: 'Cukup nggak?', ask: 'cukup nggak sampai gajian' },
    { label: 'Tahan berapa hari?', ask: 'uangku tahan berapa hari' },
    q.until === undefined ? { label: 'Sampai akhir bulan?', ask: 'cukup nggak sampai akhir bulan' } : { label: 'Sampai gajian?', ask: 'cukup nggak sampai gajian' },
  ];

  /* ---- a purchase */
  if (mode === 'afford') {
    const X = q.cost || 0, what = q.costWhat || 'itu';
    // the category of what is bought: the whole phrase, then its words ("makan malam" → Makan & Minum)
    const guess = (s: string) => catTarget(s)?.cat || catOfPhrase(s, lex)?.cat || null;
    const cat = q.costWhat ? guess(q.costWhat) || q.costWhat.split(' ').map(guess).find(Boolean) || null : null;
    const base = makePlan(kit, lex, q.book, end, { salary });
    const p = makePlan(kit, lex, q.book, end, { salary, buy: { v: X, label: `Beli ${what}`, cat } });
    const lim = cat ? kit.budgets[cat] || 0 : 0, spent = cat ? stats(all.filter((t) => q.book === 'all' || bookOf(t.book) === q.book), today.slice(0, 7)).byCat[cat] || 0 : 0;
    const burst = lim > 0 && spent + X > lim ? ` Anggaran ${CATS[cat!]?.n || cat} bulan ini jadi lewat ${rs(spent + X - lim)}.` : '';
    let text: string, tone: Answer['tone'];
    if (base.end < 0) { text = `${kit.Hey(`belum aman`)}: tanpa beli ${what} pun, sampai ${endTxt} uangmu sudah kurang ±${ra(-base.end)}. Kalau ditambah ${rs(X)}, kurangnya jadi ±${ra(-p.end)}.`; tone = 'bad'; }
    else if (p.end < 0) { text = `${kit.Hey(`belum aman`)}: kalau beli ${what} ${rs(X)} sekarang, sampai ${endTxt} kurang ±${ra(-p.end)}${p.runOut ? ` — uang habis sekitar ${sayDay(p.runOut, today)}` : ''}.${q.until === undefined ? ` Kalau belinya setelah gajian ${fmtDay(pay!.date, today)}, uang sampai gajian tetap aman.` : ''}`; tone = 'bad'; }
    else if (p.tight) { text = `${kit.Hey(`masih bisa, tapi jadi pas-pasan`)}: setelah beli ${what} ${rs(X)}, ${q.until === undefined ? 'pas gajian' : `di ${endLbl}`} sisa ±${ra(p.end)}. Belanja harian maksimal ${ra(p.safe)} (biasanya ±${ra(p.daily)}).`; tone = 'flat'; }
    else if (burst) { text = `${kit.Hey('uangnya cukup')}: setelah beli ${what} ${rs(X)}, ${q.until === undefined ? 'pas gajian' : `di ${endLbl}`} masih sisa ±${ra(p.end)}. Tapi${burst.replace(/^ Anggaran/, ' anggaran')}`; tone = 'flat'; }
    else { text = `${kit.Hey('aman')} 👍 Setelah beli ${what} ${rs(X)}, ${q.until === undefined ? 'pas gajian' : `di ${endLbl}`} masih sisa ±${ra(p.end)} (tanpa beli ±${ra(base.end)}).`; tone = 'good'; }
    if (!/^ Tapi|Tapi anggaran/.test(text)) text += burst;
    text += p.end < 0 ? reserveText(p, kit.goals) : '';
    return {
      kind: 'ok', text, big: p.end < 0 ? `−${ra(-p.end)}` : `±${ra(p.end)}`, bigSub: p.end < 0 ? `kurangnya sampai ${endLbl === 'saat gajian' ? 'gajian' : endLbl}, kalau beli` : `sisa ${endLbl}, kalau beli`, tone,
      proj: chartOf(p, today, endLbl, end), ledger: ledgerOf(p, today, endLbl), assume,
      how: [...howBase, ...howOf(p, kit, endLbl), `Beli ${what} ${rx(X)} dihitung hari ini${cat ? `; kategorinya kutebak ${CATS[cat]?.n || cat}` : ''}.`], next: next.slice(0, 2),
    };
  }

  const p = makePlan(kit, lex, q.book, end, { salary });
  const reserve = p.end < 0 || p.tight ? reserveText(p, kit.goals) : '';
  /* ---- safe per day */
  if (mode === 'perday') {
    const fixedOnly = p.money - p.outs + p.ins;
    const text = fixedOnly <= 0
      ? `${kit.Hey(`tagihan dan cicilan sampai ${endTxt} saja sudah ${rs(p.outs)}`)}, lebih dari uangmu (${rs(p.money)}) — belum ada sisa buat belanja harian.${reserveText(p, kit.goals)}`
      : `${kit.Hey(`sampai ${endTxt} (${days} hari), aman belanja maksimal ${ra(p.safe)} sehari`)} — biasanya kamu habis ±${ra(p.daily)} sehari, jadi ${p.safe >= p.daily * 1.1 ? 'masih longgar 👍' : p.safe >= p.daily * 0.9 ? 'pas dengan kebiasaanmu' : `perlu lebih hemat ±${ra(p.daily - p.safe)} sehari`}.${p.safe < p.daily * 0.9 ? reserveText(p, kit.goals) : ''}`;
    return {
      kind: 'ok', text, big: fixedOnly <= 0 ? `−${ra(-fixedOnly)}` : ra(p.safe), bigSub: fixedOnly <= 0 ? 'setelah tagihan dan cicilan' : `per hari sampai ${endLbl === 'saat gajian' ? 'gajian' : endLbl}`, tone: fixedOnly <= 0 || p.safe < p.daily * 0.9 ? 'bad' : 'good',
      ledger: [...ledgerOf(p, today, endLbl, false), { label: `Bisa dipakai belanja (${days} hari)`, v: Math.round(fixedOnly), kind: 'end' }], assume,
      how: [...howBase, `Aman per hari = (uang ${rx(p.money)} − tagihan & cicilan ${rx(p.outs)}${p.ins ? ` + pemasukan ${rx(p.ins)}` : ''}) ÷ ${String(Math.round(p.eff * 10) / 10).replace('.', ',')} hari (hari ini dihitung sisanya saja).`, ...howOf(p, kit, endLbl).slice(0, 2)], next,
    };
  }

  /* ---- enough until payday / the end of the month / a date */
  const short = p.end < 0, wl = q.until === undefined ? 'pas gajian' : `di ${endLbl}`;
  let text: string;
  if (short) {
    text = `${kit.Hey('kayaknya kurang')} 😬 Sampai ${endTxt} (${days} hari lagi), uangmu ${rs(p.money)}${p.ins ? ` + masuk ${rs(p.ins)}` : ''} dan perkiraan kebutuhannya ±${ra(p.need)}, jadi kurang ±${ra(-p.end)}.`;
    if (p.runOut) text += ` Kalau belanja seperti biasa, uang habis sekitar ${sayDay(p.runOut, today)}.`;
    text += p.safe > 0 ? ` Supaya cukup, belanja harian maksimal ${ra(p.safe)} (biasanya ±${ra(p.daily)}).` : ` Tagihan dan cicilannya saja sudah lebih dari uangmu.`;
  } else if (p.tight) text = `${kit.Hey('pas-pasan nih')}: sampai ${endTxt} (${days} hari lagi), uangmu ${rs(p.money)}${p.ins ? ` + masuk ${rs(p.ins)}` : ''} dan kebutuhannya ±${ra(p.need)}, jadi ${wl} sisa cuma ±${ra(p.end)}. Biar aman, belanja harian maksimal ${ra(p.safe)} (biasanya ±${ra(p.daily)}).`;
  else text = `${kit.Hey('cukup kok')} 👍 Sampai ${endTxt} (${days} hari lagi), uangmu ${rs(p.money)}${p.ins ? ` + masuk ${rs(p.ins)}` : ''} dan perkiraan kebutuhannya ±${ra(p.need)}, jadi ${wl} masih sisa ±${ra(p.end)}.`;
  text += reserve;
  const late = p.flows.filter((f) => f.late);
  if (late.length) text += ` (${late.map((f) => f.label).slice(0, 2).join(', ')} belum tercatat, kuhitung hari ini.)`;
  return {
    kind: 'ok', text, big: short ? `−${ra(-p.end)}` : `±${ra(p.end)}`, bigSub: short ? `perkiraan kurangnya sampai ${endLbl === 'saat gajian' ? 'gajian' : endLbl}` : `perkiraan sisa ${endLbl} · ${fmtDay(addD(end, q.until === undefined ? 0 : -1), today)}`,
    tone: short ? 'bad' : p.tight ? 'flat' : 'good', proj: chartOf(p, today, endLbl, end), ledger: ledgerOf(p, today, endLbl), assume,
    how: [...howBase, ...howOf(p, kit, endLbl)], next,
  };
}
