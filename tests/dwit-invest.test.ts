// Dwit stage 3c: investments (value, gain in full, income, maturity, last buys) and net worth. Information only.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ask, makeLex } from '../src/ask/index.ts';
import { assetsIn } from '../src/ask/assets.ts';
import { ASSETS, DEBTS, TODAY, TXS, WALLETS } from './fixtures/invest-data.ts';

const lex = makeLex(TXS, WALLETS);
const env = { today: TODAY, lex, book: 'pribadi', books: ['pribadi'], nick: '', wallet: (id: string) => WALLETS.find((w) => w.id === id)?.name || id, bookName: (id: string) => id, walletsFull: WALLETS, recon: {}, reconLog: [], assets: ASSETS, debts: DEBTS };
const A = (q: string) => ask(q, env).answer;
const Q = (q: string) => ask(q, env).read.q;

test('which assets a question is about: ticker, name, type, or all', () => {
  assert.deepEqual(assetsIn('bbca untung berapa', ASSETS).list.map((a) => a.id), ['bbca']);
  assert.deepEqual(assetsIn('deposito bsb jatuh tempo', ASSETS).list.map((a) => a.id), ['depo']);
  assert.deepEqual(assetsIn('saham aku berapa', ASSETS).list.map((a) => a.id), ['bbca', 'tlkm']);
  assert.equal(assetsIn('nilai investasiku', ASSETS).list.length, 6);
});

test('value from the stored prices, with their date; old prices are pointed out', () => {
  for (const q of ['nilai investasiku berapa', 'portofolioku berapa', 'total investasi sekarang']) {
    assert.equal(Q(q).imode, 'value', q);
    const t = A(q).text;
    assert.match(t, /^Nilai investasimu 22,49jt \(harga per 3 Des\): Deposito 10jt, Obligasi \/ SBN 5jt, Saham 3,66jt, Emas 2,8jt, Reksadana 1,03jt\. Modal 22,07jt, untung 429,1rb \(\+1,9%\)\./, q);
    assert.match(t, /Kas di sekuritas 1,37jt belum dihitung di sini\. Harga TLKM \(20 Nov\) sudah lebih dari seminggu nggak diperbarui\./, q);
  }
  assert.match(A('saham aku berapa').text, /^Nilai saham 3,66jt.*BBCA 2,85jt, TLKM 810rb/);
  const e = A('emasku sekarang berapa');
  assert.match(e.text, /^Nilai emas 2,8jt \(harga per 2 Des\)\. Modal 2,5jt, untung 300rb \(\+12%\)\.$/);
  assert.equal(e.holdings?.[0].id, 'emas');
});

test('gain in full: not yet sold, sold, income received', () => {
  assert.match(A('investasiku untung berapa').text, /^Investasimu untung 691,4rb total \(harga per 3 Des\): yang belum dijual untung 429,1rb \(\+1,9%\), yang sudah dijual rugi 62,7rb, hasil diterima \(dividen\/kupon\/bunga\) 325rb\./);
  assert.match(A('bbca untung berapa').text, /^BCA untung 321,1rb total.*untung 246,1rb \(\+9,5%\), hasil diterima .* 75rb/);
  const t = A('saham telkom rugi nggak');
  assert.match(t.text, /^Telkom rugi 214,1rb total.*rugi 151,4rb \(−15,8%\), yang sudah dijual rugi 62,7rb/);
  assert.equal(t.tone, 'bad');
});

test('income, maturity, last buys, net worth', () => {
  assert.match(A('dividen tahun ini berapa').text, /^Tahun ini kamu terima 325rb dari investasi: Deposito BSB 6 bulan bunga 218,8rb, BCA dividen 75rb, ORI025 kupon 31,25rb\./);
  assert.match(A('deposito jatuh tempo kapan').text, /Deposito BSB 6 bulan 12 Jan 2027 \(40 hari lagi, 10jt\)/);
  assert.match(A('kapan terakhir beli bbca').text, /^Terakhir beli BCA 15 Sep: 1 lot 901,4rb/);
  assert.match(A('berapa kali beli saham bbca').text, /BCA sudah kamu beli 2x, total 2,6jt/);
  for (const q of ['kekayaan bersihku berapa', 'net worth aku berapa', 'total harta bersih']) {
    assert.equal(Q(q).imode, 'networth', q);
    assert.match(A(q).text, /^Kekayaan bersihmu 25,19jt: uang di dompet 6,83jt, investasi 23,87jt \(termasuk kas sekuritas 1,37jt\), piutang 500rb, dikurangi utang 6jt\./, q);
  }
});

test('no buy or sell advice; budgets, goals and debts go to their own answers', () => {
  for (const q of ['bbca bagus nggak dibeli sekarang', 'saham telkom dijual aja?', 'emas layak dibeli?']) {
    assert.equal(Q(q).imode, 'advice', q);
    assert.match(A(q).text, /^Aku nggak bisa kasih saran beli, jual, atau tahan/, q);
  }
  assert.equal(Q('sisa anggaran makan').intent, 'plan');
  assert.equal(Q('utang ke budi sisa berapa').intent, 'plan');
  assert.equal(Q('target dana darurat sudah berapa').intent, 'plan');
});
