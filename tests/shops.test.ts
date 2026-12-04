// Dwit stage 2c: shops, sellers and services side by side.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ask, makeLex } from '../src/ask/index.ts';
import { storeOf } from '../src/ask/shops.ts';
import { TODAY, TXS, WALLETS } from './fixtures/shops-data.ts';

const lex = makeLex(TXS, WALLETS);
const env = { today: TODAY, lex, book: 'pribadi', books: ['pribadi'], nick: '', wallet: (id: string) => id, bookName: (id: string) => id };
const A = (q: string) => ask(q, env).answer;
const Q = (q: string) => ask(q, env).read.q;

test('where a purchase was made: the receipt, "di …" in the note, or none', () => {
  const t = (note: string, rcptName?: string) => storeOf({ ...TXS[0], note, rcptName });
  assert.equal(t('Belanja Alfamart', 'Alfamart'), 'alfamart');
  assert.equal(t('gula di pasar 1/2 kg'), 'pasar');
  assert.equal(t('beli kaos dari tokopedia'), 'tokopedia');
  assert.equal(t('gula 1 kg'), null);
  assert.equal(t('gojek ke kantor'), null);   // a destination is not a shop
});

test('the sides and the thing compared are read from the question', () => {
  const s = (q: string) => [Q(q).units.map((u) => u.label).join(' '), (Q(q).sides || []).map((x) => x.label)];
  assert.deepEqual(s('telur lebih murah di indomaret atau alfamart'), ['telur', ['indomaret', 'alfamart']]);
  assert.deepEqual(s('gula superindo vs indomaret'), ['gula', ['superindo', 'indomaret']]);
  assert.deepEqual(s('gula di indomaret, alfamart atau pasar'), ['gula', ['indomaret', 'alfamart', 'pasar']]);
  assert.deepEqual(s('gojek atau grab ke kantor'), ['kantor', ['gojek', 'grab']]);
  assert.equal(Q('gojek atau grab ke kantor').dest, 'kantor');
  assert.deepEqual(s('bakso solo atau bakso pak budi lebih murah'), ['', ['bakso solo', 'bakso pak budi']]);
});

test('one product at two shops: latest price per unit, the same kind under any name', () => {
  for (const q of ['telur lebih murah di indomaret atau alfamart', 'telur indomaret vs alfamart', 'mending beli telur di alfamart atau indomaret?']) {
    const a = A(q);
    assert.match(a.text, /^Telur lebih murah di Indomaret: 28rb\/kg \(20 Okt\) vs Alfamart 30rb\/kg \(25 Nov\) — selisih 2rb \(−6,7%\)\.$/, q);
    assert.equal(a.big, 'Indomaret', q);
    assert.deepEqual(a.bars?.items.map((b) => [b.label, b.v, !!b.best]), [['Indomaret', 28000, true], ['Alfamart', 30000, false]], q);
  }
  const g = A('gula lebih murah di indomaret atau alfamart');
  assert.match(g.text, /Gula lebih murah di Alfamart: 17rb\/kg \(25 Nov\) vs Indomaret 18rb\/kg/);
  assert.match(g.text, /1 pembelian gula tanpa nama toko nggak ikut/);
  // far-apart dates: said, with the 3-month averages
  const f = A('gula superindo vs indomaret').text;
  assert.match(f, /Tapi tanggalnya berjauhan \(10 Agu vs 15 Nov\), jadi kurang adil\. Dalam 3 bulan terakhir cuma ada di Indomaret \(rata-rata 17,75rb\/kg\)/);
  // a small difference is "hampir sama"
  assert.match(A('susu indomaret vs alfamart').text, /^Harga susu hampir sama: Alfamart 18,5rb\/liter.*Alfamart sedikit lebih murah Rp500 \(−2,6%\)/);
  // never bought there
  assert.match(A('telur di superindo atau indomaret').text, /^Belum pernah beli telur di Superindo \(yang tercatat\)\. Di Indomaret terakhir 28rb\/kg/);
});

test('every shop ranked, and shops as a whole', () => {
  const r = A('gula paling murah di mana');
  assert.match(r.text, /^Gula paling murah di Pasar: 16rb\/kg \(28 Nov\)\. Lalu Superindo 16rb\/kg \(10 Agu\), Alfamart 17rb\/kg \(25 Nov\), Indomaret 18rb\/kg \(15 Nov\)/);
  assert.equal(r.bars?.items.length, 4);
  assert.match(A('gula di indomaret, alfamart atau pasar').text, /^Gula paling murah di Pasar.*Lalu Alfamart 17rb\/kg.*Indomaret 18rb\/kg/);
  for (const q of ['belanja di indomaret vs alfamart', 'indomaret atau alfamart mana lebih murah']) {
    const t = A(q).text;
    assert.match(t, /^3 bulan terakhir: Indomaret 2x, total 160,5rb \(rata-rata 80,25rb sekali belanja\); Alfamart 1x, total 217,5rb/, q);
    assert.match(t, /Dari 4 barang yang sama-sama kamu beli, Alfamart lebih murah di 3 \(gula, susu, beras\), Indomaret lebih murah di 1 \(telur\)/, q);
  }
});

test('services by the average trip, sellers by the latest portion', () => {
  const g = A('lebih murah gojek atau grab');
  assert.match(g.text, /Gojek 22,67rb sekali jalan \(3x\), Grab 23,5rb sekali jalan \(2x\) — hampir sama, Gojek sedikit lebih murah Rp833/);
  assert.match(A('gojek atau grab ke kantor').text, /^Rata-rata 3 bulan terakhir ke kantor: Gojek 19rb sekali jalan \(2x\), Grab 22rb sekali jalan \(1x\) — Gojek lebih murah 3rb \(−14%\)/);
  assert.match(A('bakso solo atau bakso pak budi lebih murah').text, /^Bakso solo lebih murah: 15rb\/porsi \(30 Nov\) vs Bakso Pak Budi 18rb\/porsi \(28 Nov\)/);
  // OR inside other questions is not a comparison
  assert.equal(Q('kapan terakhir beli gula atau telur').intent, 'last');
});
