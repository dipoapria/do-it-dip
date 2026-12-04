// Dwit stage 3d: budgets (left, safe per day, pace and forecast), savings goals (pace and deadline), debts and money
// lent (left, paid, payoff, due date), and the instalment ratio.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ask, makeLex } from '../src/ask/index.ts';
import { BUDGETS, DEBTS, GOALS, TODAY, TXS, WALLETS } from './fixtures/plan-data.ts';

const lex = makeLex(TXS, WALLETS);
const env = { today: TODAY, lex, book: 'pribadi', books: ['pribadi'], nick: '', wallet: (id: string) => id, bookName: (id: string) => id, walletsFull: WALLETS, recon: {}, reconLog: [], assets: [], debts: DEBTS, goals: GOALS, budgets: BUDGETS };
const A = (q: string) => ask(q, env).answer;
const Q = (q: string) => ask(q, env).read.q;

test('one budget: left, safe per day, the pace and where it ends up', () => {
  for (const q of ['sisa anggaran makan', 'budget makan sisa berapa', 'anggaran makan masih aman?']) {
    assert.equal(Q(q).pmode, 'budget', q);
    assert.match(A(q).text, /Sisa anggaran Makan & Minum 450rb dari 1,5jt \(terpakai 70%\), aman dipakai 26,47rb sehari sampai akhir bulan\. Lajunya lebih cepat dari waktu: sudah 70% padahal bulan baru jalan 48%; kalau begini terus akhir bulan sekitar 2,17jt, lewat 670rb\./, q);
  }
  assert.match(A('anggaran transport').text, /^Anggaran Transportasi sudah lewat 50rb: terpakai 650rb dari 600rb \(108%\)\./);
  assert.match(A('budget hiburan sisa berapa').text, /Sisa anggaran Hiburan 160rb.*Masih sesuai laju/);
  assert.match(A('anggaran jajan masih aman?').text, /^Jajan ikut anggaran Makan & Minum\./);
  assert.equal(A('anggaran transport').progress?.[0].tone, 'over');
});

test('all budgets: only the ones to look at, then the total', () => {
  for (const q of ['aman nggak bulan ini', 'sisa anggaran', 'anggaranku gimana']) {
    assert.equal(Q(q).pmode, 'budgets', q);
    assert.match(A(q).text, /^Bulan ini 2 anggaran perlu dilihat: Transportasi sudah lewat 50rb \(108%\); Makan & Minum terlalu cepat \(70% padahal bulan baru jalan 48%\)\. 2 lainnya aman\. Total sisa anggaran 1,26jt dari 3,3jt, aman 74,12rb sehari\./, q);
  }
  assert.deepEqual(A('aman nggak bulan ini').progress?.map((p) => p.tone), ['over', 'warn', 'ok', 'ok']);
});

test('savings goals: pace of the last 3 months and what the deadline needs', () => {
  assert.match(A('dana darurat kapan tercapai').text, /^Dana darurat terkumpul 7jt dari 18jt \(39%\), kurang 11jt\. Dengan laju 3 bulan terakhir \(1,33jt\/bulan\) tercapai sekitar Sep 2027\. Tenggat 30 Jun 2027: perlu 1,57jt\/bulan biar tepat waktu — lebih cepat dari laju sekarang\./);
  assert.match(A('target liburan bali sudah berapa persen').text, /Liburan Bali terkumpul 1jt dari 5jt \(20%\).*tercapai sekitar Des 2027/);
  assert.match(A('target tabunganku').text, /^Kamu punya 2 target: Dana darurat 39% \(kurang 11jt\), Liburan Bali 20% \(kurang 4jt\)\./);
});

test('debts and money lent, and the instalment ratio', () => {
  for (const q of ['kredit motor kapan lunas', 'sisa utang kredit motor', 'utangku berapa saja']) {
    assert.match(A(q).text, /^Sisa utang Kredit motor 4jt dari 6jt \(sudah dibayar 2jt, 4x\)\. Cicilan 500rb\/bulan → lunas sekitar Agu 2027 \(8 bulan lagi\)\. Jatuh tempo 1 Jun 2027 — perlu 667rb\/bulan biar tepat waktu\./, q);
  }
  assert.match(A('siapa yang masih utang ke aku').text, /^Budi masih utang ke kamu 500rb dari 500rb \(belum ada pengembalian\)\./);
  assert.match(A('utang ke ani').text, /sudah lunas/);
  assert.match(A('cicilanku aman nggak').text, /^Cicilanmu 500rb\/bulan = 6% dari pemasukan rata-rata 3 bulan \(8jt\) — masih di bawah batas aman 30%\./);
  // not plan questions
  assert.equal(Q('kapan terakhir bayar cicilan motor').intent, 'last');
  assert.equal(Q('habis berapa buat makan bulan ini').intent, 'sum');
  assert.equal(Q('berapa harga bakso pak budi').intent, 'price');
});
