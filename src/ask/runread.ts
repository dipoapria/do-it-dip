// Dwit's runway questions (stage 5a), read from the cleaned sentence before anything else: enough until payday / the
// end of the month / a date, how many days the money lasts, safe per day, a purchase or a new instalment, when payday
// is, and a payday said. Kept apart from the answers so the question reader needs nothing heavy. Pure.
import { parseMoney, STOP } from './text.ts';
import type { Query } from './parse.ts';

type RQ = Pick<Query, 'rmode' | 'until' | 'cost' | 'costWhat' | 'tenor' | 'payDay'>;

/** The amount in a sentence: one said with ribu / rb / juta / jt / Rp first ("iphone 15 seharga 15jt" → 15jt). */
function moneyIn(n: string): { value: number; start: number } | null {
  const re = /(?:rp\.?\s*)?\d+(?:[.,]\d+)*\s*(?:ribu|rb|rbu|k|juta|jt|jeti)?(?![a-z0-9])/g;
  let best: { value: number; start: number; sure: boolean } | null = null;
  for (const m of n.matchAll(re)) {
    const p = parseMoney(m[0]);
    if (!p) continue;
    // a number followed by kali / bulan / hari… is not money
    if (/^\s*(?:x|kali|hari|minggu|bulan|bln|tahun|thn|porsi|pcs|kg|gram|liter|orang|buah)\b/.test(n.slice((m.index || 0) + m[0].length))) continue;
    const sure = /(ribu|rb|rbu|k|juta|jt|jeti)\s*$|^rp/.test(m[0].trim());
    if (!best || (sure && !best.sure) || (sure === best.sure && p.value > best.value)) best = { value: p.value, start: m.index || 0, sure };
  }
  return best ? { value: best.value, start: best.start } : parseMoney(n);
}

/**
 * A runway question → what is asked, or null. "cukup nggak sampai gajian?", "uangku cukup sampai akhir bulan?",
 * "cukup sampai tanggal 20?", "uangku tahan berapa hari?", "sehari boleh habis berapa?", "kalau beli sepatu 500rb masih
 * aman?", "aman nggak ambil cicilan hp 500rb/bulan?", "kapan gajian?", "gajianku tanggal 28".
 */
