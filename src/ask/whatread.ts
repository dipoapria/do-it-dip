// Dwit's what-if questions (stage 5c-1), read from the cleaned sentence: cut a habit to so many times ("kalau ngopi
// cuma 2x seminggu"), stop it ("berhenti jajan sebulan"), cut a part ("kurangi jajan setengah"), swap to a cheaper one
// ("ganti kopi sachet 5rb"), cook instead of buying ("masak sendiri 3x seminggu"), a price change ("harga bensin naik
// 20%", "sewa naik jadi 1,8jt"), an income change ("gaji naik 10%", "nggak dapat bonus"). Pure.
import { parseMoney } from './text.ts';
import type { Query } from './parse.ts';

export type WhatIf = NonNullable<Query['wi']>;
const NUM: Record<string, number> = { sekali: 1, satu: 1, se: 1, dua: 2, tiga: 3, empat: 4, lima: 5, enam: 6, tujuh: 7, delapan: 8, sembilan: 9, sepuluh: 10 };
const num = (s: string) => (/^\d+$/.test(s) ? Number(s) : NUM[s] ?? NaN);
const PER = { hari: 'day', minggu: 'week', bulan: 'month' } as const;

/** "2x seminggu", "dua kali sebulan", "seminggu sekali", "tiap hari", "3x/minggu" → times per day / week / month. */
export function readFreq(n: string): { n: number; per: 'day' | 'week' | 'month' } | null {
  let m = n.match(/\b(\d+|sekali|satu|dua|tiga|empat|lima|enam|tujuh|delapan|sembilan|sepuluh)\s*(?:x|kali)?\s*(?:dalam\s+)?(?:se|per\s*|tiap\s*|setiap\s*|\/\s*)(hari|minggu|bulan)\b/);
  if (m && num(m[1]) >= 0) return { n: num(m[1]), per: PER[m[2] as keyof typeof PER] };
  m = n.match(/\bse(hari|minggu|bulan)\s+(sekali|(\d+|dua|tiga|empat|lima)\s*(?:x|kali))\b/);
  if (m) return { n: m[2] === 'sekali' ? 1 : num(m[3]), per: PER[m[1] as keyof typeof PER] };
  if (/\b(tiap|setiap) hari\b/.test(n)) return { n: 1, per: 'day' };
  return null;
}
const pctIn = (n: string) => { const m = n.match(/\b(\d+(?:[.,]\d+)?)\s*(%|persen)/); return m ? parseFloat(m[1].replace(',', '.')) / 100 : null; };

const MONTHS = ['januari', 'februari', 'maret', 'april', 'mei', 'juni', 'juli', 'agustus', 'september', 'oktober', 'november', 'desember'];
const MON3: Record<string, number> = { jan: 1, feb: 2, mar: 3, apr: 4, mei: 5, jun: 6, jul: 7, agu: 8, agt: 8, ags: 8, sep: 9, okt: 10, nov: 11, des: 12 };
/** "Juni 2027", "juni", "akhir tahun depan", "tahun depan", "akhir tahun", "dalam 18 bulan" → a month (YYYY-MM), from `today`. */
export function readUntil(n: string, today: string): string | null {
  const y = Number(today.slice(0, 4)), m = Number(today.slice(5, 7)), ym = (yy: number, mm: number) => `${yy}-${String(mm).padStart(2, '0')}`;
  const mn = n.match(new RegExp(`\\b(${MONTHS.join('|')}|${Object.keys(MON3).join('|')})\\b(?:\\s+(\\d{4}))?`));
  if (mn) { const k = mn[1], mo = MONTHS.indexOf(k) + 1 || MON3[k.slice(0, 3)] || MON3[k]; const yy = mn[2] ? Number(mn[2]) : mo > m ? y : y + 1; return ym(yy, mo); }
  if (/\bakhir tahun depan\b|\btahun depan\b/.test(n)) return ym(y + 1, 12);
  if (/\bakhir tahun( ini)?\b/.test(n)) return ym(m === 12 ? y + 1 : y, 12);
  const d = n.match(/\bdalam\s+(\d+|se|dua|tiga|empat|lima|enam)\s*(bulan|tahun)\b/);
  if (d) { const k = (num(d[1] === 'se' ? 'se' : d[1]) || 1) * (d[2] === 'tahun' ? 12 : 1), t = new Date(Date.UTC(y, m - 1 + k, 1)); return ym(t.getUTCFullYear(), t.getUTCMonth() + 1); }
  return null;
}
/** Saving toward a goal, or paying a debt: "nabung 1jt/bulan, kapan tercapai?", "nabung 500rb tiap bulan setahun dapat berapa",
 *  "mau tercapai juni 2027 nabung berapa", "sisihkan 2jt sekarang", "cicil 1jt/bulan kapan lunas", "bayar lebih 500rb",
 *  "mau lunas akhir tahun depan cicil berapa", "kubayar 2jt sekarang", "kalau kulunasi sekarang". */
