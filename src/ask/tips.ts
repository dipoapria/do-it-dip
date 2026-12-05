// Dwit's saving tips (stage 5d-1): the 3 biggest chances to save, found in the person's own records — frequent small
// habits (with their own thriftiest month as the target), the same thing cheaper at another shop, subscriptions, and
// categories running above usual — each with the saving per month and a what-if to try; one line for something
// already better. For one habit ("tips ngurangin ngopi"): its thriftiest month, a cheaper option within it, the days
// it happens most. Categories the person excluded are never suggested; tips marked "Sudah tahu" rest for 30 days.
// Casual, never preachy; no investment advice. Pure: no storage or UI.
import type { Tx } from '../model.ts';
import { CATS } from '../model.ts';
import type { Rule } from '../recurring.ts';
import { norm, rs } from './text.ts';
import { addD, addM, BULAN, daysFrom, HARI, weekday } from './when.ts';
import { itemKey } from './why.ts';
import { entriesOf, groupsOf } from './price.ts';
import { storeOf } from './shops.ts';
import type { Hit } from './run.ts';
import type { Lex } from './lexicon.ts';
import type { Answer } from './say.ts';
import type { Read } from './parse.ts';

export interface TipKit {
  Hey: (s: string) => string; today: string; howBase: string[];
  /** The habit asked about ("ngopi"), or ''. */
  what: string;
  rules: Rule[];
  /** Categories the person does not want suggested. */
  noTip: string[];
  /** Tips marked "Sudah tahu", by key → the day it was marked. */
  seen: Record<string, string>;
}
type Tip = NonNullable<Answer['tips']>[number];
const ab = (n: number) => { const a = Math.abs(n), s = a < 100_000 ? 1000 : a < 1_000_000 ? 10_000 : 50_000; return Math.sign(n) * Math.round(a / s) * s; };
const ra = (n: number) => rs(ab(n));
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const title = (k: string) => k.split(' ').map((w) => (w.length <= 2 ? w.toUpperCase() : cap(w))).join(' ');
const SUBS = /\b(langganan|netflix|spotify|youtube|disney|vidio|viu|iqiyi|prime video|icloud|google one|gym|fitness|apple music|canva|chatgpt|wetv|hbo|catchplay)\b/;
const isFlex = (t: Tx) => t.type === 'out' && !!t.cat && !t.fixed && !t.rec && !t.debt && !t.adj && !/^selisih/.test(t.cat || '');
const monthKey = (iso: string, k: number) => addM(iso.slice(0, 8) + '01', k).slice(0, 7);

/** A frequent small habit: times a month now, the thriftiest of the last 3 full months, what going back there saves. */
function habitTip(key: string, hs: Hit[], today: string, base: string, days: number): Tip | null {
  const visits = new Set(hs.map((h) => h.t.rcpt || h.t.id)).size, sum = hs.reduce((s, h) => s + h.amt, 0), avg = visits ? sum / visits : 0;
  if (visits < 6 || avg > 150_000) return null;
  const perMonth = (visits / days) * 30.44;
  // whole months only (a month cut by the start of the window would look thriftier than it was)
  const months = [-1, -2, -3].map((k) => monthKey(today, k)).filter((m) => m + '-01' >= base);
  const counts = months.map((m) => ({ m, n: new Set(hs.filter((h) => h.t.date.startsWith(m)).map((h) => h.t.rcpt || h.t.id)).size }));
  const low = counts.length >= 2 ? counts.slice().sort((a, b) => a.n - b.n)[0] : null;
  const bench = low && low.n < perMonth * 0.9 ? low : null, target = bench ? bench.n : Math.round((perMonth * 2) / 3);
  const save = (perMonth - target) * avg;
  if (save < 10_000) return null;
  // named as it is usually written ("Gojek ke kantor", "Kopi kenangan")
  const notes = new Map<string, number>(); for (const h of hs) { const k = norm(h.t.note || ''); if (k) notes.set(k, (notes.get(k) || 0) + 1); }
  const note = [...notes.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] || '';
  const name = key.includes('|') || !note ? hs[0].t.sub || title(key) : cap(note), cat = hs[0].t.cat || '';
  const ask = `kalau ${key.includes('|') || !note ? (hs[0].t.sub || key).toLowerCase() : note} cuma ${target}x sebulan`;
  return {
    key: `habit:${key}`, cat, title: name, save: ab(save), ask, askLabel: `Hitung kalau ${target}x sebulan`,
    text: `±${Math.round(perMonth)}x sebulan, rata-rata ±${ra(avg)} sekali (±${ra(perMonth * avg)}). ${bench ? `${BULAN[Number(bench.m.slice(5, 7)) - 1]} kamu cuma ${bench.n}x — kalau kembali ke situ, hemat ±${ra(save)} sebulan.` : `Kalau dikurangi sepertiga (±${target}x sebulan), hemat ±${ra(save)} sebulan.`}`,
  };
}

