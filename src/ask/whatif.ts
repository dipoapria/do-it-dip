// Dwit's what-ifs (stage 5c-1): cut a habit (to so many times, stop it, a part, a cheaper one, cooking instead of
// buying), a price change, an income change. The habit is the 3-month average (times per week, price per time); the
// result is per month and per year, what it is worth in familiar things (instalments, the biggest fixed cost, days of
// salary, a past big purchase), and what it does to a savings goal if the difference is set aside. Cooking costs are
// guessed from kitchen groceries (weekly ÷ 7) and can be revised. Information only. Pure: no storage or UI.
import type { Tx } from '../model.ts';
import { debtLeft, debtPaid, goalLeft, goalSaved, monthlyInstalments, type Debt, type Goal } from '../plan.ts';
import { spareAfter, type RunwayKit } from './runway.ts';
import { stats } from '../stats.ts';
import { norm, rs, rx } from './text.ts';
import { addD, addM, BULAN, BLN, daysFrom } from './when.ts';
import type { Hit } from './run.ts';
import type { Lex } from './lexicon.ts';
import type { Answer, Row } from './say.ts';
import type { Read } from './parse.ts';

export interface WhatKit {
  Hey: (s: string) => string; today: string; howBase: string[];
  /** What the habit is called in the answer ("ngopi", "beli kopi", "jajan"). */
  what: string;
  goals: Goal[]; debts: Debt[];
  rows: (hs: Hit[], n?: number) => { rows: Row[]; more: number };
  /** For a lump sum now: what is left at payday (stage 5a). */
  runway?: RunwayKit;
}
const W = 30.44 / 7; // weeks in a month
/** Kitchen groceries, from the note or the receipt products. */
export const GROCERY = /\b(sayur|sayuran|bumbu|pasar|dapur|bahan masak|beras|telur|minyak goreng|ikan|daging|ayam potong|tahu|tempe|bawang|cabe|cabai|sembako|belanja dapur|gula|garam|kecap|santan|tomat|kentang|wortel)\b/;
const ab = (n: number) => { const a = Math.abs(n), s = a < 100_000 ? 1000 : a < 1_000_000 ? 10_000 : 50_000; return Math.sign(n) * Math.round(a / s) * s; };
const ra = (n: number) => rs(ab(n));
const one = (x: number) => String(Math.round(x * 10) / 10).replace('.', ',');
const monthName = (iso: string) => `${BLN[Number(iso.slice(5, 7)) - 1]} ${iso.slice(0, 4)}`;
/** How often, said: "±3x seminggu", "±2x sebulan", "hampir tiap hari". */
function often(perWeek: number): string {
  if (perWeek >= 6.5) return `hampir tiap hari (±${Math.round(perWeek * W)}x sebulan)`;
  if (perWeek >= 0.95) return `±${one(perWeek)}x seminggu`;
  return `±${one(perWeek * W)}x sebulan`;
}
const freqWord = (f: { n: number; per: 'day' | 'week' | 'month' }) => (f.per === 'day' ? (f.n === 1 ? 'sehari sekali' : `${f.n}x sehari`) : f.per === 'week' ? (f.n === 1 ? 'seminggu sekali' : `${f.n}x seminggu`) : f.n === 1 ? 'sebulan sekali' : `${f.n}x sebulan`);
const perWeekOf = (f: { n: number; per: 'day' | 'week' | 'month' }) => (f.per === 'day' ? f.n * 7 : f.per === 'week' ? f.n : f.n / W);
const fracWord = (x: number) => (Math.abs(x - 0.5) < 0.01 ? 'setengah' : Math.abs(x - 1 / 3) < 0.01 ? 'sepertiga' : Math.abs(x - 0.25) < 0.01 ? 'seperempat' : `${Math.round(x * 100)}%`);

