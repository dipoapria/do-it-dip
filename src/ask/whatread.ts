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

/** A what-if question → what changes, or null. */
export function readWhatIf(n: string): WhatIf | null {
  const trig = /\b(kalau|kalo|klo|kl|andai|andaikan|seandainya|misal|misalnya|jika|umpama|gimana kalau|bagaimana kalau)\b/.test(n) || /\bhemat berapa\b/.test(n);
  if (!trig) return null;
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