function readPlanIf(n: string, today: string): WhatIf | null {
  const save = /\b(nabung|menabung|tabung|nyisihin|sisihkan|disisihkan|kusisihkan|menyisihkan|celengan|tercapai|terkumpul|kekumpul|target)\b/.test(n);
  const debt = /\b(cicil|nyicil|mencicil|cicilan|lunas|lunasi|melunasi|kulunasi|dilunasi|pelunasan|utang|hutang|kredit|pinjaman)\b/.test(n) || /\bbayar (lebih|sekaligus|sebagian)\b/.test(n) || /\b(kubayar|dibayar|bayar|bayarin)\b.*\b(sekarang|sekaligus|sebagian|hari ini)\b/.test(n);
  if (!save && !debt) return null;
  const rate = n.match(/\b(?:bunga|imbal hasil|return|bunganya)\s+(\d+(?:[.,]\d+)?)\s*(?:%|persen)/);
  // money, without dates, years and percents getting read as amounts
  const clean = n.replace(new RegExp(`\\b(${MONTHS.join('|')}|${Object.keys(MON3).join('|')})\\b(\\s+\\d{4})?`, 'g'), ' ').replace(/\b\d+(?:[.,]\d+)?\s*(%|persen)/g, ' ').replace(/\bdalam\s+\S+\s*(bulan|tahun)\b/g, ' ').replace(/\b\d+\s*(bulan|tahun|x|kali)\b/g, ' ');
  const money = parseMoney(clean)?.value;
  const until = /\b(mau|biar|supaya|agar|pengen|ingin|target)\b.*\b(tercapai|lunas|kelar|selesai)\b|\b(tercapai|lunas)\b\s+(di|pada|bulan|sebelum|akhir|tahun|dalam|juni|[a-z]+ \d{4})/.test(n) ? readUntil(n, today) : null;
  const horizonM = n.match(/\b(se|\d+|dua|tiga|empat|lima|enam)\s*(bulan|tahun)\b/);
  const howMuch = /\b(dapat|dapet|terkumpul|kekumpul|jadi|nambah) berapa\b|\bberapa (dapat|dapet|terkumpul)\b/.test(n);
  const horizon = howMuch ? (horizonM ? (num(horizonM[1] === 'se' ? 'se' : horizonM[1]) || 1) * (horizonM[2] === 'tahun' ? 12 : 1) : 12) : undefined;
  // "tambah 500rb", "bayar lebih 500rb", "lebih 500rb" add to what is paid now ("lebih cepat" does not)
  const add = /\b(tambah|nambah|ekstra|extra)\b/.test(n) || /\bbayar lebih\b|\blebih (rp\s*)?\d/.test(n);
  const perMonth = /\b(per|tiap|setiap|se)\s?bulan\b|\/\s?(bulan|bln)\b|\bbulanan\b/.test(n);
  const lumpW = /\b(sekarang|sekaligus|langsung|sebagian|hari ini)\b/.test(n) && !perMonth;
  const kind = debt && !/\b(nabung|menabung|sisihkan|disisihkan|kusisihkan|tercapai|terkumpul)\b/.test(n) ? 'debt' : 'save';
  const out: WhatIf = { kind, rate: rate ? parseFloat(rate[1].replace(',', '.')) / 100 : undefined };
  if (kind === 'debt' && /\b(lunasi|kulunasi|dilunasi|melunasi|pelunasan)\b/.test(n) && !money) return { ...out, lump: 'all' };
  if (lumpW && money) return { ...out, lump: money };
  if (until && !money) return { ...out, until };
  if (money) return { ...out, amount: money, add: add || undefined, horizon, until: until || undefined };
  return null;
}