/** The same thing cheaper at another shop: the shop used most against the cheapest, per unit, for what is bought a month. */
function shopTips(hs: Hit[], today: string): Tip[] {
  const out: Tip[] = [];
  // the price groups keep sellers apart ("alfamart telur"): put the same thing at different shops back together
  const merged = new Map<string, { g: ReturnType<typeof groupsOf>[number]; es: ReturnType<typeof groupsOf>[number]['priced'] }>();
  for (const g of groupsOf(entriesOf(hs))) for (const e of g.priced) {
    const s = storeOf(e.h.t), k = `${g.key.split(' ').filter((w) => !(s || '').split(' ').includes(w)).join(' ')}|${g.unit}`;
    const m = merged.get(k) || { g, es: [] }; m.es.push(e); merged.set(k, m);
  }
  for (const { g: g0, es } of merged.values()) {
    const g = { ...g0, key: g0.key, name: g0.name.replace(/\s+(di|dari)\s+.*$/, '') };
    const by = new Map<string, typeof es>();
    for (const e of es) { const s = storeOf(e.h.t); if (!s) continue; const l = by.get(s) || []; l.push(e); by.set(s, l); }
    if (by.size < 2) continue;
    const latest = [...by.entries()].map(([s, es]) => { const last = es.slice().sort((a, b) => (a.date < b.date ? 1 : -1))[0]; return { s, es, per: last.per!, date: last.date }; });
    const often = latest.slice().sort((a, b) => b.es.length - a.es.length)[0], cheap = latest.slice().sort((a, b) => a.per - b.per)[0];
    if (often.s === cheap.s || cheap.per >= often.per * 0.97) continue;
    const qty = often.es.reduce((s, e) => s + (e.qty && e.qty.base === (g.weighed ? (g.unit === 'kg' ? 'kg' : 'l') : 'n') ? e.qty.n : 1), 0) / 3;
    const save = (often.per - cheap.per) * qty;
    if (save < 5_000) continue;
    const unit = g.unit ? `/${g.unit}` : '';
    out.push({
      key: `shop:${g.key}:${cheap.s}`, cat: often.es[0].h.t.cat || '', title: title(g.name),
      text: `Di ${title(often.s)} ${rs(often.per)}${unit}, di ${title(cheap.s)} ${rs(cheap.per)}${unit}. Kamu beli ±${String(Math.round(qty * 10) / 10).replace('.', ',')}${g.unit ? ' ' + g.unit : 'x'} sebulan di ${title(often.s)} — kalau di ${title(cheap.s)}, hemat ±${ra(save)} sebulan.`,
      save: ab(save), ask: `${g.name} di ${often.s} atau ${cheap.s}`, askLabel: 'Bandingkan tokonya',
    });
  }
  return out;
}