/** The habit over the 3 months before today: times, price per time, per month. */
function habitOf(hs: Hit[], all: Tx[], today: string) {
  const first = all.reduce((m, t) => (t.date < m ? t.date : m), today), from = addD(today, -91), base = first > from ? first : from;
  const days = Math.max(1, daysFrom(base, today));
  const win = hs.filter((h) => h.t.date >= base && h.t.date < today);
  const visits = new Set(win.map((h) => h.t.rcpt || h.t.id)).size, sum = win.reduce((s, h) => s + h.amt, 0);
  return { days, visits, sum, perWeek: visits / (days / 7), perMonth: (sum / days) * 30.44, avg: visits ? sum / visits : 0, win, base };
}
/** "setara apa": instalments, the biggest fixed cost, days of salary, a past big purchase — the two that read best. */
function worth(v: number, all: Tx[], debts: Debt[], today: string, skip: Set<string> = new Set()): string[] {
  const out: { t: string; score: number }[] = [];
  const nice = (r: number) => (r >= 1 ? `±${r >= 3 ? Math.round(r) : one(Math.round(r * 2) / 2)}` : '');
  const part = (r: number) => (r >= 0.4 && r <= 0.6 ? 'separuh' : r >= 0.28 && r < 0.4 ? 'sepertiga' : r >= 0.2 && r < 0.28 ? 'seperempat' : '');
  for (const d of debts) {
    if (d.kind !== 'utang' || d.monthly <= 0 || debtLeft(d, all) <= 0) continue;
    const r = v / d.monthly; if (r >= 1 && r <= 24) out.push({ t: `${nice(r)} bulan cicilan ${d.name}`, score: 3 });
  }
  const fixed = all.filter((t) => t.type === 'out' && t.fixed && !t.debt && t.date >= addM(today, -2) && !skip.has(t.id)).sort((a, b) => b.amount - a.amount)[0];
  if (fixed) { const r = v / fixed.amount; if (r >= 1 && r <= 24) out.push({ t: `${nice(r)} bulan ${fixed.note || fixed.sub || 'biaya tetap'}`, score: 2.5 }); }
  const sal = all.filter((t) => t.type === 'in' && (t.cat === 'gaji' || /\bgaji/i.test(t.note || '')) && t.date >= addM(today, -3));
  if (sal.length) { const perDay = sal.reduce((s, t) => s + t.amount, 0) / sal.length / 22, r = v / perDay; if (r >= 1 && r <= 60) out.push({ t: `gaji ${nice(r)} hari kerja`, score: 2 }); }
  const big = all.filter((t) => t.type === 'out' && !t.fixed && !t.debt && t.cat && t.amount >= 1_000_000 && t.date >= addM(today, -6)).sort((a, b) => b.amount - a.amount)[0];
  if (big) { const r = v / big.amount, p = part(r), name = (big.note || big.sub || 'pembelian besar').toLowerCase(), when = BULAN[Number(big.date.slice(5, 7)) - 1]; if (p) out.push({ t: `${p} ${name} yang kamu beli ${when}`, score: 1.5 }); else if (r >= 1 && r <= 6) out.push({ t: `${nice(r)}x ${name} yang kamu beli ${when}`, score: 1.5 }); }
  return out.sort((a, b) => b.score - a.score).slice(0, 2).map((x) => x.t);
}
/** The goal the difference would go to: named in the question, else the nearest deadline, else the nearest to done. */
function goalFor(text: string, goals: Goal[]): Goal | null {
  const open = goals.filter((g) => !g.done && goalLeft(g) > 0);
  const named = open.find((g) => norm(g.name).split(' ').filter((w) => w.length >= 4 && !/^(dana|target|tabungan)$/.test(w)).some((w) => text.includes(w)));
  if (named) return named;
  const dl = open.filter((g) => g.deadline).sort((a, b) => (a.deadline < b.deadline ? -1 : 1))[0];
  return dl || open.sort((a, b) => goalLeft(a) - goalLeft(b))[0] || null;
}
function goalText(g: Goal, monthly: number, today: string): string {
  const left = goalLeft(g), pace = g.log.filter((e) => e.date >= addM(today.slice(0, 8) + '01', -3)).reduce((s, e) => s + e.amount, 0) / 3;
  const before = pace > 0 ? Math.ceil(left / pace) : null, now = pace + monthly;
  if (now <= 0) return '';
  const after = Math.ceil(left / now);
  if (monthly > 0) {
    if (before === null) return ` Kalau selisihnya ditabung ke ${g.name} (kurang ${rs(left)}), tercapai sekitar ${monthName(addM(today, after))}${after > 1 ? `, ${after} bulan lagi` : ''}.`;
    if (after >= before) return ` Ditabung ke ${g.name}, tercapainya tetap sekitar ${monthName(addM(today, before))}.`;
    return ` Kalau selisihnya ditabung ke ${g.name}, tercapai sekitar ${monthName(addM(today, after))} — ${before - after} bulan lebih cepat (sebelumnya ${monthName(addM(today, before))}).`;
  }
  if (before === null) return '';
  return '';
}

/* ---------------- saving toward a goal, paying a debt (stage 5c-2) ---------------- */
type Prog = NonNullable<Answer['progress']>[number];
const ahead = (today: string, n: number) => monthName(addM(today, n));
/** Months to gather `left` at `m` a month (interest `r` a year, monthly), or null when it never gets there. */
function monthsTo(left: number, m: number, r = 0): number | null {
  if (left <= 0) return 0;
  if (m <= 0) return null;
  if (!r) return Math.ceil(left / m - 1e-9);
  let bal = 0;
  for (let k = 1; k <= 1200; k++) { bal = bal * (1 + r / 12) + m; if (bal >= left - 0.5) return k; }
  return null;
}
/** What `m` a month for `k` months gathers (interest `r` a year). */
const gathered = (m: number, k: number, r = 0) => { let bal = 0; for (let i = 0; i < k; i++) bal = bal * (1 + r / 12) + m; return bal; };
/** Months to pay off `left` at `m` a month (interest `r` a year on what is left), and the interest paid. */
function payoff(left: number, m: number, r = 0): { n: number; interest: number } | null {
  if (left <= 0) return { n: 0, interest: 0 };
  const i = r / 12;
  if (m <= 0 || m <= left * i) return null;
  let bal = left, paid = 0, n = 0;
  while (bal > 0.5 && n < 1200) { bal += bal * i; const p = Math.min(m, bal); bal -= p; paid += p; n++; }
  return { n, interest: Math.max(0, paid - left) };
}
/** Months from now to the end of a month said (at least 1). */
const monthsUntil = (today: string, ym: string) => Math.max(1, (Number(ym.slice(0, 4)) - Number(today.slice(0, 4))) * 12 + Number(ym.slice(5, 7)) - Number(today.slice(5, 7)));
const ymName = (ym: string) => `${BULAN[Number(ym.slice(5, 7)) - 1]} ${ym.slice(0, 4)}`;
/** Income and spending, the average of the 3 full months before. */
function room3(all: Tx[], today: string) {
  const ms = [1, 2, 3].map((i) => stats(all, addM(today.slice(0, 8) + '01', -i).slice(0, 7)));
  const inc = ms.reduce((s, x) => s + x.inc, 0) / 3, out = ms.reduce((s, x) => s + x.out, 0) / 3;
  return { inc, out, room: inc - out };
}
const pctR = (r: number) => `${String(Math.round(r * 1000) / 10).replace('.', ',')}%`;

