// Dwit's AI help (stage 8): a sentence Dwit does not understand can be sent — only with permission, every time — to
// the `dwit-ask` Edge Function, where Gemini rewrites it into up to 3 questions in the patterns below. Dwit then
// answers the first one it can compute (every number still comes from the records on this device) and offers the rest.
// What leaves the device: the sentence, the question before it, and the names of the person's categories and wallets —
// never amounts, balances or transactions. Pure.
import { norm } from './text.ts';
import type { Answer } from './say.ts';
import type { Taught } from './teach.ts';

/** Questions Dwit understands, by kind (the AI's guide; every one is checked by the tests). */
export const AI_EXAMPLES: [string, string[]][] = [
  ['Kapan & berapa kali', ['kapan terakhir beli bakso', 'kapan pertama kali beli bensin', 'berapa kali beli kopi bulan ini', 'tanggal berapa saja beli bensin bulan lalu']],
  ['Habis berapa', ['habis berapa bulan ini', 'habis berapa makan minggu ini', 'pengeluaran kemarin', 'total belanja di indomaret tahun ini', 'pemasukan bulan lalu', 'rata-rata pengeluaran per hari bulan ini']],
  ['Cari & urutkan', ['cari transaksi bakso', 'transaksi di atas 500rb bulan ini', 'transaksi terbesar bulan lalu', 'paling banyak habis buat apa bulan ini', 'paling sering beli apa']],
  ['Bandingkan & harga', ['bulan ini dibanding bulan lalu', 'harga telur naik?', 'harga bensin', 'lebih murah indomaret atau alfamart', 'harga apa saja yang naik']],
  ['Kebiasaan', ['hari apa paling boros', 'jam berapa paling sering jajan', 'habis berapa setelah gajian']],
  ['Dompet & kekayaan', ['saldo bsb', 'saldo semua dompet', 'uang masuk dan keluar bsb bulan ini', 'biaya admin bulan ini', 'kekayaan bersih', 'nilai investasi sekarang']],
  ['Anggaran, target & utang', ['sisa anggaran makan', 'progres target dana darurat', 'sisa utang kredit motor', 'rasio cicilan']],
  ['Sampai gajian', ['cukup nggak sampai gajian', 'aman per hari berapa sampai gajian', 'kalau beli hp 3jt masih cukup sampai gajian', 'biar cukup sampai gajian gimana']],
  ['Kenapa & kalau', ['kenapa bulan ini boros', 'kenapa makan bulan ini naik', 'kalau ngopi cuma 2x seminggu hemat berapa', 'kalau nabung 500rb sebulan kapan dana darurat tercapai']],
  ['Saran', ['gimana biar hemat', 'saran anggaran bulanan']],
  ['Perintah (selalu dengan pratinjau)', ['catat bakso 15rb pakai gopay', 'buka anggaran', 'sisihkan 500rb ke dana darurat', 'hapus yang barusan', 'ubah bakso tadi jadi 20rb']],
];

/** The guide sent to the AI with the question: the patterns, and how to write. */
export function aiGuide(): string {
  return AI_EXAMPLES.map(([k, xs]) => `${k}: ${xs.map((x) => `"${x}"`).join(', ')}`).join('\n')
    + '\nKata waktu yang dipahami: hari ini, kemarin, minggu ini, minggu lalu, bulan ini, bulan lalu, 3 bulan terakhir, tahun ini, nama bulan ("november"), "tanggal 3", "sejak gajian".'
    + '\nJumlah uang ditulis seperti "15rb", "1,5jt", "500rb".';
}

/** A few example questions to show when the AI cannot be used. */
export const aiTry = (n = 3) => [['Habis berapa bulan ini?', 'habis berapa bulan ini'], ['Paling boros buat apa?', 'paling banyak habis buat apa bulan ini'], ['Kapan terakhir beli bensin?', 'kapan terakhir beli bensin'], ['Cukup sampai gajian?', 'cukup nggak sampai gajian']].slice(0, n).map(([label, ask]) => ({ label, ask }));

export interface AiPayload { question: string; prev: string; cats: string[]; wallets: string[] }
const clip = (s: string, n: number) => s.replace(/\s+/g, ' ').trim().slice(0, n);
/** What will be sent (also shown on the permission card): trimmed, names only, without repeats. */
export function aiPayload(question: string, prev: string, cats: string[], wallets: string[]): AiPayload {
  const names = (xs: string[], max: number) => [...new Set(xs.map((x) => clip(x, 40)).filter(Boolean))].slice(0, max);
  const q = clip(question, 300), p = clip(prev, 300);
  return { question: q, prev: p && norm(p) !== norm(q) ? p : '', cats: names(cats, 80), wallets: names(wallets, 30) };
}

const ANSWERED = (a: Answer) => !['unknown', 'chat', 'soon', 'none'].includes(a.kind) || !!a.cmd || !!a.plan;
/**
 * The AI's rewrites → the one Dwit answers (the first it can compute) and the others it can compute too (offered as
 * "Maksudmu …?"). `run` answers a question without side effects.
 */
export function aiPick(options: string[], run: (q: string) => Answer): { best: string | null; others: string[] } {
  const clean = [...new Set(options.map((o) => clip(String(o || ''), 200)).filter(Boolean))].slice(0, 3);
  const ok = clean.filter((o) => { try { return ANSWERED(run(o)); } catch { return false; } });
  return { best: ok[0] || null, others: ok.slice(1) };
}

/** A sentence remembered from an earlier AI translation ("Ingat untuk lain kali") → the question it stands for. */
export function rememberedQ(text: string, taught: Taught[] = []): string | null {
  const n = norm(text);
  return (n && taught.find((t) => t.kind === 'q' && t.word === n)?.to[0]) || null;
}
