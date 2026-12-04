// Dwit stage 5b-2: where the money went (since payday, a cash-flow waterfall), why the balance is low (against the same
// date last month), why income went down (per source), why net worth went down (the saved monthly record, or an
// estimate), why investments are down (per asset), and the monthly net worth record itself.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ask, makeLex, worthAt, type AskEnv } from '../src/ask/index.ts';
import { ASSETS, DEBTS, GOALS, TODAY, TXS, WALLETS } from './fixtures/money-data.ts';

const mkEnv = (o: { today?: string; snaps?: AskEnv['snaps'] } = {}): AskEnv => {
  const today = o.today || TODAY, txs = TXS.filter((t) => t.date <= today);
  return { today, lex: makeLex(txs, WALLETS), book: 'pribadi', books: ['pribadi'], nick: '', wallet: (id: string) => id, bookName: (id: string) => id, walletsFull: WALLETS, assets: ASSETS, debts: DEBTS, goals: GOALS, budgets: {}, snaps: o.snaps || {} };
};
const env = mkEnv();
const A = (q: string, e = env) => ask(q, e).answer;
const W = (q: string) => ask(q, env).read.q.why;

test('which money question is asked', () => {
  for (const q of ['uangku habis ke mana aja?', 'gajiku habis buat apa aja', 'kemana aja uangku', 'uang bulan lalu ke mana aja']) assert.equal(W(q), 'where', q);
  for (const q of ['kenapa saldoku tinggal segini?', 'kok uangku tinggal sedikit', 'kenapa saldo turun']) assert.equal(W(q), 'balance', q);
  for (const q of ['kenapa pemasukan turun?', 'kenapa gaji turun', 'kok penghasilanku berkurang']) assert.equal(W(q), 'income', q);
  for (const q of ['kenapa kekayaanku turun?', 'kok harta bersihku berkurang']) assert.equal(W(q), 'worth', q);
  for (const q of ['kenapa investasiku rugi?', 'kok saham bbca turun', 'kenapa portofolio merah']) assert.equal(W(q), 'invest', q);
  // still the spending "kenapa"
  assert.equal(W('kenapa bulan ini boros'), 'spend');
});

test('where the money went since payday: the waterfall, moved not lost, money set aside', () => {
  const a = A('uangku habis ke mana aja?');
  assert.equal(a.text, 'Sejak gajian 25 Nov (11 hari), uang masuk 8jt dan keluar 4,65jt (58% dari yang masuk): dipindah ke investasi 2jt (pindah, bukan hilang), Tempat tinggal 1,5jt (sewa kos), Makan & Minum 550rb, bayar utang 500rb, lainnya 100rb. Saldo dompet harian dari 9,05jt jadi 12,4jt. Dari situ, 1jt sudah disisihkan untuk target Dana darurat (masih di dompet).');
  assert.deepEqual(a.fall, { from: { label: 'Sebelum gajian', v: 9_050_000 }, steps: [{ label: 'Gaji', v: 8_000_000 }, { label: 'Ke investasi', v: -2_000_000 }, { label: 'Tempat tinggal', v: -1_500_000 }, { label: 'Makan & Minum', v: -550_000 }, { label: 'Bayar utang', v: -500_000 }, { label: 'Transportasi', v: -100_000 }], to: { label: 'Sekarang', v: 12_400_000 }, good: 'up' });
  assert.equal(a.rows![0].amt, 2_000_000);
  // a period said
  assert.match(A('uang bulan lalu ke mana aja').text, /^Bulan lalu \(1–30 Nov\), uang masuk 8,75jt dan keluar 9jt \(103% dari yang masuk\): Belanja 3jt \(beli hp baru\), dipindah ke investasi 2jt/);
});

test('why the balance is low: against the same date last month', () => {
  const a = A('kenapa saldoku tinggal segini?');
  assert.equal(a.text, 'Saldo dompet harianmu sekarang 12,4jt, tanggal 5 Nov 12,55jt — turun 150rb. Dalam sebulan itu uang masuk 8,75jt tapi keluar 8,9jt: Belanja 3jt (beli hp baru), dipindah ke investasi 2jt (pindah, bukan hilang), Makan & Minum 1,5jt, Tempat tinggal 1,5jt (sewa kos), lainnya 900rb. Tanpa uang yang dipindah ke investasi (2jt), saldomu malah naik 1,85jt. Dari situ, 1jt sudah disisihkan untuk target Dana darurat (masih di dompet).');
  assert.equal(a.big, '−150rb'); assert.equal(a.fall!.from.label, '5 Nov');
  // a month with no salary in it yet: said
  assert.match(A('kenapa saldoku tinggal segini', mkEnv({ today: '2026-11-23' })).text, /Gaji belum masuk lagi sejak 23 Okt\./);
});

