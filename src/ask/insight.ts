// Dwit's insights (stage 7): what stands out this month, shown as cards when Dwit opens.
// - Unusual spending (a warning): the same thing at ≥2× its usual price; one transaction ≥3× the usual for its
//   category (and ≥100rb); a category ≥30% and ≥200rb above the 3-month average at the same day; a day at ≥2× the
//   3-month daily average (and ≥150rb). Rent, instalments and other fixed costs, transfers, investments and loans are
//   left out.
// - Good news: a category clearly below usual at the same day; a habit bought less often than usual.
// - Prices: something bought ≥3 times whose last price (in the last 30 days) is ≥10% above its usual price.
// Each one has a key (to hide it with "Sudah tahu") and a signature that changes when its numbers change a lot. Pure.
import type { Tx } from '../model.ts';
import { CATS } from '../model.ts';
import { rs } from './text.ts';
import { addD, addM, daysFrom, fmtDay, HARI } from './when.ts';
import { itemKey } from './why.ts';
import { entriesOf, groupsOf, type Entry } from './price.ts';
import type { Hit } from './run.ts';
import type { Lex } from './lexicon.ts';

export interface Insight {
  key: string; sig: string; kind: 'warn' | 'good' | 'price';
  icon: string; title: string; text: string; ask: string; askLabel: string;
  /** For the order inside a kind: how much it stands out. */
  weight: number;
}

const ab = (n: number) => { const a = Math.abs(n), s = a < 100_000 ? 1000 : a < 1_000_000 ? 10_000 : 50_000; return Math.sign(n) * Math.round(a / s) * s; };
const ra = (n: number) => rs(ab(n));
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const nameOf = (k: string) => k.split(' ').map((w) => (w.length <= 2 ? w.toUpperCase() : cap(w))).join(' ');
const median = (xs: number[]) => { const s = xs.slice().sort((a, b) => a - b), m = s.length >> 1; return s.length ? (s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2) : 0; };
const times = (x: number) => (x >= 10 ? Math.round(x) : Math.round(x * 10) / 10).toString().replace('.', ',');
const catName = (c: string) => CATS[c]?.n || c;
const lastDay = (mk: string) => Number(addD(addM(mk + '-01', 1), -1).slice(8));
/** Spending as Rekap counts it (money out with a category), without balance adjustments, loans and investments. */
const isSpend = (t: Tx) => t.type === 'out' && !!t.cat && !t.debt && !t.inv && !t.adj && !/^selisih/.test(t.cat);
/** Spending that is not fixed (rent, instalments, recurring bills): what "unusual" is measured on. */
const isFlex = (t: Tx) => isSpend(t) && !t.fixed && !t.rec;