function planWhat(r: Read, lex: Lex, kit: WhatKit, all: Tx[]): Answer {
  const q = r.q, wi = q.wi!, today = kit.today, how = [...kit.howBase], rate = wi.rate || 0;
  const rm = room3(all, today);
  const roomTxt = (extra: number) => (Math.abs(extra) < 1000 || !rm.inc ? '' : ` Itu ${extra > 0 ? `${ra(extra)} lebih banyak` : `${ra(-extra)} lebih sedikit`} dari biasanya; sisa per bulanmu (rata-rata 3 bulan) dari ${rs(rm.room)} jadi ${rs(rm.room - extra)}${rm.room - extra < 0 ? ' — minus, pengeluaranmu bakal lebih besar dari pemasukan' : ''}.`);
  const spareTxt = (extra: number, what: string) => {
    const sp = kit.runway ? spareAfter(kit.runway, lex, q.book, extra) : null;
    if (!sp) return '';
    return sp.after >= 0 ? ` Setelah ${what}, pas gajian ${sp.pay.date.slice(8, 10).replace(/^0/, '')} ${BLN[Number(sp.pay.date.slice(5, 7)) - 1]} masih sisa ±${ra(sp.after)}${sp.tight ? ' — jadi pas-pasan' : ''}.` : ` Tapi setelah ${what}, sampai gajian kurang ±${ra(-sp.after)} — belum aman.`;
  };
  const rateHow = rate ? [`Bunga ${pctR(rate)} setahun dihitung tiap bulan.`] : ['Tanpa bunga (di aplikasi bunga nggak tercatat); sebut persennya kalau mau dihitung, mis. “bunga 5% setahun”.'];

  /* ---- saving toward a goal */
  if (wi.kind === 'save') {
    const g = goalFor(r.norm, kit.goals);
    const others = kit.goals.filter((x) => !x.done && goalLeft(x) > 0 && x.id !== g?.id).slice(0, 2).map((x) => ({ label: `Untuk ${x.name}`, ask: `${(r.raw || r.norm).replace(/\s+untuk target .*$/i, '')} untuk target ${x.name.toLowerCase()}` }));
    // how much in N months (with or without a goal)
    if (wi.horizon && wi.amount) {
      const pace0 = g ? g.log.filter((e) => e.date >= addM(today.slice(0, 8) + '01', -3)).reduce((s, e) => s + e.amount, 0) / 3 : 0;
      const m = wi.add ? pace0 + wi.amount : wi.amount, total = gathered(m, wi.horizon, rate), hz = wi.horizon % 12 === 0 ? (wi.horizon === 12 ? 'setahun' : `${wi.horizon / 12} tahun`) : `${wi.horizon} bulan`;
      let text = `${kit.Hey(`nabung ${rs(m)} tiap bulan, dalam ${hz} terkumpul ${rs(total)}`)}${rate ? ` (dengan bunga ${pctR(rate)} setahun; tanpa bunga ${rs(m * wi.horizon)})` : ''}.`;
      let progress: Prog[] | undefined;
      if (g) {
        const saved = goalSaved(g), after = saved + total;
        text += ` ${g.name} jadi ${rs(Math.min(after, g.target))} dari ${rs(g.target)}${after >= g.target ? ' — sudah tercapai 🎉' : ` (${Math.round((after / g.target) * 100)}%)`}.`;
        progress = [{ id: g.id, kind: 'goal', label: 'Sekarang', sub: `${rs(saved)} dari ${rs(g.target)}`, v: saved, max: g.target, tone: 'ok', color: g.color }, { id: g.id, kind: 'goal', label: `Setelah ${hz}`, sub: `${rs(Math.min(after, g.target))} dari ${rs(g.target)}`, v: Math.min(after, g.target), max: g.target, tone: after >= g.target ? 'done' : 'ok', color: g.color }];
      }
      text += roomTxt(m - pace0);
      return { kind: 'ok', text, big: rs(total), bigSub: `terkumpul dalam ${hz}`, tone: 'good', progress, how: [...how, `${rx(m)} × ${wi.horizon} bulan${rate ? ' dengan bunga' : ''} = ${rx(total)}.`, ...rateHow], next: others };
    }
    if (!g) return { kind: 'ok', text: `${kit.Hey('kamu belum punya target tabungan yang berjalan')}. Bisa dibuat di Dompet → Target tabungan; atau tanya misalnya “nabung 1jt/bulan setahun dapat berapa?”.`, how };
    const saved = goalSaved(g), left = goalLeft(g), pace = g.log.filter((e) => e.date >= addM(today.slice(0, 8) + '01', -3)).reduce((s, e) => s + e.amount, 0) / 3;
    const before = monthsTo(left, pace, rate);
    // (6 months ahead: a year would often show both reached)
    const row = (label: string, perMonth: number, n: number | null, extra = 0): Prog => { const v = Math.min(g.target, saved + extra + gathered(perMonth, 6, rate)); return { id: g.id, kind: 'goal', label, sub: `${n === null ? 'belum ada laju' : n === 0 ? 'tercapai' : `tercapai ${ahead(today, n)}`} · 6 bulan lagi ${rs(v)}`, v, max: g.target, tone: n !== null && before !== null && n < before ? 'done' : 'ok', color: g.color }; };
    const nowTxt = before !== null ? `Dengan laju sekarang (±${ra(pace)}/bulan) tercapai sekitar ${ahead(today, before)}.` : '3 bulan terakhir belum ada yang disisihkan.';
    const lead = `${kit.Hey(`${g.name} terkumpul ${rs(saved)} dari ${rs(g.target)}`)} (kurang ${rs(left)}).`;
    const baseHow = [`Laju = rata-rata disisihkan per bulan, 3 bulan terakhir (${rx(pace)}).`, ...rateHow];
    // reached by a month said → how much a month
    if (wi.until && !wi.amount) {
      const k = monthsUntil(today, wi.until);
      let need = Math.ceil(left / k);
      if (rate) { let lo = 0, hi = left; for (let i = 0; i < 40; i++) { const mid = (lo + hi) / 2; if (gathered(mid, k, rate) >= left) hi = mid; else lo = mid; } need = Math.ceil(hi); }
      const text = `${kit.Hey(`supaya ${g.name} tercapai ${ymName(wi.until)} (${k} bulan lagi), perlu nabung ±${ra(need)}/bulan`)} — sekarang ±${ra(pace)}/bulan, jadi ${need > pace + 500 ? `tambah ±${ra(need - pace)}` : 'laju sekarang sudah cukup 👍'}. Terkumpul sekarang ${rs(saved)} dari ${rs(g.target)}.${need > pace ? roomTxt(need - pace) : ''}`;
      return { kind: 'ok', text, big: `±${ra(need)}/bulan`, bigSub: `${g.name} · tercapai ${ymName(wi.until)}`, tone: need > pace + 500 ? 'flat' : 'good', progress: [row(`Sekarang · ±${ra(pace)}/bulan`, pace, before), row(`Kalau ±${ra(need)}/bulan`, need, k)], how: [...how, `Perlu per bulan = kurangnya ${rx(left)} ÷ ${k} bulan.`, ...baseHow], next: others };
    }
    // a lump sum now
    if (wi.lump && wi.lump !== 'all') {
      const left2 = Math.max(0, left - wi.lump), after = monthsTo(left2, pace, rate);
      let text = `${kit.Hey(`kalau sekarang kamu sisihkan ${rs(wi.lump)} ke ${g.name}`)}, terkumpul ${rs(saved + wi.lump)} dari ${rs(g.target)}${left2 <= 0 ? ' — langsung tercapai 🎉' : ` (kurang ${rs(left2)})`}.`;
      if (left2 > 0) text += after !== null ? ` Dengan laju sekarang (±${ra(pace)}/bulan) tercapai sekitar ${ahead(today, after)}${before !== null && after < before ? ` — ${before - after} bulan lebih cepat` : ''}.` : ' 3 bulan terakhir belum ada yang disisihkan, jadi kapan tercapainya tergantung tabunganmu berikutnya.';
      text += spareTxt(wi.lump, 'disisihkan');
      return { kind: 'ok', text, big: `${rs(saved + wi.lump)}`, bigSub: `${g.name} · dari ${rs(g.target)}`, tone: 'good', progress: [row('Sekarang', pace, before), row(`Kalau sisihkan ${rs(wi.lump)}`, pace, left2 <= 0 ? 0 : after, wi.lump)], how: [...how, ...baseHow, 'Uang yang disisihkan tetap di dompet tapi nggak dipakai; “sisa pas gajian” memakai hitungan cukup sampai gajian.'], next: others };
    }
    // so much a month (or that much more)
    const m = wi.add ? pace + (wi.amount || 0) : wi.amount || 0, after = monthsTo(left, m, rate);
    let text = `${lead} ${nowTxt} Kalau nabung ${wi.add ? `tambah ${rs(wi.amount || 0)} (jadi ±${ra(m)}/bulan)` : `${rs(m)}/bulan`}, ${after === null ? 'belum bisa tercapai' : `tercapai sekitar ${ahead(today, after)}`}${before !== null && after !== null ? (after < before ? ` — ${before - after} bulan lebih cepat` : after > before ? ` — ${after - before} bulan lebih lambat` : ' — sama saja') : ''}.`;
    if (g.deadline && after !== null) { const k = monthsUntil(today, g.deadline.slice(0, 7)); text += after <= k ? ` Tenggatnya ${ymName(g.deadline.slice(0, 7))}: terkejar 👍` : ` Tenggatnya ${ymName(g.deadline.slice(0, 7))}: masih kurang cepat — perlu ±${ra(Math.ceil(left / k))}/bulan.`; }
    text += roomTxt(m - pace);
    return { kind: 'ok', text, big: after === null ? '—' : ahead(today, after), bigSub: `${g.name} tercapai, kalau ${wi.add ? `±${ra(m)}` : rs(m)}/bulan`, tone: before === null || (after !== null && after <= before) ? 'good' : 'flat', progress: [row(`Sekarang · ±${ra(pace)}/bulan`, pace, before), row(`Kalau ${wi.add ? `±${ra(m)}` : rs(m)}/bulan`, m, after)], how: [...how, ...baseHow, `Bulan tercapai = kurangnya ${rx(left)} ÷ per bulan, dibulatkan ke atas.`], next: others };
  }

  /* ---- paying a debt */
  const open = kit.debts.filter((d) => d.kind === 'utang' && debtLeft(d, all) > 0);
  const named = open.find((d) => { const ws = norm(d.name).split(' ').filter((w) => w.length >= 3), own = ws.filter((w) => !/^(dana|kredit|utang|hutang|pinjam|pinjaman|cicilan|bayar)$/.test(w)); return (own.length ? own : ws).some((w) => r.norm.includes(w)); });
  const d = named || open.filter((x) => x.monthly > 0).sort((a, b) => debtLeft(b, all) - debtLeft(a, all))[0] || open.sort((a, b) => debtLeft(b, all) - debtLeft(a, all))[0];
  if (!d) return { kind: 'ok', text: `${kit.Hey('kamu nggak punya utang yang tersisa')} 👍`, how };
  const others = open.filter((x) => x.id !== d.id).slice(0, 2).map((x) => ({ label: `Untuk ${x.name}`, ask: `${r.raw || r.norm} untuk ${x.name.toLowerCase()}` }));
  const left = debtLeft(d, all), paid = debtPaid(d, all);
  const pays = all.filter((t) => t.debt === d.id && !t.debtInit && t.date >= addM(today, -3));
  const cur = d.monthly || Math.round(pays.reduce((s, t) => s + t.amount, 0) / 3);
  const before = payoff(left, cur, rate);
  const inst = monthlyInstalments(kit.debts, all);
  const ratio = (x: number) => (rm.inc ? `${Math.round((x / rm.inc) * 100)}%` : '');
  // (3 months ahead: a year would show both paid off)
  const row = (label: string, perMonth: number, n: number | null, extra = 0): Prog => { const v = Math.min(d.amount, paid + extra + perMonth * 3); return { id: d.id, kind: 'debt', label, sub: `${n === null ? 'nggak lunas-lunas' : n === 0 ? 'lunas' : `lunas ${ahead(today, n)}`} · 3 bulan lagi sisa ${rs(Math.max(0, d.amount - v))}`, v, max: d.amount, tone: n !== null && before && n < before.n ? 'done' : 'ok' }; };
  const nowTxt = before ? `Dengan cicilan sekarang ${rs(cur)}/bulan lunas sekitar ${ahead(today, before.n)} (${before.n} bulan lagi).` : cur ? `Dengan ${rs(cur)}/bulan belum lunas-lunas karena bunganya.` : 'Belum ada cicilan bulanan yang tercatat.';
  const lead = `${kit.Hey(`sisa ${d.name} ${rs(left)}`)} dari ${rs(d.amount)}.`;
  const debtHow = [`Sisa = pinjaman − semua pembayaran yang tercatat (sama dengan di Dompet → Utang & piutang).`, ...rateHow];
  const dsrTxt = (extra: number) => (rm.inc && Math.abs(extra) >= 1000 ? ` Rasio cicilan dari ${ratio(inst)} jadi ${ratio(inst + extra)}${(inst + extra) / rm.inc > 0.3 ? ' — di atas batas aman 30%' : ''}.` : '');
  // paid off by a month said → how much a month
  if (wi.until && !wi.amount) {
    const k = monthsUntil(today, wi.until), i = rate / 12;
    const need = Math.ceil(i ? (left * i) / (1 - Math.pow(1 + i, -k)) : left / k);
    const same = Math.abs(need - cur) < 1000;
    const text = `${kit.Hey(`supaya ${d.name} lunas ${ymName(wi.until)} (${k} bulan lagi), cicil ±${ra(need)}/bulan`)} — ${same ? `cicilan sekarang (${rs(cur)}) sudah pas 👍` : need < cur ? `cicilan sekarang ${rs(cur)} malah lebih dari cukup${before ? ` (lunas ${ahead(today, before.n)})` : ''}` : `sekarang ${rs(cur)}/bulan${before ? ` (lunas ${ahead(today, before.n)})` : ''}`}.${same ? '' : roomTxt(need - cur).replace('dari biasanya', 'dari cicilan sekarang') + dsrTxt(need - cur)}`;
    return { kind: 'ok', text, big: `±${ra(need)}/bulan`, bigSub: `${d.name} · lunas ${ymName(wi.until)}`, tone: need > cur ? 'flat' : 'good', progress: [row(`Sekarang · ${rs(cur)}/bulan`, cur, before ? before.n : null), row(`Kalau ±${ra(need)}/bulan`, need, k)], how: [...how, `Per bulan = sisa ${rx(left)} ÷ ${k} bulan${rate ? ' (dengan bunga)' : ''}.`, ...debtHow], next: others };
  }
  // a lump sum now (part, or all of it)
  if (wi.lump) {
    const pay = wi.lump === 'all' ? left : Math.min(wi.lump, left), left2 = left - pay, after = payoff(left2, cur, rate);
    let text = left2 <= 0
      ? `${kit.Hey(`kalau ${d.name} dilunasi sekarang (${rs(left)})`)}, cicilan ${rs(cur)}/bulan selesai${before ? ` — ${before.n} bulan lebih cepat dari jadwal (${ahead(today, before.n)})` : ''}.`
      : `${kit.Hey(`kalau kamu bayar ${rs(pay)} sekarang`)}, sisa ${d.name} jadi ${rs(left2)}${after ? ` — dengan ${rs(cur)}/bulan lunas sekitar ${ahead(today, after.n)}${before ? `, ${before.n - after.n} bulan lebih cepat` : ''}` : ''}.`;
    if (rate && before && after) text += ` Bunga yang dibayar turun dari ±${ra(before.interest)} jadi ±${ra(after.interest)}.`;
    text += spareTxt(pay, 'bayar');
    return { kind: 'ok', text, big: left2 <= 0 ? 'Lunas' : rs(left2), bigSub: left2 <= 0 ? `${d.name} · ${rs(left)} sekarang` : `sisa ${d.name} setelah bayar ${rs(pay)}`, tone: 'good', progress: [row(`Sekarang · ${rs(cur)}/bulan`, cur, before ? before.n : null), row(left2 <= 0 ? 'Kalau dilunasi' : `Kalau bayar ${rs(pay)}`, cur, left2 <= 0 ? 0 : after ? after.n : null, pay)], how: [...how, ...debtHow, '“Sisa pas gajian” memakai hitungan cukup sampai gajian, dengan pembayaran ini hari ini.'], next: others };
  }
  // so much a month (or that much more)
  const m = wi.add ? cur + (wi.amount || 0) : wi.amount || 0, after = payoff(left, m, rate);
  let text = `${lead} ${nowTxt} Kalau cicil ${wi.add ? `lebih ${rs(wi.amount || 0)} (jadi ${rs(m)}/bulan)` : `${rs(m)}/bulan`}, ${after ? `lunas sekitar ${ahead(today, after.n)}` : 'belum lunas-lunas'}${before && after ? (after.n < before.n ? ` — ${before.n - after.n} bulan lebih cepat` : after.n > before.n ? ` — ${after.n - before.n} bulan lebih lambat` : ' — sama saja') : ''}.`;
  if (rate && before && after) text += ` Dengan bunga ${pctR(rate)} setahun, total bunga dari ±${ra(before.interest)} jadi ±${ra(after.interest)}.`;
  text += roomTxt(m - cur).replace('dari biasanya', 'dari cicilan sekarang') + dsrTxt(m - cur);
  return { kind: 'ok', text, big: after ? ahead(today, after.n) : '—', bigSub: `${d.name} lunas, kalau ${rs(m)}/bulan`, tone: after && (!before || after.n <= before.n) ? 'good' : 'flat', progress: [row(`Sekarang · ${rs(cur)}/bulan`, cur, before ? before.n : null), row(`Kalau ${rs(m)}/bulan`, m, after ? after.n : null)], how: [...how, ...debtHow, `Bulan lunas = sisa ${rx(left)} ÷ per bulan, dibulatkan ke atas.`], next: others };
}