export function readRunway(n: string): RQ | null {
  // a payday said: "gajianku tanggal 28", "aku gajian tiap tanggal 25", "gajian tiap akhir bulan"
  if (!/\b(kapan|berapa|apa|cukup|habis|terakhir|kemarin|lalu|beli|kalau)\b/.test(n)) {
    const m = n.match(/^(?:aku |saya |gue |gw )?(?:gajian(?:ku| saya| aku)?|gajiku|gaji(?:ku| saya| aku)? (?:masuk|turun|cair)|tanggal gajian(?:ku| saya| aku)?)\s+(?:itu |adalah |biasanya |selalu |tuh )*(?:tiap |setiap )?(?:(?:tanggal |tgl ?)?(\d{1,2})|(akhir bulan))(?: (?:ya|aja|saja|kok|dong|nih))*$/);
    if (m) { const d = m[2] ? 31 : Number(m[1]); if (d >= 1 && d <= 31) return { rmode: 'setpay', payDay: d }; }
  }
  // the next payday: "kapan gajian?", "gajian berapa hari lagi?", "tanggal berapa gajian?"
  if ((/\b(kapan|tanggal berapa|tgl berapa) (aku |saya |gue )?(gajian|gaji masuk|gajinya masuk)\b/.test(n) && !/\b(terakhir|lalu|kemarin|kemaren|sebelumnya|pertama|bulan ini|bulan lalu)\b/.test(n))
    || /\bgajian(nya)? (masih )?berapa hari lagi\b|\bberapa hari lagi (aku |saya )?gajian\b/.test(n)) return { rmode: 'when' };
  if (/\b(anggaran|budget|bujet)\b/.test(n)) return null;
  // a purchase or a new instalment: "kalau beli sepatu 500rb masih aman?", "aman nggak ambil cicilan hp 500rb/bulan?"
  const buyM = n.match(/\b(beli|membeli|bayar|ambil|ngambil|nambah|tambah|checkout|co|order|pesan|booking|sewa)\b/);
  const fitW = /\b(aman|cukup|mampu|sanggup|bisa|boleh|kuat|oke|ok|masuk|bahaya|berat)\b/.test(n);
  const creditW = /\b(cicil|cicilan|nyicil|kredit|paylater|angsuran)\b/.test(n);
  if ((buyM || creditW) && fitW && !/\b(kapan|terakhir|berapa kali|sisa|lunas)\b/.test(n)) {
    const amt = moneyIn(n);
    if (amt) {
      const credit = creditW || /\/ ?(bulan|bln)\b|\b(per|tiap|setiap) ?(bulan|bln)\b|\bsebulan\b|\bbulanan\b/.test(n);
      const tn = n.match(/\b(\d{1,2}) ?(?:bulan|bln|x|kali)\b/);
      const at = buyM ? (buyM.index || 0) + buyM[0].length : 0;
      const what = (amt.start > at ? n.slice(at, amt.start) : '').replace(/\b(cicilan|kredit|seharga|harga|harganya|rp|yang|sebuah|satu|baru|dengan|pakai|pake|nyicil|cicil|paylater|angsuran)\b/g, ' ')
        .split(' ').filter((w) => w && !STOP.has(w) && !/^[\d.,/]+$/.test(w)).join(' ');
      return { rmode: credit ? 'credit' : 'afford', cost: amt.value, costWhat: what || undefined, tenor: credit && tn ? Number(tn[1]) : undefined };
    }
  }
  const until = n.match(/\b(?:sampai|sampe|ampe|hingga|nyampe|nyampai|sebelum) (?:hari )?(gajian|akhir bulan|(?:tanggal|tgl) ?(\d{1,2}))\b/);
  const target = (): RQ => (!until || until[1] === 'gajian' ? {} : until[1] === 'akhir bulan' ? { until: 'eom' } : { until: Number(until[2]) });
  // "uangku tahan berapa hari?", "kapan uangku habis?"
  if (/\b(tahan|cukup|bertahan|kuat|awet) (berapa|brp) (hari|lama)\b/.test(n) || /\bberapa (hari|lama) lagi (uang|duit|saldo)/.test(n)
    || /\b(uang|duit|saldo)(ku|nya| saya| aku)? (bakal |akan )?(habis|abis) (kapan|tanggal berapa)\b/.test(n) || /\bkapan (uang|duit|saldo)(ku|nya| saya| aku)? (bakal |akan )?(habis|abis)\b/.test(n)) return { rmode: 'days' };
  // "sehari boleh habis berapa sampai gajian?", "jatah harian", "batas aman per hari"
  if (/\b(sehari|per hari|perhari|tiap hari|harian)\b/.test(n) && /\b(boleh|aman|jatah|batas|maksimal|maks|max)\b/.test(n) && !/\b(rata-rata|biasanya|kemarin|lalu|terakhir)\b/.test(n)) {
    const t = target();
    return { rmode: 'perday', ...t };
  }
  const hold = /\b(cukup|bertahan|tahan|aman|kuat|nyampe|nyampai)\b/.test(n);
  const money = /\b(uang|duit|saldo|dana)(ku|nya| saya| aku)?\b/.test(n);
  // "gimana biar cukup sampai gajian?": how to make it last (stage 5d-2)
  if (hold && (until || money) && /\b(gimana|bagaimana|cara|tips|saran|sarannya|biar|supaya|agar|ide)\b/.test(n)) return { rmode: 'stretch', ...target() };
  if (hold && (until || money)) { const t = target(); return { rmode: t.until ? 'until' : 'payday', ...t }; }
  return null;
}