/** Subscriptions: the recurring ones, from the schedules and the notes. */
function subTips(all: Tx[], rules: Rule[], today: string): Tip[] {
  const out: Tip[] = [], seen = new Set<string>();
  for (const r of rules) {
    if (!r.active || r.type !== 'out' || !(SUBS.test(norm(r.note)) || /langganan/i.test(r.sub || ''))) continue;
    const m = r.every === 'week' ? r.amount * (30.44 / 7) : r.amount, name = r.note ? title(norm(r.note)) : r.sub || 'Langganan';
    seen.add(norm(r.note));
    out.push({ key: `sub:${norm(r.note) || r.id}`, cat: r.cat || '', title: `Langganan ${name}`, save: ab(m), ask: `kalau berhenti langganan ${norm(r.note) || 'ini'}`, askLabel: 'Hitung kalau berhenti', text: `${rs(m)} sebulan (${ra(m * 12)} setahun). Masih sering dipakai? Kalau berhenti, hemat ${rs(m)} sebulan.` });
  }
  const from = addM(today, -3), notes = new Map<string, Tx[]>();
  for (const t of all) if (t.type === 'out' && t.date >= from && !t.rec && (SUBS.test(norm(t.note || '')) || /langganan/i.test(t.sub || ''))) { const k = norm(t.note || t.sub || ''); const l = notes.get(k) || []; l.push(t); notes.set(k, l); }
  for (const [k, ts] of notes) {
    if (seen.has(k) || ts.length < 2) continue;
    const m = ts.reduce((s, t) => s + t.amount, 0) / 3;
    out.push({ key: `sub:${k}`, cat: ts[0].cat || '', title: `Langganan ${title(k)}`, save: ab(m), ask: `kalau berhenti langganan ${k}`, askLabel: 'Hitung kalau berhenti', text: `±${ra(m)} sebulan (${ra(m * 12)} setahun). Masih sering dipakai? Kalau berhenti, hemat ±${ra(m)} sebulan.` });
  }
  return out;
}

/** Categories now against the 3 periods before on the same days (the last 30 days early in the month). */
function catChanges(all: Tx[], today: string): { cat: string; cur: number; avg: number }[] {
  const day = Number(today.slice(8));
  const win = (k: number) => (day < 7 ? { from: addD(today, -29 - 30 * k), to: addD(today, -30 * k) } : { from: monthKey(today, -k) + '-01', to: monthKey(today, -k) + today.slice(7) });
  const sum = (w: { from: string; to: string }) => { const m = new Map<string, number>(); for (const t of all) if (t.type === 'out' && t.cat && !t.debt && !/^selisih/.test(t.cat) && t.date >= w.from && t.date <= w.to) m.set(t.cat, (m.get(t.cat) || 0) + t.amount); return m; };
  const cur = sum(win(0)), past = [1, 2, 3].map((k) => sum(win(k)));
  const cats = new Set([...cur.keys(), ...past.flatMap((m) => [...m.keys()])]);
  return [...cats].map((cat) => ({ cat, cur: cur.get(cat) || 0, avg: past.reduce((s, m) => s + (m.get(cat) || 0), 0) / 3 }));
}

