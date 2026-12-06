// Dwit stage 6a-2: plan commands — set aside / take back goal money, a new goal, change or clear a budget, pay a
// debt, a loan paid back, a new debt or money lent; each a preview the app saves after [Simpan].
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ask, makeLex } from '../src/ask/index.ts';
import { readPlanCmd } from '../src/ask/plancmd.ts';
import * as R from './fixtures/runway-data.ts';

const debts = [...R.DEBTS, { id: 'd2', kind: 'piutang' as const, name: 'Budi', amount: 500_000, date: '2026-11-01', due: '', monthly: 0, wallet: 'tunai', note: '', createdAt: 0 }];
const mk = (poorer = 0) => {
  const wallets = R.WALLETS.map((w) => (w.id === 'bsb' ? { ...w, init: w.init - poorer } : w));
  return { today: R.TODAY, lex: makeLex(R.TXS, wallets), book: 'pribadi', books: ['pribadi'], nick: '', wallet: (id: string) => id, bookName: (id: string) => id, walletsFull: wallets, assets: R.ASSETS, debts, goals: R.GOALS, budgets: R.BUDGETS, rules: R.RULES };
};
const env = mk();
const A = (q: string, e = env) => ask(q, e).answer;
const rows = (q: string, e = env) => A(q, e).plan!.rows.map(([k, v]) => `${k}: ${v}`);

test('reading plan commands', () => {
  const D = debts.map((d) => ({ name: d.name, kind: d.kind }));
  assert.deepEqual(readPlanCmd('sisihkan 500 ribu ke dana darurat', D), { op: 'goalIn', amount: 500_000, name: 'dana darurat' });
  assert.deepEqual(readPlanCmd('ambil 200 ribu dari liburan', D), { op: 'goalOut', amount: 200_000, name: 'liburan' });
  assert.deepEqual(readPlanCmd('buat target liburan 5 juta sampai juni 2027', D), { op: 'goalNew', name: 'liburan', amount: 5_000_000, rest: 'sampai juni 2027' });
  assert.deepEqual(readPlanCmd('ubah anggaran makan jadi 1 juta', D), { op: 'budgetSet', name: 'makan', amount: 1_000_000 });
  assert.deepEqual(readPlanCmd('hapus anggaran hiburan', D), { op: 'budgetDel', name: 'hiburan' });
  assert.equal(readPlanCmd('bayar cicilan motor 500 ribu pakai bsb', D)?.op, 'debtPay');
  assert.equal(readPlanCmd('budi bayar 200 ribu', D)?.op, 'debtIn');
  assert.deepEqual(readPlanCmd('andi pinjam 300 ribu dari aku', D), { op: 'debtNew', kind: 'piutang', name: 'andi', amount: 300_000, rest: '' });
  // not plan commands: a purchase, questions
  for (const q of ['bayar listrik 300 ribu', 'bayar cicilan motor 1 juta/bulan kapan lunas', 'kalau sekarang kusisihkan 2 juta ke dana darurat']) assert.equal(readPlanCmd(q, D), null, q);
});

test('goals: set aside (with the free-money warning), take back, a new goal', () => {
  assert.equal(A('sisihkan 500rb ke dana darurat').text, 'Sisihkan 500rb ke Dana darurat — cek dulu ya:');
  assert.deepEqual(rows('sisihkan 500rb ke dana darurat'), ['Target: Dana darurat', 'Disisihkan: 500rb', 'Jadi terkumpul: 1,5jt dari 10jt (15%)']);
  assert.deepEqual(A('sisihkan 500rb ke dana darurat').plan!.payload, { op: 'goalIn', goalId: 'g1', amount: 500_000 });
  assert.equal(A('sisihkan 500rb ke dana darurat', mk(6_500_000)).plan!.warn, 'Uang bebas (yang belum disisihkan) sekarang cuma ±128rb. Kalau tetap disisihkan, sampai gajian kurang ±2,78jt. Tetap bisa disimpan.');
  assert.deepEqual(rows('ambil 200rb dari dana darurat'), ['Target: Dana darurat', 'Diambil: 200rb', 'Jadi terkumpul: 800rb dari 10jt']);
  assert.match(A('sisihkan 500rb ke liburan').text, /^Aku belum nemu target “liburan”\. Target yang ada: Dana darurat\.$/);
  assert.deepEqual(rows('buat target liburan 5jt sampai juni 2027'), ['Nama: Liburan', 'Jumlah target: 5jt', 'Tenggat: Juni 2027', 'Perlu disisihkan: ±834rb/bulan']);
  assert.deepEqual(A('buat target liburan 5jt sampai juni 2027').plan!.payload, { op: 'goalNew', name: 'Liburan', amount: 5_000_000, deadline: '2027-06-30', icon: 'plane' });
  assert.equal(A('tambah target laptop baru 12jt').plan!.payload.icon, 'laptop');
});

