// Dwit's money-stretching advice (stage 5d-2): "gimana biar cukup sampai gajian?" — safe per day and per week, an
// allowance per category (the cut falls first on categories running above usual this month, then in proportion;
// categories the person excluded are untouched), the habits that matter most counted only until payday, and the
// reserve when it still falls short; already enough = say so and suggest saving what is left. And suggested budgets:
// the 3-month average rounded up to 50rb (as Rekap's "Isi dari rata-rata"), compared with the budgets set. Pure.
import type { Tx } from '../model.ts';
import { CATS } from '../model.ts';
import { suggestBudgets } from '../budget.ts';
import { goalLeft, type Goal } from '../plan.ts';
import { stats } from '../stats.ts';
import { norm, rs, rx } from './text.ts';
import { addD, addM, BLN, daysFrom, fmtDay, sayDay } from './when.ts';
import { findPayday, makePlan, reserveText, type RunwayKit } from './runway.ts';
import { itemKey } from './why.ts';
import type { Hit } from './run.ts';
import type { Lex } from './lexicon.ts';
import type { Answer } from './say.ts';
import type { Read } from './parse.ts';

export interface StretchKit extends RunwayKit { noTip: string[] }
type Prog = NonNullable<Answer['progress']>[number];
const ab = (n: number) => { const a = Math.abs(n), s = a < 100_000 ? 1000 : a < 1_000_000 ? 10_000 : 50_000; return Math.sign(n) * Math.round(a / s) * s; };
const ra = (n: number) => rs(ab(n));
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const catName = (c: string) => CATS[c]?.n || c;
const monthName = (iso: string) => `${BLN[Number(iso.slice(5, 7)) - 1]} ${iso.slice(0, 4)}`;
const isFlex = (t: Tx) => t.type === 'out' && !!t.cat && !t.fixed && !t.rec && !t.debt && !t.adj;