test('why income went down: last full month against the one before, per source', () => {
  const a = A('kenapa pemasukan turun?');
  assert.equal(a.text, 'Pemasukan November 8,75jt, Oktober 11,5jt — turun 2,75jt (−24%). Yang turun: **Bonus & Honor −2,75jt** — Bonus nggak ada lagi (−2jt) dan Honor lebih jarang (1x vs 2x, −750rb).');
  assert.equal(a.fall!.good, 'up'); assert.equal(a.tone, 'bad');
  assert.equal(A('kenapa gaji turun').text, 'Gaji November 8jt, Oktober 8jt — sama persis.');
  assert.equal(A('kenapa pemasukan bulan ini turun?').text, 'Bulan ini (1–5 Des) dan 1–5 Nov belum ada pemasukan. Gaji biasanya masuk tanggal 25, jadi belum kelihatan.');
});

test('why net worth went down: an estimate first, the saved record when there is one', () => {
  const est = A('kenapa kekayaanku turun?');
  assert.equal(est.text, 'Kekayaan bersihmu sekarang 22,84jt, akhir November 22,95jt — turun 110rb. Penyebabnya: pengeluaran 250rb (belum ada pemasukan sejak 30 Nov); nilai investasi naik 140rb (Emas Antam +500rb, BBCA −360rb). Nilai investasi akhir November kuhitung dari modalnya karena harga waktu itu nggak tersimpan; mulai sekarang kekayaanmu kucatat tiap bulan, jadi bulan depan perbandingannya persis.');
  assert.match(A('kenapa kekayaanku naik?').text, /^Sebenarnya nggak naik: kekayaan bersihmu sekarang 22,84jt/);
  // the record saved when the app was opened on 30 Nov (prices then: BBCA 9.400, gold 1,38jt)
  const then = ASSETS.map((x) => ({ ...x, price: x.id === 'bbca' ? 9_400 : 1_380_000 }));
  const w = worthAt(TXS.filter((t) => t.date <= '2026-11-30'), WALLETS, then, DEBTS, null);
  const snaps = { '2026-11': { d: '2026-11-30', cash: w.cash, rdn: w.rdn, inv: w.inv, recv: w.recv, owed: w.owed, a: w.a } };
  const a = A('kenapa kekayaanku turun?', mkEnv({ snaps }));
  assert.equal(a.text, 'Kekayaan bersihmu sekarang 22,84jt, catatan 30 Nov 23,13jt — turun 290rb. Penyebabnya: pengeluaran 250rb (belum ada pemasukan sejak 30 Nov); nilai investasi turun 40rb (BBCA −140rb, Emas Antam +100rb).');
  assert.deepEqual(a.fall!.steps, [{ label: 'Pengeluaran', v: -250_000 }, { label: 'Investasi turun', v: -40_000 }]);
  // paying the loan on 1 Dec changes nothing: less money, and less owed
  assert.match(a.how!.join(' '), /Bayar utang dan menerima piutang nggak mengubah kekayaan/);
});

test('why investments are down: per asset, against cost, information only', () => {
  const a = A('kenapa investasiku rugi?');
  assert.equal(a.text, 'Secara total investasimu nggak rugi: untung 140rb dari modal (nilai 13,44jt, modal 13,3jt; harga per 4 Des). Yang paling turun: BBCA −360rb (−5,3%). Yang naik: Emas Antam +500rb (+7,7%). Ini informasi, bukan saran beli atau jual.');
  assert.deepEqual(a.holdings!.map((h) => h.name), ['Bank Central Asia', 'Emas Antam']);
});

test('the monthly net worth record: now with stored prices, a past day at cost', () => {
  const now = worthAt(TXS, WALLETS, ASSETS, DEBTS, null);
  assert.deepEqual({ ...now, a: undefined }, { d: '', cash: 12_400_000, rdn: 0, inv: 13_440_000, recv: 0, owed: 3_000_000, a: undefined, est: false });
  assert.deepEqual(now.a, { bbca: 6_440_000, emas: 7_000_000 });
  const past = worthAt(TXS, WALLETS, ASSETS, DEBTS, '2026-11-30');
  assert.deepEqual([past.inv, past.owed, past.est], [13_300_000, 3_500_000, true]);
});
