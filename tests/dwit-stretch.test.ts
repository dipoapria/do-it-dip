// Dwit stage 5d-2: "gimana biar cukup sampai gajian?" (already enough → save the rest; tight; short → per day / week,
// allowance per category, the habits that matter, the reserve; excluded categories untouched) and suggested budgets
// (3-month average rounded up to 50rb, against the budgets set).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ask, makeLex } from '../src/ask/index.ts';
import * as R from './fixtures/runway-data.ts';
import * as Y from './fixtures/why-data.ts';

const renv = (poorer = 0, noTip: string[] = []) => {
  const wallets = R.WALLETS.map((w) => (w.id === 'bsb' ? { ...w, init: w.init - poorer } : w));
  return { today: R.TODAY, lex: makeLex(R.TXS, wallets), book: 'pribadi', books: ['pribadi'], nick: '', wallet: (id: string) => id, bookName: (id: string) => id, walletsFull: wallets, assets: R.ASSETS, debts: R.DEBTS, goals: R.GOALS, budgets: R.BUDGETS, rules: R.RULES, payDay: 0, noTip };
};
const yenv = (budgets: Record<string, number> = Y.BUDGETS) => ({ today: Y.TODAY, lex: makeLex(Y.TXS, Y.WALLETS), book: 'pribadi', books: ['pribadi'], nick: '', wallet: (id: string) => id, bookName: (id: string) => id, walletsFull: Y.WALLETS, budgets });
const A = (q: string, e: ReturnType<typeof renv> | ReturnType<typeof yenv>) => ask(q, e).answer;

test('which questions', () => {
  for (const q of ['gimana biar cukup sampai gajian?', 'tips biar uangku cukup sampai akhir bulan', 'cara supaya duit nyampe gajian']) assert.equal(ask(q, renv()).read.q.rmode, 'stretch', q);
  assert.equal(ask('cukup nggak sampai gajian', renv()).read.q.rmode, 'payday');
  for (const q of ['buatin saran anggaran', 'anggaran makan sebaiknya berapa', 'anggaran transport idealnya berapa']) assert.equal(ask(q, yenv()).read.q.intent, 'budsug', q);
  for (const q of ['sisa anggaran makan', 'kenapa anggaran makan jebol']) assert.notEqual(ask(q, yenv()).read.q.intent, 'budsug', q);
});

test('already enough: say so, and what saving the rest would do', () => {
  assert.equal(A('gimana biar cukup sampai gajian?', renv()).text, 'Sudah cukup kok 👍 Sampai gajian Jumat, 25 Des (20 hari lagi), kalau belanja seperti biasa masih sisa ±4,2jt. Kalau sisa itu ditabung ke Dana darurat, terkumpul 5,2jt dari 10jt — tercapai 12 bulan lebih cepat (Mar 2028).');
  assert.match(A('tips biar uangku cukup sampai akhir bulan', renv()).text, /^Sudah cukup kok 👍 Sampai akhir bulan \(26 hari lagi\).*langsung tercapai 🎉\.$/);
});

test('tight, and short: per day and week, allowances per category, the habits, the reserve', () => {
  assert.equal(A('gimana biar cukup sampai gajian?', renv(4_050_000)).text, 'Masih cukup, tapi pas-pasan: sampai gajian Jumat, 25 Des (20 hari) cuma sisa ±170rb. Biar aman, belanja maksimal ±72rb sehari (±510rb seminggu) — biasanya ±54rb. Yang paling berpengaruh: makan siang cuma 4x seminggu sampai gajian = hemat ±340rb.');
  const s = A('gimana biar cukup sampai gajian?', renv(4_500_000));
  assert.equal(s.text, 'Supaya cukup sampai gajian Jumat, 25 Des (20 hari), belanja maksimal ±49rb sehari (±350rb seminggu) — biasanya ±54rb. Jatah per kategori di bawah; yang paling dipotong Makan & Minum: dari ±970rb jadi ±750rb. Yang paling berpengaruh: makan siang cuma 4x seminggu sampai gajian = hemat ±340rb.');
  assert.equal(s.big, '±49rb/hari'); assert.equal(s.bigSub, 'sampai gajian · ±350rb/minggu');
  assert.deepEqual(s.progress!.map((p) => [p.label, p.sub, p.tone]), [['Makan & Minum', 'jatah ±750rb · biasanya ±970rb', 'warn'], ['Transportasi', 'jatah ±220rb · biasanya ±280rb', 'warn']]);
  assert.deepEqual(s.next![0], { label: 'Hitung makan siang 4x seminggu', ask: 'kalau makan siang cuma 4x seminggu' });
  // an excluded category is not cut; what is still short is said, with the reserve
  const n = A('gimana biar cukup sampai gajian?', renv(4_500_000, ['makan']));
  assert.match(n.text, /yang paling dipotong Transportasi: dari ±280rb jadi nol dulu\. Walau dipotong semua yang boleh, masih kurang ±4rb\. Masih ada 1jt yang disisihkan untuk target Dana darurat dan kas Ajaib 500rb kalau darurat\. \(Makan & Minum nggak kupotong, katamu\.\)$/);
  assert.equal(n.progress![0].sub, 'jatah ±970rb (nggak dipotong)');
  // the bills alone are more than the money
  assert.match(A('gimana biar cukup sampai gajian?', renv(7_000_000)).text, /^Tagihan dan cicilan sampai gajian Jumat, 25 Des saja sudah 1,2jt, lebih dari uangmu .* masih kurang ±1,55jt\./);
});

test('suggested budgets: the 3-month average rounded up, against the budgets set', () => {
  const a = A('buatin saran anggaran', yenv());
  assert.equal(a.text, 'Dari rata-rata 3 bulan, saran anggaran bulananmu: Tempat tinggal 1,5jt, Makan & Minum 800rb, Belanja 500rb, Transportasi 300rb, dan 1 lainnya — total 3,2jt.');
  assert.deepEqual(a.budgetSug, { book: 'pribadi', items: [{ cat: 'rumah', now: 0, avg: 1_500_000, sug: 1_500_000, flag: undefined }, { cat: 'makan', now: 1_200_000, avg: 775_000, sug: 800_000, flag: undefined }, { cat: 'belanja', now: 0, avg: 500_000, sug: 500_000, flag: undefined }, { cat: 'transport', now: 0, avg: 300_000, sug: 300_000, flag: undefined }, { cat: 'hiburan', now: 0, avg: 100_000, sug: 100_000, flag: undefined }] });
  assert.equal(A('anggaran makan sebaiknya berapa', yenv()).text, 'Saran anggaran Makan & Minum: 800rb sebulan — rata-rata 3 bulan terakhir 775rb, dibulatkan ke atas. Anggaranmu sekarang 1,2jt sudah pas dengan kebiasaanmu.');
  assert.match(A('anggaran makan sebaiknya berapa', yenv({ makan: 500_000 })).text, /Anggaranmu sekarang 500rb terlalu ketat: kebiasaanmu selalu di atasnya\.$/);
  assert.match(A('anggaran makan sebaiknya berapa', yenv({ makan: 2_000_000 })).text, /Anggaranmu sekarang 2jt cukup longgar: biasanya cuma terpakai 39%\.$/);
  assert.match(A('buatin saran anggaran', yenv({ makan: 500_000 })).text, /Terlalu ketat sekarang: Makan & Minum \(500rb, biasanya 775rb\)\./);
});