/** The answer to "gimana biar cukup sampai gajian?" (or the end of the month, or a date). */
export function stretchAnswer(r: Read, lex: Lex, kit: StretchKit): Answer {
  const q = r.q, today = kit.today, all = lex.docs.map((d) => d.t), bt = all.filter((t) => q.book === 'all' || (t.book || 'pribadi') === q.book);
  const how = [...kit.howBase];
  let end: string, endTxt: string;
  const pay = findPayday(today, all, kit.rules, q.book, kit.payDay);
  if (q.until === 'eom') { end = addD(addD(addM(today.slice(0, 8) + '01', 1), -1), 1); endTxt = 'akhir bulan'; }
  else if (typeof q.until === 'number') { let d = today.slice(0, 8) + String(q.until).padStart(2, '0'); if (d < today) d = addM(today.slice(0, 8) + '01', 1).slice(0, 8) + String(q.until).padStart(2, '0'); end = addD(d, 1); endTxt = sayDay(d, today); }
  else {
    if (!pay) return { kind: 'chat', text: `${kit.Hey('aku belum tahu kamu gajian tanggal berapa')}. Biasanya tanggal berapa? Sekali aja, nanti kuingat.`, next: [1, 25, 28, 31].map((d) => ({ label: d === 31 ? 'Akhir bulan' : `Tanggal ${d}`, ask: d === 31 ? 'gajianku tiap akhir bulan' : `gajianku tanggal ${d}` })), payAsk: r.raw || r.norm };
    end = pay.date; endTxt = `gajian ${sayDay(pay.date, today)}`;
  }
  const salary = q.until !== undefined && pay && pay.date < end ? pay : null;
  const p = makePlan(kit, lex, q.book, end, { salary });
  // days left to the day named (payday itself is not covered; the end of the month or a date is)
  const days = daysFrom(today, q.until === undefined ? end : addD(end, -1));

  /* ---- already enough: say so, and what saving the rest would do */
  if (p.end >= 0 && !p.tight) {
    let text = `${kit.Hey('sudah cukup kok')} 👍 Sampai ${endTxt} (${days} hari lagi), kalau belanja seperti biasa masih sisa ±${ra(p.end)}.`;
    const g = kit.goals.filter((x) => !x.done && goalLeft(x) > 0).sort((a, b) => (a.deadline && b.deadline ? (a.deadline < b.deadline ? -1 : 1) : a.deadline ? -1 : b.deadline ? 1 : goalLeft(a) - goalLeft(b)))[0];
    if (g) {
      const left = goalLeft(g), pace = g.log.filter((e) => e.date >= addM(today.slice(0, 8) + '01', -3)).reduce((s, e) => s + e.amount, 0) / 3, put = Math.min(left, ab(p.end));
      const before = pace > 0 ? Math.ceil(left / pace) : null, after = pace > 0 ? Math.ceil((left - put) / pace) : null;
      text += ` Kalau sisa itu ditabung ke ${g.name}, terkumpul ${rs(left - put <= 0 ? g.target : g.target - left + put)} dari ${rs(g.target)}${left - put <= 0 ? ' — langsung tercapai 🎉' : before !== null && after !== null && after < before ? ` — tercapai ${before - after} bulan lebih cepat (${monthName(addM(today, after))})` : ''}.`;
    }
    return { kind: 'ok', text, big: `±${ra(p.end)}`, bigSub: `sisa ${q.until === undefined ? 'pas gajian' : endTxt}, kalau seperti biasa`, tone: 'good', how: [...how, 'Hitungannya sama dengan “cukup sampai gajian”.'], next: [{ label: 'Rinciannya', ask: q.until === undefined ? 'cukup nggak sampai gajian' : `cukup nggak sampai ${q.until === 'eom' ? 'akhir bulan' : `tanggal ${q.until}`}` }, { label: 'Saran hemat', ask: 'gimana biar hemat' }] };
  }

  /* ---- short or tight: how much a day, an allowance per category */
  const room = Math.max(0, p.money - p.outs + p.ins), perDay = p.eff > 0 ? room / p.eff : 0;
  const alloc = new Map(p.perCat.map((c) => [c.cat, c.v]));
  let cut = Math.max(0, p.flex - room);
  // categories running above usual this month: month-to-date per day against the 3-month habit per day
  const mStart = today.slice(0, 8) + '01', elapsed = Math.max(1, daysFrom(mStart, today) + 1), from = addD(today, -91);
  const above = new Set<string>();
  for (const c of p.perCat) {
    if (kit.noTip.includes(c.cat)) continue;
    const mtd = bt.filter((t) => isFlex(t) && t.cat === c.cat && t.date >= mStart && t.date <= today).reduce((s, t) => s + t.amount, 0);
    const habit = bt.filter((t) => isFlex(t) && t.cat === c.cat && t.date >= from && t.date < mStart).reduce((s, t) => s + t.amount, 0) / Math.max(1, daysFrom(from, mStart));
    if (habit > 0 && mtd / elapsed >= habit * 1.2 && mtd - habit * elapsed >= 50_000) above.add(c.cat);
  }
  const take = (cats: string[], limitShare: number) => {
    const pool = cats.reduce((s, c) => s + (alloc.get(c) || 0) * limitShare, 0);
    if (pool <= 0 || cut <= 0) return;
    const part = Math.min(cut, pool);
    for (const c of cats) alloc.set(c, (alloc.get(c) || 0) - ((alloc.get(c) || 0) * limitShare * part) / pool);
    cut -= part;
  };
  take([...above], 0.5);
  take(p.perCat.map((c) => c.cat).filter((c) => !kit.noTip.includes(c)), 1);
  const stillShort = cut > 1000;
  const cuts = p.perCat.map((c) => ({ cat: c.cat, was: c.v, now: Math.max(0, alloc.get(c.cat) || 0) })).sort((a, b) => b.was - a.was);
  const most = cuts.filter((c) => c.was - c.now >= 1000).sort((a, b) => (b.was - b.now) - (a.was - a.now))[0];

  // the habits that matter most, counted until payday
  const win = bt.filter((t) => isFlex(t) && t.date >= from && t.date < today && !kit.noTip.includes(t.cat || ''));
  const by = new Map<string, Tx[]>();
  for (const t of win) { const k = itemKey({ t, amt: t.amount, items: [] } as Hit); const l = by.get(k) || []; l.push(t); by.set(k, l); }
  const span = Math.max(1, daysFrom(win.reduce((m, t) => (t.date < m ? t.date : m), today), today));
  const habits = [...by.entries()].map(([k, l]) => {
    const n = l.length, avg = l.reduce((s, t) => s + t.amount, 0) / n, perWeek = n / (span / 7);
    const notes = new Map<string, number>(); for (const t of l) { const x = norm(t.note || ''); notes.set(x, (notes.get(x) || 0) + 1); }
    const note = [...notes.entries()].sort((a, b) => b[1] - a[1])[0][0] || k;
    const target = Math.max(1, Math.floor((perWeek * 2) / 3)), save = (perWeek - target) * avg * (days / 7);
    return { k, note, n, avg, perWeek, target, save };
  }).filter((h) => h.n >= 6 && h.avg <= 150_000 && h.perWeek >= 1.5 && h.save >= 10_000).sort((a, b) => b.save - a.save).slice(0, 2);

  let text = p.end >= 0
    ? `${kit.Hey('masih cukup, tapi pas-pasan')}: sampai ${endTxt} (${days} hari) cuma sisa ±${ra(p.end)}. Biar aman, belanja maksimal ±${ra(perDay)} sehari (±${ra(perDay * 7)} seminggu) — biasanya ±${ra(p.daily)}.`
    : `${kit.Hey(`supaya cukup sampai ${endTxt} (${days} hari)`)}, belanja maksimal ±${ra(perDay)} sehari (±${ra(perDay * 7)} seminggu) — biasanya ±${ra(p.daily)}.`;
  if (room <= 0) text = `${kit.Hey(`tagihan dan cicilan sampai ${endTxt} saja sudah ${rs(p.outs)}`)}, lebih dari uangmu (${rs(p.money)}) — belum ada sisa buat belanja harian.`;
  else if (most) text += ` Jatah per kategori di bawah; yang paling dipotong ${catName(most.cat)}${above.has(most.cat) ? ' (bulan ini lagi di atas biasanya)' : ''}: dari ±${ra(most.was)} jadi ${most.now < 1000 ? 'nol dulu' : `±${ra(most.now)}`}.`;
  if (habits.length && room > 0) text += ` Yang paling berpengaruh: ${habits.map((h) => `${h.note} cuma ${h.target}x seminggu sampai gajian = hemat ±${ra(h.save)}`).join('; ')}.`;
  if (stillShort || room <= 0) text += ` Walau dipotong semua yang boleh, masih kurang ±${ra(room <= 0 ? p.outs - p.money - p.ins : cut)}.${reserveText(p, kit.goals)}`;
  if (kit.noTip.length) text += ` (${kit.noTip.map(catName).join(', ')} nggak kupotong, katamu.)`;
  const progress: Prog[] = cuts.filter((c) => c.was >= 1000).slice(0, 6).map((c) => ({ id: c.cat, kind: 'budget', label: catName(c.cat), sub: c.was - c.now >= 1000 ? `jatah ${c.now < 1000 ? 'nol dulu' : `±${ra(c.now)}`} · biasanya ±${ra(c.was)}${above.has(c.cat) ? ' · lagi di atas biasanya' : ''}` : `jatah ±${ra(c.now)} (nggak dipotong)`, v: Math.round(c.now), max: Math.round(c.was), tone: c.was - c.now >= 1000 ? 'warn' : 'ok' }));
  return {
    kind: 'ok', text, big: room > 0 ? `±${ra(perDay)}/hari` : `−${ra(p.outs - p.money - p.ins)}`, bigSub: room > 0 ? `sampai ${q.until === undefined ? 'gajian' : endTxt} · ±${ra(perDay * 7)}/minggu` : 'setelah tagihan dan cicilan', tone: room > 0 ? 'flat' : 'bad', progress: room > 0 ? progress : undefined,
    how: [...how, `Bisa dipakai belanja = uang ${rx(p.money)} − tagihan & cicilan ${rx(p.outs)}${p.ins ? ` + pemasukan ${rx(p.ins)}` : ''} = ${rx(room)}, dibagi ${String(Math.round(p.eff * 10) / 10).replace('.', ',')} hari.`, 'Jatah per kategori = perkiraan belanja sampai gajian (kebiasaan atau sisa anggaran); kekurangannya dipotong dulu dari kategori yang bulan ini di atas biasanya (paling banyak separuhnya), sisanya sebanding.'],
    next: habits.slice(0, 1).map((h) => ({ label: `Hitung ${h.note} ${h.target}x seminggu`, ask: `kalau ${h.note} cuma ${h.target}x seminggu` })).concat([{ label: 'Saran hemat', ask: 'gimana biar hemat' }]),
  };
}

