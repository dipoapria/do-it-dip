// Dwit's patterns (stage 3a): which weekday, which time of day (from when transactions were noted), which part of the
// month, and the week after payday against the week before — over the last 3 months (or a longer period named), with
// fixed expenses and big one-offs left out and named, since one of them would decide the pattern alone. Pure.
import { rs } from './text.ts';
import { addD, daysFrom, fmtDay, HARI, weekday } from './when.ts';
import type { Lex } from './lexicon.ts';
import type { Hit } from './run.ts';
import { perTx } from './rank.ts';
import type { Answer } from './say.ts';
import type { Read } from './parse.ts';

export interface PatternKit { Hey: (s: string) => string; em: string; today: string; howBase: string[]; subj: string }
const sum = (hs: Hit[]) => hs.reduce((s, h) => s + h.amt, 0);
const quote = (h: Hit) => `“${h.items.length ? h.items[0].name : h.t.rcptName || h.t.note}”`;
const one = (x: number) => String(Math.round(x * 10) / 10).replace('.', ',');
function pct(p: number): string { const a = Math.abs(p), v = a >= 10 ? Math.round(a) : Math.round(a * 10) / 10; return String(v).replace('.', ','); }
const localDate = (ms: number) => { const d = new Date(ms); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
/** Pagi 04–10, siang 11–14, sore 15–17, malam 18–03 (as in time phrases). */
const TODS = ['pagi', 'siang', 'sore', 'malam'] as const;
const todOf = (ms: number) => { const h = new Date(ms).getHours(); return h >= 4 && h <= 10 ? 0 : h >= 11 && h <= 14 ? 1 : h >= 15 && h <= 17 ? 2 : 3; };
const WEEK = [1, 2, 3, 4, 5, 6, 0]; // Monday first

/** The answer to "hari apa paling boros", "jam berapa paling sering jajan", "awal atau akhir bulan", "habis gajian". */
export function patternAnswer(r: Read, lex: Lex, kit: PatternKit): Answer {
  const q = r.q, today = kit.today, kind = q.pattern || 'weekday', em = kit.em;
  const often = /\b(sering|jarang|kali)\b/.test(r.norm);
  // the window: a longer period named ("6 bulan terakhir", "tahun ini"), else the last 3 months
  const named = q.spans.find((s) => ['month', 'quarter', 'year', 'range'].includes(s.unit) && !/awal|tengah|pertengahan|akhir/.test(s.label) && s.from < today && daysFrom(s.from, s.to) >= 27);
  const all = perTx(q, lex, false).filter((h) => !h.t.adj && h.t.cat !== 'selisih');
  // from the first record of any kind (a subject first bought later still had days without it)
  const first = lex.docs.reduce((m, d) => (d.t.date < m ? d.t.date : m), '9999');
  const from0 = named ? named.from : addD(today, -91), to = named && named.to < today ? named.to : today;
  const from = from0 < first ? first : from0;
  const winLbl = named ? named.label.replace(/ \(.*\)$/, '') : daysFrom(from, to) < 85 ? `sejak ${fmtDay(from, today)}` : '3 bulan terakhir';
  const win = all.filter((h) => h.t.date >= from && h.t.date <= to);
  const what = q.units.length ? kit.subj : 'pengeluaran';
  if (!win.length) return { kind: 'empty', text: `${kit.Hey(`${winLbl} belum ada ${what}`)}, jadi polanya belum kelihatan.`, how: kit.howBase };
  const days = daysFrom(from, to) + 1;
  // fixed expenses and big one-offs would make the pattern on their own: left out, and said
  const fixed = q.units.length ? [] : win.filter((h) => h.t.fixed);
  const flex = win.filter((h) => !fixed.includes(h));
  const daily = sum(flex) / days;
  const big = q.units.length ? [] : flex.filter((h) => h.amt >= Math.max(300_000, daily * 4));
  const use = flex.filter((h) => !big.includes(h));
  const left = [...[...new Set(fixed.map((h) => h.t.note || h.t.sub || ''))].map((n) => `${n} (pengeluaran tetap)`), ...big.map((h) => `${quote(h)} ${rs(h.amt)} (sekali besar)`)];
  const leftTxt = left.length ? ` Nggak ikut: ${left.slice(0, 3).join(', ')}.` : '';
  const how = [...kit.howBase, `Periode: ${fmtDay(from, today)} sampai ${fmtDay(to, today)} (${days} hari).`, left.length ? 'Pengeluaran tetap dan pembelian besar sekali-sekali nggak ikut, biar polanya nggak ditentukan satu transaksi.' : ''].filter(Boolean);

  /* ---- weekday: the average per Monday, Tuesday, … */
  if (kind === 'weekday') {
    const cnt = new Array(7).fill(0), tot = new Array(7).fill(0), num = new Array(7).fill(0);
    for (let d = from; d <= to; d = addD(d, 1)) cnt[weekday(d)]++;
    for (const h of use) { const w = weekday(h.t.date); tot[w] += h.amt; num[w]++; }
    const val = (w: number) => (often ? num[w] : cnt[w] ? tot[w] / cnt[w] : 0);
    const order = WEEK.slice().sort((a, b) => val(b) - val(a));
    const hi = order[0], lo = order[order.length - 1];
    const we = (tot[6] + tot[0]) / Math.max(1, cnt[6] + cnt[0]), wd = (tot[1] + tot[2] + tot[3] + tot[4] + tot[5]) / Math.max(1, cnt[1] + cnt[2] + cnt[3] + cnt[4] + cnt[5]);
    const weTxt = `akhir pekan rata-rata ${rs(we)} sehari, hari kerja ${rs(wd)}${Math.abs(we - wd) > 0.15 * Math.max(we, wd) ? ` — ${we > wd ? 'akhir pekan lebih boros' : 'hari kerja lebih boros'}` : ' — mirip'}`;
    // "weekend lebih boros?": that first
    if (!often && /\b(weekend|akhir pekan|hari kerja|weekday)\b/.test(r.norm)) {
      return {
        kind: 'ok', text: `${kit.Hey(`${winLbl}, ${weTxt}`)}${em}. Paling boros hari ${HARI[hi]} (${rs(val(hi))}), paling hemat ${HARI[lo]} (${rs(val(lo))}).${leftTxt}`,
        big: we > wd * 1.15 ? 'Akhir pekan' : wd > we * 1.15 ? 'Hari kerja' : 'Mirip', bigSub: `${rs(we)} vs ${rs(wd)} sehari`, tone: 'flat',
        bars: { unit: 'rata-rata sehari', title: `Rata-rata sehari · ${winLbl}`, items: [{ label: 'Hari kerja', v: Math.round(wd), hot: wd > we }, { label: 'Akhir pekan', v: Math.round(we), hot: we > wd }] },
        how: [...how, 'Rata-rata = total di hari-hari itu ÷ jumlah harinya di periode ini.'],
        next: [{ label: 'Hari apa paling boros?', ask: 'hari apa paling boros' }],
      };
    }
    const text = often
      ? `${kit.Hey(`${winLbl}, ${what} paling sering hari ${HARI[hi]}`)}: ${num[hi]}x${em}. Paling jarang ${HARI[lo]} (${num[lo]}x).${leftTxt}`
      : `${kit.Hey(`${winLbl}, kamu paling boros hari ${HARI[hi]}`)}: rata-rata ${rs(val(hi))} sehari${em}. Paling hemat ${HARI[lo]} (${rs(val(lo))}). Akhir pekan rata-rata ${rs(we)} sehari, hari kerja ${rs(wd)}${Math.abs(we - wd) > 0.15 * Math.max(we, wd) ? ` — ${we > wd ? 'akhir pekan lebih boros' : 'hari kerja lebih boros'}` : ' — mirip'}.${leftTxt}`;
    return {
      kind: 'ok', text, big: HARI[hi], bigSub: often ? `${num[hi]}x · ${winLbl}` : `rata-rata ${rs(val(hi))} sehari · ${winLbl}`, tone: 'flat',
      bars: { unit: often ? 'kali' : 'rata-rata sehari', title: `${often ? 'Berapa kali' : 'Rata-rata sehari'} per hari · ${winLbl}`, items: WEEK.map((w) => ({ label: HARI[w], v: Math.round(val(w)), sub: often ? '' : `${num[w]}x`, hot: w === hi })) },
      how: [...how, often ? 'Dihitung berapa kali muncul di tiap nama hari.' : 'Rata-rata = total di nama hari itu ÷ berapa kali hari itu ada di periode ini.'],
      next: [{ label: 'Jam berapa?', ask: `jam berapa ${what} paling ${often ? 'sering' : 'banyak'}` }, { label: 'Awal atau akhir bulan?', ask: 'awal atau akhir bulan paling boros' }, { label: 'Habis gajian?', ask: 'habis gajian langsung boros?' }],
    };
  }

  /* ---- time of day: from when each transaction was noted */
  if (kind === 'tod') {
    const timed = use.filter((h) => !h.t.items?.length && !h.t.rcpt && !h.t.rec && !h.t.est && !h.t.debt && !h.t.inv && h.t.createdAt && localDate(h.t.createdAt) === h.t.date);
    const skipped = use.length - timed.length;
    const note = ` Ini jam kamu mencatat, bukan jam beli${skipped ? `; ${skipped} transaksi (struk, otomatis, atau dicatat belakangan) nggak ikut` : ''}.`;
    if (timed.length < 3) return { kind: 'empty', text: `${kit.Hey('belum cukup catatan yang jamnya jelas')} buat lihat pola jam (${timed.length} transaksi).${note}`, how };
    const num = [0, 0, 0, 0], tot = [0, 0, 0, 0];
    for (const h of timed) { const b = todOf(h.t.createdAt); num[b]++; tot[b] += h.amt; }
    const val = (b: number) => (often ? num[b] : tot[b]);
    const order = [0, 1, 2, 3].sort((a, b) => val(b) - val(a)), hi = order[0];
    const rest = order.slice(1).filter((b) => num[b]).map((b) => `${TODS[b]} ${often ? `${num[b]}x` : rs(tot[b])}`);
    const text = `${kit.Hey(`dari jam kamu mencatat (${winLbl}), ${what} paling ${often ? 'sering' : 'banyak'} ${TODS[hi]}`)}: ${often ? `${num[hi]}x dari ${timed.length}` : `${rs(tot[hi])} dari ${rs(sum(timed))}`}${em}.${rest.length ? ` Lalu ${rest.join(', ')}.` : ''}${note}`;
    return {
      kind: 'ok', text, big: TODS[hi].charAt(0).toUpperCase() + TODS[hi].slice(1), bigSub: often ? `${num[hi]}x dari ${timed.length}` : `${rs(tot[hi])} · ${winLbl}`, tone: 'flat',
      bars: { unit: often ? 'kali' : '', title: `${often ? 'Berapa kali' : 'Total'} menurut jam dicatat · ${winLbl}`, items: [0, 1, 2, 3].map((b) => ({ label: TODS[b].charAt(0).toUpperCase() + TODS[b].slice(1), v: Math.round(val(b)), sub: often ? rs(tot[b]) : `${num[b]}x`, hot: b === hi })) },
      how: [...how, 'Pagi jam 04–10, siang 11–14, sore 15–17, malam 18–03, dari jam transaksi dicatat di aplikasi.'],
      next: [{ label: 'Hari apa?', ask: `hari apa ${what} paling ${often ? 'sering' : 'boros'}` }],
    };
  }

  /* ---- part of the month: days 1–10, 11–20, 21 to the end (average per day) */
  if (kind === 'month') {
    const parts = ['awal bulan (tgl 1–10)', 'tengah bulan (tgl 11–20)', 'akhir bulan (tgl 21–akhir)'], short = ['Awal (1–10)', 'Tengah (11–20)', 'Akhir (21+)'];
    const third = (d: string) => { const n = Number(d.slice(8)); return n <= 10 ? 0 : n <= 20 ? 1 : 2; };
    const cnt = [0, 0, 0], tot = [0, 0, 0], num = [0, 0, 0];
    for (let d = from; d <= to; d = addD(d, 1)) cnt[third(d)]++;
    for (const h of use) { const k = third(h.t.date); tot[k] += h.amt; num[k]++; }
    const val = (k: number) => (often ? num[k] : cnt[k] ? tot[k] / cnt[k] : 0);
    const order = [0, 1, 2].sort((a, b) => val(b) - val(a)), hi = order[0];
    const text = `${kit.Hey(`${winLbl}, ${what} paling ${often ? 'sering' : 'boros'} di ${parts[hi]}`)}: ${often ? `${num[hi]}x` : `rata-rata ${rs(val(hi))} sehari`}${em}. ${order.slice(1).map((k) => `${parts[k].split(' (')[0]} ${often ? `${num[k]}x` : rs(val(k))}`).join(', ').replace(/^./, (c) => c.toUpperCase())}.${leftTxt}`;
    return {
      kind: 'ok', text, big: parts[hi].split(' (')[0].replace(/^./, (c) => c.toUpperCase()), bigSub: often ? `${num[hi]}x · ${winLbl}` : `rata-rata ${rs(val(hi))} sehari`, tone: 'flat',
      bars: { unit: often ? 'kali' : 'rata-rata sehari', title: `${often ? 'Berapa kali' : 'Rata-rata sehari'} per bagian bulan · ${winLbl}`, items: [0, 1, 2].map((k) => ({ label: short[k], v: Math.round(val(k)), sub: `${num[k]}x`, hot: k === hi })) },
      how: [...how, 'Rata-rata per hari di tiap bagian bulan, biar adil walau jumlah harinya beda.'],
      next: [{ label: 'Habis gajian?', ask: 'habis gajian langsung boros?' }, { label: 'Hari apa?', ask: 'hari apa paling boros' }],
    };
  }

  /* ---- payday: the week after salary came in against the week before */
  const inc = perTx({ ...q, units: [], wallets: [] }, lex, true).filter((h) => h.t.cat === 'gaji' || /\bgaji/i.test(h.t.note || ''));
  const pays = [...new Set(inc.map((h) => h.t.date))].filter((d) => d >= addD(from, 7) && addD(d, 6) <= today).sort();
  if (!pays.length) return { kind: 'empty', text: `${kit.Hey('aku belum nemu gajian')} ${winLbl} yang sudah lewat seminggu, jadi polanya belum kelihatan.`, how };
  let a = 0, b = 0;
  for (const p of pays) {
    a += sum(use.filter((h) => h.t.date >= p && h.t.date <= addD(p, 6)));
    b += sum(use.filter((h) => h.t.date >= addD(p, -7) && h.t.date <= addD(p, -1)));
  }
  a /= pays.length; b /= pays.length;
  const d = a - b, p = b ? (d / b) * 100 : 0, small = b > 0 && Math.abs(p) < 5;
  const verdict = !b ? 'seminggu sebelumnya hampir nggak ada pengeluaran' : small ? 'hampir sama' : d > 0 ? (a / b >= 3 ? `habis gajian ${one(a / b)}x lipat lebih boros` : `habis gajian lebih boros ${rs(d)} (+${pct(p)}%)`) : `habis gajian malah lebih hemat ${rs(-d)} (−${pct(p)}%)`;
  const text = `${kit.Hey(`seminggu setelah gajian ${what} rata-rata ${rs(a)}`)}, seminggu sebelumnya ${rs(b)}${em} — ${verdict}. Dari ${pays.length} kali gajian (${pays.slice(-3).map((x) => fmtDay(x, today)).join(', ')}).${leftTxt}`;
  return {
    kind: 'ok', text, big: !b || small ? rs(a) : d > 0 ? `+${a / b >= 3 ? one(a / b) + 'x' : pct(p) + '%'}` : `−${pct(p)}%`, bigSub: `seminggu sesudah vs sebelum gajian`, tone: !b || small ? 'flat' : d > 0 ? 'bad' : 'good',
    bars: { unit: 'rata-rata seminggu', title: 'Rata-rata seminggu, sebelum vs sesudah gajian', items: [{ label: 'Sebelum gajian', v: Math.round(b), hot: b > a }, { label: 'Sesudah gajian', v: Math.round(a), hot: a > b }] },
    how: [...how, 'Tiap gajian: 7 hari mulai hari gaji masuk dibanding 7 hari sebelumnya, lalu dirata-rata.'],
    next: [{ label: 'Hari apa paling boros?', ask: 'hari apa paling boros' }, { label: 'Awal atau akhir bulan?', ask: 'awal atau akhir bulan paling boros' }],
  };
}