/** The answer to "gimana biar hemat?", "tips ngurangin ngopi". */
export function tipsAnswer(r: Read, lex: Lex, hs: Hit[], kit: TipKit): Answer {
  const q = r.q, today = kit.today, all = lex.docs.map((d) => d.t).filter((t) => q.book === 'all' || (t.book || 'pribadi') === q.book);
  const first = all.reduce((m, t) => (t.date < m ? t.date : m), today), from = addD(today, -91), base = first > from ? first : from, days = Math.max(1, daysFrom(base, today));
  const ok = (t: Tip) => !kit.noTip.includes(t.cat) && !(kit.seen[t.key] && daysFrom(kit.seen[t.key], today) < 30);
  const how = [...kit.howBase, 'Peluang hemat dari catatan 3 bulan terakhir: kebiasaan kecil yang sering (patokannya bulan terhematmu), barang yang sama lebih murah di toko lain, langganan, dan kategori yang lagi di atas biasanya.', kit.noTip.length ? `Nggak disarankan (katamu): ${kit.noTip.map((c) => CATS[c]?.n || c).join(', ')}.` : 'Semua kategori boleh disarankan; tombol “Jangan sarankan” di tiap saran mengecualikan kategorinya.'];

  /* ---- one habit */
  if (q.units.length) {
    const win = hs.filter((h) => h.t.date >= base && h.t.date < today && isFlex(h.t));
    const what = kit.what || 'itu';
    if (!win.length) return { kind: 'empty', text: `${kit.Hey(`aku belum nemu “${what}” di catatan 3 bulan terakhir`)}, jadi belum ada ide yang bisa kuhitung.`, how };
    const visits = new Set(win.map((h) => h.t.rcpt || h.t.id)).size, sum = win.reduce((s, h) => s + h.amt, 0), perMonth = (visits / days) * 30.44;
    const tips: Tip[] = [];
    const ht = habitTip(norm(what), win, today, base, days);
    if (ht) tips.push({ ...ht, title: 'Patokannya bulan terhematmu', ask: `kalau ${/^(ngopi|jajan|makan|minum|belanja|nonton|beli)\b/.test(what) ? what : `beli ${what}`} cuma ${(ht.askLabel || '').match(/\d+/)?.[0] || 1}x sebulan` });
    // a cheaper option within it: another place or kind bought for less
    const by = new Map<string, Hit[]>();
    for (const h of win) { const k = itemKey(h); const l = by.get(k) || []; l.push(h); by.set(k, l); }
    const kinds = [...by.entries()].map(([k, l]) => ({ k, n: new Set(l.map((h) => h.t.rcpt || h.t.id)).size, avg: l.reduce((s, h) => s + h.amt, 0) / l.length })).sort((a, b) => b.n - a.n);
    const main = kinds[0], cheaper = kinds.filter((x) => x !== main && x.avg <= main.avg * 0.8).sort((a, b) => a.avg - b.avg)[0];
    if (main && cheaper) { const save = (main.avg - cheaper.avg) * ((main.n / days) * 30.44) / 2; if (save >= 5_000) tips.push({ key: `alt:${main.k}:${cheaper.k}`, cat: win[0].t.cat || '', title: `${title(cheaper.k)} lebih murah`, save: ab(save), ask: `kalau ${main.k} ganti ${cheaper.k} ${Math.round(cheaper.avg / 1000)}rb`, askLabel: 'Hitung kalau ganti', text: `${title(main.k)} rata-rata ${rs(main.avg)}, ${title(cheaper.k)} ${rs(cheaper.avg)}. Kalau separuhnya pindah ke ${title(cheaper.k)}, hemat ±${ra(save)} sebulan.` }); }
    tips.push(...shopTips(win, today));
    // the days it happens most
    const wd = new Array(7).fill(0); for (const h of win) wd[weekday(h.t.date)]++;
    const top = wd.map((n, i) => ({ i, n })).sort((a, b) => b.n - a.n), share = (top[0].n + top[1].n) / win.length;
    if (win.length >= 8 && share >= 0.45 && top[1].n > 0) tips.push({ key: `days:${norm(what)}`, cat: win[0].t.cat || '', title: `Paling sering ${HARI[top[0].i]} & ${HARI[top[1].i]}`, save: 0, text: `${Math.round(share * 100)}% ${what}-mu terjadi di dua hari itu — dua hari itu yang paling berpengaruh kalau mau dikurangi.` });
    // (ideas on the same spending overlap: the biggest one, not the sum)
    const shown = tips.filter(ok).slice(0, 3), best = Math.max(0, ...shown.map((t) => t.save));
    if (!shown.length) return { kind: 'ok', text: `${kit.Hey(`${what} ±${Math.round(perMonth)}x sebulan (±${ra((sum / days) * 30.44)})`)} — sudah cukup stabil, belum ada ide hemat yang jelas dari catatanmu 👍`, how };
    return { kind: 'ok', text: `${kit.Hey(`${what} ±${Math.round(perMonth)}x sebulan (±${ra((sum / days) * 30.44)})`)}. Ini ${shown.length} ide dari catatanmu sendiri:`, big: best ? `hingga ±${ra(best)}/bulan` : undefined, bigSub: best ? 'dari ide teratas' : undefined, tone: 'good', tips: shown, how };
  }

  /* ---- everything: the 3 biggest chances */
  const flex = all.filter((t) => isFlex(t) && t.date >= base && t.date < today);
  const byKey = new Map<string, Hit[]>();
  for (const t of flex) { const h: Hit = { t, amt: t.amount, items: [] }; const k = itemKey(h); const l = byKey.get(k) || []; l.push(h); byKey.set(k, l); }
  const tips: Tip[] = [];
  for (const [k, l] of byKey) { const t = habitTip(k, l, today, base, days); if (t) tips.push(t); }
  tips.push(...shopTips(lex.docs.filter((d) => d.t.type === 'out' && d.t.date >= base && (q.book === 'all' || (d.t.book || 'pribadi') === q.book)).map((d) => ({ t: d.t, amt: d.t.amount, items: d.t.items || [] })), today));
  tips.push(...subTips(all, kit.rules, today));
  const ch = catChanges(all, today);
  // (a category above usual is not a monthly saving: shown as how much more, and left out of the total)
  for (const c of ch) if (c.cur - c.avg >= Math.max(100_000, c.avg * 0.2)) tips.push({ key: `cat:${c.cat}:${today.slice(0, 7)}`, cat: c.cat, title: `${CATS[c.cat]?.n || c.cat} lagi tinggi`, save: ab(c.cur - c.avg), over: true, ask: `kenapa ${(CATS[c.cat]?.n || c.cat).toLowerCase()} bulan ini naik`, askLabel: 'Kenapa naik?', text: `${Number(today.slice(8)) < 7 ? `30 hari terakhir ${rs(c.cur)}, biasanya ±${ra(c.avg)} per 30 hari` : `Bulan ini ${rs(c.cur)}, biasanya ±${ra(c.avg)} di hari yang sama`} — lebih ±${ra(c.cur - c.avg)}.` });
  // one per thing, the biggest first
  const shown = tips.filter(ok).sort((a, b) => b.save - a.save).filter((t, i, arr) => arr.findIndex((x) => x.key === t.key) === i).slice(0, 3);
  const good = ch.filter((c) => !kit.noTip.includes(c.cat) && c.avg >= 50_000 && c.avg - c.cur >= Math.max(50_000, c.avg * 0.15)).sort((a, b) => (b.avg - b.cur) - (a.avg - a.cur))[0];
  const praise = good ? ` Yang sudah bagus: ${CATS[good.cat]?.n || good.cat} ${Math.round(((good.avg - good.cur) / good.avg) * 100)}% lebih rendah dari biasanya 👍` : '';
  if (!shown.length) return { kind: 'ok', text: `${kit.Hey('dari catatan 3 bulan terakhir, belum ada peluang hemat yang jelas')}${tips.length ? ' (yang lain sudah kamu tandai atau kecualikan)' : ''}.${praise}`, how };
  const monthly = shown.filter((t) => !t.over), total = monthly.reduce((s, t) => s + t.save, 0);
  return { kind: 'ok', text: `${kit.Hey(`ini ${shown.length} peluang hemat terbesar dari catatanmu`)}${total ? `, bisa ±${ra(total)} sebulan` : ''}.${praise}`, big: total ? `±${ra(total)}/bulan` : undefined, bigSub: total ? (monthly.length > 1 ? `kalau ${monthly.length === 3 ? 'ketiganya' : 'semuanya'} dijalankan` : 'kalau dijalankan') : undefined, tone: 'good', tips: shown, how };
}