/** The answer to "buatin saran anggaran", "anggaran makan sebaiknya berapa". */
export function budgetSugAnswer(r: Read, lex: Lex, kit: { Hey: (s: string) => string; today: string; howBase: string[]; budgets: Record<string, number> }): Answer {
  const q = r.q, today = kit.today, bt = lex.docs.map((d) => d.t).filter((t) => q.book === 'all' || (t.book || 'pribadi') === q.book);
  const months = [1, 2, 3].map((i) => stats(bt, addM(today.slice(0, 8) + '01', -i).slice(0, 7)));
  const byCat = months.map((m) => m.byCat).filter((m) => Object.keys(m).length);
  if (!byCat.length) return { kind: 'empty', text: `${kit.Hey('belum ada pengeluaran sebulan penuh')} buat dijadikan patokan anggaran.`, how: kit.howBase };
  const sug = suggestBudgets(byCat), avgOf = (c: string) => byCat.reduce((s, m) => s + (m[c] || 0), 0) / byCat.length;
  const named = q.units.map((u) => (u.k === 'w' ? '' : u.cat)).filter(Boolean)[0];
  const cats = (named ? [named] : Object.keys(sug)).filter((c) => !CATS[c]?.inc).sort((a, b) => (sug[b] || 0) - (sug[a] || 0));
  if (!cats.length || (named && !sug[named])) return { kind: 'empty', text: `${kit.Hey(`${named ? catName(named) : 'pengeluaran'} 3 bulan terakhir belum ada`)}, jadi belum bisa kusarankan angkanya.`, how: kit.howBase };
  const items = cats.map((c) => {
    const now = kit.budgets[c] || 0, avg = avgOf(c), s = sug[c];
    const flag: 'tight' | 'loose' | undefined = now ? (avg > now * 1.1 ? 'tight' : avg < now * 0.6 ? 'loose' : undefined) : undefined;
    return { cat: c, now, avg: Math.round(avg / 1000) * 1000, sug: s, flag };
  });
  const total = items.reduce((s, i) => s + i.sug, 0), inc = months.reduce((s, m) => s + m.inc, 0) / byCat.length;
  const word = (i: (typeof items)[0]) => `${catName(i.cat)} ${rs(i.sug)}`;
  let text: string;
  if (named) {
    const i = items[0];
    text = `${kit.Hey(`saran anggaran ${catName(i.cat)}: ${rs(i.sug)} sebulan`)} — rata-rata 3 bulan terakhir ${rs(i.avg)}, dibulatkan ke atas.`;
    if (i.now) text += i.flag === 'tight' ? ` Anggaranmu sekarang ${rs(i.now)} terlalu ketat: kebiasaanmu selalu di atasnya.` : i.flag === 'loose' ? ` Anggaranmu sekarang ${rs(i.now)} cukup longgar: biasanya cuma terpakai ${Math.round((i.avg / i.now) * 100)}%.` : ` Anggaranmu sekarang ${rs(i.now)} sudah pas dengan kebiasaanmu.`;
  } else {
    text = `${kit.Hey(`dari rata-rata 3 bulan, saran anggaran bulananmu`)}: ${items.slice(0, 4).map(word).join(', ')}${items.length > 4 ? `, dan ${items.length - 4} lainnya` : ''} — total ${rs(total)}.`;
    if (inc) text += ` Pemasukan rata-rata ${rs(inc)}, jadi ${inc - total >= 0 ? `sisa ±${ra(inc - total)} per bulan` : `kurang ±${ra(total - inc)} per bulan — pengeluaranmu lebih besar dari pemasukan`}.`;
    const tight = items.filter((i) => i.flag === 'tight'), loose = items.filter((i) => i.flag === 'loose');
    if (tight.length) text += ` Terlalu ketat sekarang: ${tight.map((i) => `${catName(i.cat)} (${rs(i.now)}, biasanya ${rs(i.avg)})`).join(', ')}.`;
    if (loose.length) text += ` Cukup longgar: ${loose.map((i) => `${catName(i.cat)} (${rs(i.now)}, biasanya ${rs(i.avg)})`).join(', ')}.`;
  }
  return {
    kind: 'ok', text, big: rs(named ? items[0].sug : total), bigSub: named ? `${catName(items[0].cat)} per bulan` : `total ${items.length} anggaran per bulan`, tone: 'flat',
    budgetSug: { book: q.book === 'all' ? 'pribadi' : q.book, items },
    how: [...kit.howBase, `Rata-rata ${byCat.length} bulan penuh terakhir per kategori, dibulatkan ke atas per Rp50.000 — sama dengan “Isi dari rata-rata” di Rekap → Anggaran.`, '“Terlalu ketat” = kebiasaan di atas anggaran lebih dari 10%; “cukup longgar” = kebiasaan di bawah 60% anggaran.'],
    next: [{ label: 'Anggaranku sekarang', ask: 'aman nggak bulan ini' }],
  };
}
void cap; void fmtDay;