/** What stands out this month, most important first: warnings, then good news, then prices. */
export function insights(lex: Lex, today: string, book: string): Insight[] {
  const all = lex.docs.map((d) => d.t).filter((t) => book === 'all' || (t.book || 'pribadi') === book);
  const mk = today.slice(0, 7), mStart = mk + '-01', day = Number(today.slice(8));
  const first = all.reduce((m, t) => (t.date < m ? t.date : m), today);
  // nothing is "usual" yet without a month of records before this one
  if (first >= addM(mStart, -1)) return [];
  const spend = all.filter(isSpend), flex = spend.filter(isFlex);
  const month = flex.filter((t) => t.date >= mStart && t.date <= today);
  const out: Insight[] = [];
  const flagged = new Set<string>();

  /* ---- the same thing at ≥2× its usual price (what was paid, 6 months back) */
  const hits: Hit[] = lex.docs.filter((d) => isSpend(d.t) && (book === 'all' || (d.t.book || 'pribadi') === book) && d.t.date >= addM(mStart, -6) && d.t.date <= today).map((d) => ({ t: d.t, amt: d.t.amount, items: d.t.items || [] }));
  const groups = groupsOf(entriesOf(hits));
  for (const g of groups) {
    const cur = g.es.filter((e) => e.date >= mStart).pop();
    if (!cur || cur.h.t.fixed || cur.h.t.rec) continue;
    const before = g.es.filter((e) => e !== cur && (e.date < cur.date || (e.date === cur.date && e.at < cur.at)));
    if (before.length < 3) continue;
    const usual = median(before.map((e) => e.paid));
    if (usual > 0 && cur.paid >= usual * 2 && cur.paid - usual >= 20_000) {
      flagged.add(cur.id);
      out.push({ key: `same:${g.key}:${cur.id}`, sig: '1', kind: 'warn', icon: 'tag', weight: cur.paid - usual,
        title: `${cap(g.name)} lebih mahal dari biasanya`, text: `${fmtDay(cur.date, today)} ${rs(cur.paid)}, biasanya ±${ra(usual)} (${times(cur.paid / usual)}×).`,
        ask: `harga ${g.name}`, askLabel: 'Riwayat harga' });
    }
  }

  /* ---- one transaction ≥3× the usual for its category (6 months, at least 5 to compare with) */
  for (const t of month) {
    if (t.amount < 100_000 || flagged.has(t.id)) continue;
    const past = flex.filter((x) => x.cat === t.cat && x.id !== t.id && x.date >= addM(mStart, -6) && x.date < t.date);
    if (past.length < 5) continue;
    const usual = median(past.map((x) => x.amount));
    if (usual > 0 && t.amount >= usual * 3) {
      flagged.add(t.id);
      const what = t.rcpt ? t.rcptName || t.note : t.note;
      out.push({ key: `big:${t.id}`, sig: '1', kind: 'warn', icon: 'receipt', weight: t.amount - usual,
        title: `Transaksi besar: ${what || catName(t.cat!)}`, text: `${rs(t.amount)} (${fmtDay(t.date, today)}) — biasanya transaksi ${catName(t.cat!)} ±${ra(usual)} sekali (${times(t.amount / usual)}×).`,
        ask: `transaksi terbesar bulan ini`, askLabel: 'Lihat transaksi' });
    }
  }

  /* ---- categories this month vs the 3 months before, each up to the same day */
  const upTo = (k: number) => { const m = addM(mStart, -k).slice(0, 7); return { from: m + '-01', to: `${m}-${String(Math.min(day, lastDay(m))).padStart(2, '0')}` }; };
  const sumCat = (w: { from: string; to: string }) => { const m = new Map<string, number>(); for (const t of flex) if (t.date >= w.from && t.date <= w.to) m.set(t.cat!, (m.get(t.cat!) || 0) + t.amount); return m; };
  // (a transaction that already has its own card does not make its category stand out again)
  const cur = sumCat({ from: mStart, to: today }), past = [1, 2, 3].map((k) => sumCat(upTo(k)));
  const curRest = new Map<string, number>(); for (const t of month) if (!flagged.has(t.id)) curRest.set(t.cat!, (curRest.get(t.cat!) || 0) + t.amount);
  const months = [1, 2, 3].filter((k) => addM(mStart, -k + 1) > first).length || 1; // only months that have records
  for (const c of new Set([...cur.keys(), ...past.flatMap((m) => [...m.keys()])])) {
    const now = cur.get(c) || 0, avg = past.slice(0, months).reduce((s, m) => s + (m.get(c) || 0), 0) / months;
    const rest = curRest.get(c) || 0;
    if (rest - avg >= 200_000 && rest >= avg * 1.3) {
      out.push({ key: `cat:${c}:${mk}`, sig: String(Math.floor((avg ? now / avg : 9) * 4)), kind: 'warn', icon: 'trending-up', weight: now - avg,
        title: `${catName(c)} lagi tinggi`, text: `Bulan ini ${rs(now)}, biasanya ±${ra(avg)} di tanggal segini${avg ? ` (+${Math.round(((now - avg) / avg) * 100)}%)` : ''}.`,
        ask: `kenapa ${catName(c).toLowerCase()} bulan ini naik`, askLabel: 'Kenapa?' });
    } else if (day >= 7 && avg >= 200_000 && avg - now >= 100_000 && now <= avg * 0.7) {
      out.push({ key: `save:${c}:${mk}`, sig: String(Math.floor((now / avg) * 4)), kind: 'good', icon: 'piggy-bank', weight: avg - now,
        title: `${catName(c)} lebih hemat 👍`, text: `Bulan ini ${rs(now)}, biasanya ±${ra(avg)} di tanggal segini (−${Math.round(((avg - now) / avg) * 100)}%).`,
        ask: `kenapa ${catName(c).toLowerCase()} bulan ini turun`, askLabel: 'Kenapa?' });
    }
  }

  /* ---- a day at ≥2× the daily average of the 3 months before (without fixed costs) */
  const base = first > addM(mStart, -3) ? first : addM(mStart, -3), baseDays = Math.max(1, daysFrom(base, mStart));
  const perDay = flex.filter((t) => t.date >= base && t.date < mStart).reduce((s, t) => s + t.amount, 0) / baseDays;
  const byDay = new Map<string, number>(), restDay = new Map<string, number>();
  for (const t of month) { byDay.set(t.date, (byDay.get(t.date) || 0) + t.amount); if (!flagged.has(t.id)) restDay.set(t.date, (restDay.get(t.date) || 0) + t.amount); }
  const hot = [...byDay.entries()].filter(([d]) => { const v = restDay.get(d) || 0; return v >= 150_000 && perDay > 0 && v >= perDay * 2; }).sort((a, b) => b[1] - a[1]);
  if (hot.length) {
    const [d, v] = hot[0], wd = HARI[new Date(d + 'T00:00:00Z').getUTCDay()];
    const when = d === today ? 'Hari ini' : d === addD(today, -1) ? 'Kemarin' : `${wd} ${fmtDay(d, today)}`;
    out.push({ key: `day:${d}`, sig: String(hot.length), kind: 'warn', icon: 'flame', weight: v - perDay,
      title: `${when} lebih boros`, text: `${when} habis ${rs(v)} — ${times(v / perDay)}× rata-rata harianmu (±${ra(perDay)}).${hot.length > 1 ? ` Bulan ini ada ${hot.length} hari seperti ini.` : ''}`,
      ask: `habis berapa tanggal ${Number(d.slice(8))}`, askLabel: 'Rinciannya' });
  }

  /* ---- a habit bought less often than usual (≥4× a month before; at most half of the usual pace now) */
  if (day >= 7) {
    const by = new Map<string, Tx[]>();
    for (const t of flex) if (t.date >= addM(mStart, -3) && t.date <= today) { const k = itemKey({ t, amt: t.amount, items: [] }); if (k.includes('|')) continue; const l = by.get(k) || []; l.push(t); by.set(k, l); }
    for (const [k, l] of by) {
      const visits = (xs: Tx[]) => new Set(xs.map((t) => t.rcpt || t.id)).size;
      const before = l.filter((t) => t.date < mStart), now = visits(l.filter((t) => t.date >= mStart));
      const perMonth = visits(before) / months;
      if (perMonth < 4 || before.reduce((s, t) => s + t.amount, 0) / Math.max(1, before.length) > 150_000) continue;
      const expect = perMonth * (day / lastDay(mk));
      if (expect >= 3 && now <= expect / 2) {
        out.push({ key: `habit:${k}:${mk}`, sig: String(now), kind: 'good', icon: 'trending-down', weight: (expect - now) * (before.reduce((s, t) => s + t.amount, 0) / before.length),
          title: `${nameOf(k)} lebih jarang 👍`, text: `Bulan ini baru ${now}×, biasanya sudah ±${Math.round(expect)}× di tanggal segini.`,
          ask: `berapa kali ${k} bulan ini`, askLabel: 'Lihat' });
      }
    }
  }

  /* ---- prices up: bought ≥3 times, the last one (in the last 30 days) ≥10% above the usual price per unit */
  for (const g of groups) {
    if (!g.unit || g.priced.length < 3) continue;
    const last: Entry = g.priced[g.priced.length - 1];
    if (last.date < addD(today, -30) || flagged.has(last.id)) continue;
    const usual = median(g.priced.slice(0, -1).map((e) => e.per!));
    if (usual > 0 && last.per! >= usual * 1.1) {
      const per = (n: number) => `${rs(n)}/${g.unit}`;
      out.push({ key: `price:${g.key}:${last.id}`, sig: '1', kind: 'price', icon: 'percent', weight: (last.per! - usual) / usual,
        title: `Harga ${g.name} naik`, text: `${fmtDay(last.date, today)} ${per(last.per!)}, biasanya ±${per(usual)} (+${Math.round(((last.per! - usual) / usual) * 100)}%).`,
        ask: `harga ${g.name} naik?`, askLabel: 'Riwayat harga' });
    }
  }

  const rank = { warn: 0, good: 1, price: 2 };
  return out.sort((a, b) => rank[a.kind] - rank[b.kind] || b.weight - a.weight);
}