/** A what-if question → what changes, or null. `today` places the months said ("juni 2027"). */
export function readWhatIf(n: string, today = new Date().toISOString().slice(0, 10)): WhatIf | null {
  const trig = /\b(kalau|kalo|klo|kl|andai|andaikan|seandainya|misal|misalnya|jika|umpama|gimana kalau|bagaimana kalau)\b/.test(n) || /\bhemat berapa\b/.test(n)
    || (/\b(nabung|menabung|cicil|nyicil|sisihkan|kusisihkan|kubayar|bayar lebih)\b/.test(n) && /\b(kapan|berapa|dapat|dapet|sekarang)\b/.test(n)) || /\b(mau|biar|supaya|agar|pengen) (\w+ )?(tercapai|lunas)\b/.test(n);
  if (!trig) return null;
  const plan = readPlanIf(n, today);
  if (plan) return plan;
  const pct = pctIn(n);
  // a cost said for cooking ("sekali masak 15rb", "biaya masak 20rb")
  const ck = n.match(/\b(?:biaya|sekali|harga)\s+masak(?:nya)?\s+((?:rp\s*)?[\d.,]+\s*(?:rb|ribu|k)?)/) || n.match(/\bmasak\s+(?:sekali\s+)?((?:rp\s*)?[\d.,]+\s*(?:rb|ribu|k))\b/);
  const cook = ck ? parseMoney(ck[1])?.value : undefined;
  // income: "gaji naik 10%", "gaji jadi 9jt", "nggak dapat bonus"
  if (/\b(gaji|gajiku|pemasukan|pemasukanku|penghasilan|penghasilanku|pendapatan|pendapatanku)\b/.test(n) && /\b(naik|turun|jadi|menjadi|dipotong|berkurang|bertambah)\b/.test(n)) {
    const to = n.match(/\b(?:jadi|menjadi)\s+((?:rp\s*)?[\d.,]+\s*(?:rb|ribu|k|jt|juta)?)/), down = /\b(turun|dipotong|berkurang)\b/.test(n);
    const by = !pct ? n.match(/\b(?:naik|turun|dipotong|berkurang|bertambah)\s+((?:rp\s*)?[\d.,]+\s*(?:rb|ribu|k|jt|juta))/) : null;
    if (pct !== null) return { kind: 'income', pct: down ? -pct : pct };
    if (to) { const v = parseMoney(to[1])?.value; if (v) return { kind: 'income', abs: v }; }
    if (by) { const v = parseMoney(by[1])?.value; if (v) return { kind: 'income', by: down ? -v : v }; }
  }
  if (/\b(nggak|ga|gak|tidak|tak|enggak) (dapat|dapet|ada) (bonus|thr|honor)\b/.test(n)) return { kind: 'income', drop: n.match(/\b(bonus|thr|honor)\b/)![1] };
  // a price: "harga bensin naik 20%", "sewa naik jadi 1,8jt", "bensin naik 2rb"
  if (/\b(naik|turun|mahal|murah)\b/.test(n) && (pct !== null || /\b(?:naik|turun)\s+(?:jadi|menjadi)\s+(?:rp\s*)?\d/.test(n))) {
    const to = n.match(/\b(?:jadi|menjadi)\s+((?:rp\s*)?[\d.,]+\s*(?:rb|ribu|k|jt|juta)?)/), down = /\b(turun|murah)\b/.test(n);
    if (pct !== null) return { kind: 'price', pct: down ? -pct : pct };
    if (to) { const v = parseMoney(to[1])?.value; if (v) return { kind: 'price', abs: v }; }
  }
  const freq = readFreq(n);
  // cooking instead of buying
  if (/\bmasak\b/.test(n) && freq) return { kind: 'cook', freq, cook };
  // a cheaper one: "ganti kopi sachet 5rb", "ganti ke warteg 15rb"
  if (/\b(ganti|diganti|pindah)\b/.test(n)) { const m = parseMoney(n); if (m) return { kind: 'swap', price: m.value, freq: freq || undefined }; }
  // a part: "kurangi jajan setengah", "kurangi ngopi 30%", "kurangi ngopi 2x seminggu"
  const cut = /\b(kurangi|kurangin|dikurangi|ngurangin|mengurangi)\b/.test(n);
  if (cut && !/\bjadi\b/.test(n)) {
    if (/\b(setengah|separuh|separo)\b/.test(n)) return { kind: 'part', frac: 0.5 };
    if (/\bsepertiga\b/.test(n)) return { kind: 'part', frac: 1 / 3 };
    if (/\bseperempat\b/.test(n)) return { kind: 'part', frac: 0.25 };
    if (pct !== null) return { kind: 'part', frac: Math.min(1, pct) };
    if (freq) return { kind: 'cut', freq, minus: true };
  }
  // to so many times: "cuma 2x seminggu", "kurangi jadi sekali seminggu", "ngopi 2x seminggu"
  if (freq) return { kind: 'cut', freq };
  // stopping, for a while or for good: "berhenti ngopi", "nggak jajan sebulan", "stop beli kopi"
  if (/\b(berhenti|stop|setop|nggak|ga|gak|tidak|tak|enggak|tanpa|libur|puasa)\b/.test(n)) {
    const d = n.match(/\b(se|\d+|dua|tiga|empat|lima|enam)\s*(minggu|bulan|tahun)\b/);
    const months = d ? (num(d[1] === 'se' ? 'se' : d[1]) || 1) * (d[2] === 'minggu' ? 7 / 30.44 : d[2] === 'tahun' ? 12 : 1) : undefined;
    return { kind: 'stop', months };
  }
  return null;
}
