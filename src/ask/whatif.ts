// Dwit's what-ifs (stage 5c-1): cut a habit (to so many times, stop it, a part, a cheaper one, cooking instead of
// buying), a price change, an income change. The habit is the 3-month average (times per week, price per time); the
// result is per month and per year, what it is worth in familiar things (instalments, the biggest fixed cost, days of
// salary, a past big purchase), and what it does to a savings goal if the difference is set aside. Cooking costs are
// guessed from kitchen groceries (weekly ÷ 7) and can be revised. Information only. Pure: no storage or UI.
import type { Tx } from '../model.ts';
import { debtLeft, goalLeft, monthlyInstalments, type Debt, type Goal } from '../plan.ts';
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

/** The answer to a what-if (the Query's `wi` says which). */
export function whatAnswer(r: Read, lex: Lex, hs: Hit[], kit: WhatKit): Answer {
  const q = r.q, wi = q.wi!, today = kit.today, all = lex.docs.map((d) => d.t).filter((t) => q.book === 'all' || (t.book || 'pribadi') === q.book);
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
  const what = !kit.what ? 'itu' : /^(ngopi|jajan|makan|minum|belanja|nonton|langganan|beli|bayar|isi|naik|pesan|order|servis|ke)\b/.test(kit.what) ? kit.what : `beli ${kit.what}`;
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