test('budgets: change and clear', () => {
  assert.deepEqual(rows('ubah anggaran makan jadi 1jt'), ['Kategori: Makan & Minum', 'Sekarang: 1,5jt sebulan', 'Jadi: 1jt sebulan', 'Terpakai bulan ini: 180rb']);
  assert.deepEqual(A('anggaran transport jadi 400rb').plan!.payload, { op: 'budget', cat: 'transport', amount: 400_000, book: 'pribadi' });
  assert.equal(A('ubah anggaran makan jadi 100rb').plan!.warn, 'Bulan ini sudah terpakai 180rb — langsung lewat 80rb.');
  assert.deepEqual(rows('hapus anggaran makan'), ['Kategori: Makan & Minum', 'Sekarang: 1,5jt sebulan', 'Jadi: tanpa batas']);
  assert.equal(A('hapus anggaran hiburan').text, 'Anggaran Hiburan memang belum ada.');
});

test('debts: pay (the usual wallet), pay it all, a loan coming back, new ones', () => {
  assert.deepEqual(rows('bayar cicilan motor 500rb'), ['Utang: Kredit motor', 'Bayar: 500rb', 'Dari dompet: BSB (seperti biasa)', 'Sisa setelah ini: 3jt', 'Tanggal: 5 Des']);
  assert.deepEqual(rows('bayar cicilan motor'), rows('bayar cicilan motor 500rb'), 'no amount = the monthly instalment');
  assert.deepEqual(A('lunasi utang kredit motor pakai tunai').plan!.payload, { op: 'debtPay', debtId: 'd1', amount: 3_500_000, wallet: 'tunai' });
  assert.deepEqual(rows('budi bayar 200rb'), ['Piutang: Budi', 'Diterima: 200rb', 'Masuk ke: BSB (dompet utama)', 'Sisa setelah ini: 300rb', 'Tanggal: 5 Des']);
  assert.deepEqual(A('pinjam 1jt dari andi masuk bsb').plan!.payload, { op: 'debtNew', kind: 'utang', name: 'Andi', amount: 1_000_000, wallet: 'bsb' });
  const ask1 = A('pinjam 1jt dari andi');
  assert.equal(ask1.text, 'Uang 1jt dari Andi masuk ke dompet mana?');
  assert.deepEqual(ask1.next!.map((c) => c.ask), ['pinjam 1jt dari andi masuk bsb', 'pinjam 1jt dari andi masuk tunai', 'pinjam 1jt dari andi tanpa uang masuk']);
  assert.deepEqual(A('pinjam 1jt dari andi tanpa uang masuk').plan!.payload, { op: 'debtNew', kind: 'utang', name: 'Andi', amount: 1_000_000, wallet: '' });
  assert.deepEqual(A('andi pinjam 300rb dari aku dari tunai').plan!.payload, { op: 'debtNew', kind: 'piutang', name: 'Andi', amount: 300_000, wallet: 'tunai' });
});

test('setting aside more than is missing is capped, and said', () => {
  const a = A('sisihkan 20jt ke dana darurat', mk(-30_000_000));
  assert.deepEqual(a.plan!.payload, { op: 'goalIn', goalId: 'g1', amount: 9_000_000 });
  assert.equal(a.plan!.warn, 'Kurangnya cuma 9jt, jadi yang disisihkan 9jt.');
  assert.match(a.plan!.rows[2][1], /10jt dari 10jt — tercapai 🎉/);
});