/** The answer to a what-if (the Query's `wi` says which). */
export function whatAnswer(r: Read, lex: Lex, hs: Hit[], kit: WhatKit): Answer {
  const q = r.q, wi = q.wi!, today = kit.today, all = lex.docs.map((d) => d.t).filter((t) => q.book === 'all' || (t.book || 'pribadi') === q.book);
  if (wi.kind === 'save' || wi.kind === 'debt') return planWhat(r, lex, kit, all);
  const how = [...kit.howBase];
  const finish = (monthly: number, opts: { months?: number; lead: string; desc: string; cur: number; next: number; label: string; extraHow?: string[]; nextQs?: Answer['next']; rowsOf?: Hit[]; tone?: Answer['tone']; worthBase?: number; words?: [string, string] }): Answer => {
    const save = monthly >= 0, total = opts.months ? monthly * opts.months : monthly * 12;
    let text = opts.lead;
    if (Math.abs(monthly) < 1000) text += ` ${cap(opts.desc)} hampir nggak mengubah apa-apa.`;
    else text += opts.months
      ? ` ${cap(opts.desc)}, ${save ? (opts.words || ['hemat'])[0] : (opts.words || ['', 'nambah'])[1]} ±${ra(Math.abs(total))}.`
      : ` ${cap(opts.desc)}, ${save ? (opts.words || ['hemat'])[0] : (opts.words || ['', 'nambah'])[1]} ±${ra(Math.abs(monthly))} sebulan — ±${ra(Math.abs(total))} setahun.`;
    // (never compared with the very thing that changes: a higher rent is not "so many months of rent")
    const eq = Math.abs(total) >= 50_000 ? worth(Math.abs(opts.worthBase ?? total), all, kit.debts, today, new Set((opts.rowsOf || []).map((h) => h.t.id))) : [];
    if (eq.length) text += ` ${opts.months ? 'Itu' : 'Setahun itu'} setara ${eq.join(', atau ')}.`;
    const g = goalFor(r.norm, kit.goals);
    if (g && !opts.months && Math.abs(monthly) >= 1000) text += goalText(g, monthly, today);
    const others = kit.goals.filter((x) => !x.done && goalLeft(x) > 0 && x.id !== g?.id).slice(0, 1).map((x) => ({ label: `Untuk ${x.name}`, ask: `${r.raw || r.norm} untuk target ${x.name.toLowerCase()}` }));
    return {
      kind: 'ok', text, big: `${save ? '+' : '−'}${ra(Math.abs(opts.months ? total : monthly))}${opts.months ? '' : '/bulan'}`, bigSub: opts.months ? `${save ? 'hemat' : 'nambah'} selama ${opts.months >= 1 ? `${one(opts.months)} bulan` : `${Math.round(opts.months * 30.44)} hari`}` : `±${ra(Math.abs(total))} setahun`, tone: opts.tone || (save ? 'good' : 'bad'),
      // (estimates, rounded as they are said)
      bars: { unit: '', title: opts.label, items: [{ label: 'Sekarang', v: ab(opts.cur) }, { label: 'Kalau begitu', v: ab(opts.next), best: opts.next < opts.cur, hot: opts.next > opts.cur }] },
      ...(opts.rowsOf ? kit.rows(opts.rowsOf.slice().sort((a, b) => b.t.date.localeCompare(a.t.date)), 3) : {}),
      how: [...how, ...(opts.extraHow || []), 'Setahun = per bulan × 12. “Setara” dibandingkan dengan cicilan, biaya tetap terbesar, gaji per hari kerja (gaji ÷ 22), atau pembelian besar 6 bulan terakhir.', g ? `Target: ${g.name}, laju menabung 3 bulan terakhir ditambah selisihnya.` : ''].filter(Boolean),
      next: [...(opts.nextQs || []), ...others].slice(0, 3),
    };
  };

  /* ---- income: "gaji naik 10%", "gaji jadi 9jt", "nggak dapat bonus" */
  if (wi.kind === 'income') {
    const months = [1, 2, 3].map((i) => addM(today.slice(0, 8) + '01', -i).slice(0, 7)), ms = months.map((m) => stats(all, m));
    const inc = ms.reduce((s, x) => s + x.inc, 0) / 3, out = ms.reduce((s, x) => s + x.out, 0) / 3, room = inc - out;
    const inPast = all.filter((t) => t.type === 'in' && t.date >= months[2] + '-01' && t.date < today.slice(0, 8) + '01');
    const salary = inPast.filter((t) => t.cat === 'gaji' || /\bgaji/i.test(t.note || '')).reduce((s, t) => s + t.amount, 0) / 3;
    const isSal = /\b(gaji|gajiku)\b/.test(r.norm);
    let d: number, desc: string;
    if (wi.drop) { const re = wi.drop === 'honor' ? /honor/i : /bonus|thr/i; d = -inPast.filter((t) => t.cat === 'bonus' && (re.test(t.sub || '') || re.test(t.note || ''))).reduce((s, t) => s + t.amount, 0) / 3; desc = `kalau nggak dapat ${wi.drop} (rata-rata 3 bulan ±${ra(-d)} sebulan)`; }
    else if (wi.pct !== undefined) { d = (isSal ? salary : inc) * wi.pct; desc = `kalau ${isSal ? 'gaji' : 'pemasukan'} ${wi.pct >= 0 ? 'naik' : 'turun'} ${Math.round(Math.abs(wi.pct) * 100)}% (${d >= 0 ? '+' : '−'}${ra(Math.abs(d))})`; }
    else if (wi.abs !== undefined) { d = wi.abs - (isSal ? salary : inc); desc = `kalau ${isSal ? 'gaji' : 'pemasukan'} jadi ${rs(wi.abs)} (${d >= 0 ? '+' : '−'}${ra(Math.abs(d))})`; }
    else { d = wi.by || 0; desc = `kalau ${isSal ? 'gaji' : 'pemasukan'} ${d >= 0 ? 'naik' : 'turun'} ${rs(Math.abs(d))}`; }
    if (!inc) return { kind: 'empty', text: `${kit.Hey('3 bulan terakhir belum ada pemasukan tercatat')}, jadi belum bisa kuhitung.`, how };
    const inst = monthlyInstalments(kit.debts, all), r1 = inc ? inst / inc : 0, r2 = inc + d > 0 ? inst / (inc + d) : 0;
    const lead = `${kit.Hey(`pemasukanmu rata-rata ${rs(inc)} sebulan`)}${isSal && salary ? ` (gaji ${rs(salary)})` : ''}, pengeluaran ${rs(out)}, jadi sisa ${rs(room)}.`;
    const a = finish(d, { lead, desc: `${desc}: sisa per bulan jadi ${rs(room + d)}`, cur: room, next: room + d, label: 'Sisa per bulan', words: ['bertambah', 'berkurang'], extraHow: [`Rata-rata 3 bulan penuh terakhir (${months.slice().reverse().join(', ')}): pemasukan ${rx(inc)}, pengeluaran ${rx(out)}.`] });
    // the bars show what is left each month: more is better here
    a.bars!.items[1].best = room + d > room; a.bars!.items[1].hot = room + d < room;
    if (inst > 0) a.text += Math.round(r1 * 100) === Math.round(r2 * 100) ? ` Rasio cicilan tetap ${Math.round(r1 * 100)}%.` : ` Rasio cicilan dari ${Math.round(r1 * 100)}% jadi ${Math.round(r2 * 100)}%${r2 > 0.3 ? ' — di atas batas aman 30%' : ''}.`;
    return a;
  }

  // a thing bought is "beli …" ("kopi" → beli kopi); a habit verb stays ("ngopi", "jajan")
  const what = !kit.what ? 'itu' : /^(ngopi|jajan|makan|minum|belanja|nonton|langganan|beli|bayar|isi|naik|pesan|order|servis|ke)\b/.test(kit.what) ? kit.what : /^(gojek|goride|gocar|grab|grabbike|grabcar|ojol|ojek|maxim|taksi|taxi|bus|busway|kereta|krl|mrt|lrt|angkot)\b/.test(kit.what) ? `naik ${kit.what}` : `beli ${kit.what}`;
  if (!q.units.length && wi.kind !== 'cook') return { kind: 'chat', text: `Kebiasaan yang mana nih? Misalnya “kalau ngopi cuma 2x seminggu” atau “kalau berhenti jajan sebulan”.`, how };
  // cooking: the meals bought it replaces (the subject said, else meals eaten out)
  const meals = wi.kind === 'cook' && !q.units.length ? hs.filter((h) => h.t.cat === 'makan' && /^(Makan|Pesan antar)$/.test(h.t.sub || '') && !GROCERY.test(norm(h.t.note || ''))) : hs;
  const hb = habitOf(meals, all, today);
  if (!hb.visits) return { kind: 'empty', text: `${kit.Hey(`aku belum nemu kebiasaan ${wi.kind === 'cook' ? 'beli makan' : `“${what}”`} di catatan 3 bulan terakhir`)}, jadi belum bisa kuhitung.`, how };
  const habitHow = `Kebiasaan = ${hb.visits}x dalam ${hb.days} hari terakhir (${rx(hb.sum)}), rata-rata ${rx(hb.avg)} sekali; per bulan = per hari × 30,44.`;
  const lead = `${kit.Hey(`sekarang kamu ${wi.kind === 'cook' ? 'beli makan' : what} ${often(hb.perWeek)}`)}, rata-rata ${rs(hb.avg)} sekali — ±${ra(hb.perMonth)} sebulan.`;
  const rowsOf = hb.win;

  /* ---- a price change: "harga bensin naik 20%", "sewa naik jadi 1,8jt" */
  if (wi.kind === 'price') {
    const fixed = hb.win.some((h) => h.t.fixed);
    let d: number, desc: string;
    if (wi.pct !== undefined) { d = -hb.perMonth * wi.pct; desc = `kalau harganya ${wi.pct >= 0 ? 'naik' : 'turun'} ${Math.round(Math.abs(wi.pct) * 100)}%, jadi ±${ra(hb.perMonth * (1 + wi.pct))} sebulan`; }
    else if (fixed) { const last = hb.win.slice().sort((a, b) => b.t.date.localeCompare(a.t.date))[0].amt; d = last - (wi.abs || 0); desc = `kalau jadi ${rs(wi.abs || 0)}`; }
    else { d = -(hb.perWeek * W) * ((wi.abs || 0) - hb.avg); desc = `kalau sekali beli jadi ${rs(wi.abs || 0)}`; }
    const months = [1, 2, 3].map((i) => addM(today.slice(0, 8) + '01', -i).slice(0, 7)), ms = months.map((m) => stats(all, m));
    const room = (ms.reduce((s, x) => s + x.inc, 0) - ms.reduce((s, x) => s + x.out, 0)) / 3;
    // a fixed cost (rent) is said as it is: "sewa sekarang 1,5jt sebulan"
    const a = finish(d, { lead: fixed && wi.abs !== undefined ? `${kit.Hey(`${kit.what} sekarang ${rs(hb.win.slice().sort((x, y) => y.t.date.localeCompare(x.t.date))[0].amt)} sebulan`)}.` : lead, desc, cur: hb.perMonth, next: hb.perMonth - d, label: `${cap(fixed ? kit.what : what)} per bulan`, extraHow: [habitHow], rowsOf });
    if (room && Math.abs(d) >= 1000) a.text += ` Sisa per bulanmu (rata-rata 3 bulan) dari ${rs(room)} jadi ${rs(room + d)}.`;
    return a;
  }

  /* ---- cutting the habit */
  let newWeek = hb.perWeek, desc = '', months: number | undefined, extra: string[] = [], nextQs: Answer['next'] = [];
  let price = hb.avg;
  if (wi.kind === 'stop') { newWeek = 0; months = wi.months; desc = months ? `kalau nggak ${what} ${months >= 1 ? (months === 1 ? 'sebulan' : `${one(months)} bulan`) : 'seminggu'}` : `kalau berhenti ${what}`; nextQs = [{ label: 'Kalau 1x seminggu?', ask: `kalau ${what} cuma sekali seminggu` }]; }
  else if (wi.kind === 'part') { newWeek = hb.perWeek * (1 - (wi.frac || 0)); desc = `kalau ${what} dikurangi ${fracWord(wi.frac || 0)}`; nextQs = [{ label: 'Kalau berhenti?', ask: `kalau berhenti ${what}` }]; }
  else if (wi.kind === 'cut') {
    const f = perWeekOf(wi.freq!);
    newWeek = wi.minus ? Math.max(0, hb.perWeek - f) : f;
    desc = wi.minus ? `kalau dikurangi ${freqWord(wi.freq!)} (jadi ${often(newWeek)})` : `kalau ${/\b(cuma|hanya|cukup|maksimal|maks)\b/.test(r.norm) ? 'cuma ' : ''}${freqWord(wi.freq!)}`;
    nextQs = [{ label: 'Kalau berhenti?', ask: `kalau berhenti ${what}` }, { label: 'Kalau dikurangi setengah?', ask: `kalau ${what} dikurangi setengah` }];
  } else if (wi.kind === 'swap') {
    price = wi.price || hb.avg; newWeek = wi.freq ? perWeekOf(wi.freq) : hb.perWeek;
    desc = `kalau ganti yang ${rs(price)} sekali${wi.freq ? `, ${freqWord(wi.freq)}` : ''}`;
    nextQs = [{ label: 'Kalau berhenti?', ask: `kalau berhenti ${what}` }];
  } else if (wi.kind === 'cook') {
    const f = perWeekOf(wi.freq!), swapWeek = Math.min(f, hb.perWeek);
    // the cost of cooking once: said, or from kitchen groceries (weekly ÷ 7); none → ask
    const groc = lex.docs.filter((d) => d.t.type === 'out' && d.t.date >= hb.base && d.t.date < today && (GROCERY.test(d.text) || d.items.some((i) => GROCERY.test(i))) && (q.book === 'all' || (d.t.book || 'pribadi') === q.book));
    const weekly = groc.reduce((s, d) => s + d.t.amount, 0) / (hb.days / 7), guess = Math.max(1000, Math.round(weekly / 7 / 1000) * 1000);
    const cook = wi.cook ?? (groc.length ? guess : null);
    const again = (v: number) => `${(r.raw || r.norm).replace(/,?\s*(?:biaya|sekali|harga)\s+masak(?:nya)?\s+(?:rp\s*)?[\d.,]+\s*(?:rb|ribu|k)?/i, '')}, biaya masak ${Math.round(v / 1000)}rb`;
    if (cook === null) return { kind: 'chat', text: `${kit.Hey('belum ada catatan belanja dapur')} buat menebak biaya sekali masak. Kira-kira berapa?`, next: [10_000, 15_000, 20_000].map((v) => ({ label: `±${rs(v)} sekali`, ask: again(v) })), how };
    newWeek = hb.perWeek - swapWeek;
    const saving = swapWeek * W * (hb.avg - cook);
    desc = `kalau masak sendiri ${freqWord(wi.freq!)} (±${rs(cook)} sekali masak${wi.cook ? '' : `, dari belanja dapurmu ±${ra(weekly)} seminggu ÷ 7`})`;
    if (f > hb.perWeek + 0.05) extra.push(`Sekarang kamu cuma beli makan ${often(hb.perWeek)}, jadi yang terganti segitu saja.`);
    const cur = hb.perMonth, nxt = cur - saving;
    const a = finish(saving, { lead, desc, cur, next: nxt, label: 'Makan per bulan', rowsOf, extraHow: [habitHow, wi.cook ? `Biaya sekali masak ${rx(cook)} (katamu).` : `Biaya sekali masak ditebak dari belanja dapur ${groc.length} kali dalam ${hb.days} hari (${rx(Math.round(weekly))} seminggu) ÷ 7.`, 'Hemat = jumlah makan yang terganti × (harga beli − biaya masak).'],
      nextQs: [{ label: `−5rb (±${rs(Math.max(1000, cook - 5000))})`, ask: again(Math.max(1000, cook - 5000)) }, { label: `+5rb (±${rs(cook + 5000)})`, ask: again(cook + 5000) }] });
    if (extra.length) a.text += ' ' + extra.join(' ');
    a.text += ` Biaya masaknya beda? Pilih di bawah atau ketik “biaya masak 20rb”.`;
    return a;
  }
  const curM = hb.perMonth, newM = newWeek * W * price;
  const monthly = curM - newM;
  if (wi.kind === 'cut' && !wi.minus && newWeek >= hb.perWeek - 0.05) {
    const same = Math.abs(newWeek - hb.perWeek) < 0.3;
    return { kind: 'ok', text: `${lead} ${same ? `Itu sudah kira-kira segitu, jadi nggak banyak berubah.` : `Jadi ${desc} malah nambah ±${ra(newM - curM)} sebulan.`}`, big: same ? '±0' : `−${ra(newM - curM)}/bulan`, bigSub: 'dibanding kebiasaan sekarang', tone: 'flat', how: [...how, habitHow], next: [{ label: 'Kalau berhenti?', ask: `kalau berhenti ${what}` }] };
  }
  const a = finish(monthly, { lead, desc, months, cur: months ? curM * months : curM, next: months ? newM * months : newM, label: months ? `${cap(what)} selama ${months >= 1 ? `${one(months)} bulan` : 'seminggu'}` : `${cap(what)} per bulan`, extraHow: [habitHow, wi.kind === 'swap' ? `Harga baru ${rx(price)} sekali.` : ''].filter(Boolean), nextQs, rowsOf });
  return a;
}
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
