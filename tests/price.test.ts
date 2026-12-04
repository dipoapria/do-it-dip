// Dwit stage 2a: prices per unit, kept apart by seller and variant, up/down, cheapest, average, what went up.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ask, makeLex } from '../src/ask/index.ts';
import { change, productOf, readQty } from '../src/ask/price.ts';
import { titleish } from '../src/ask/text.ts';
import { TODAY, TXS, WALLETS } from './fixtures/price-data.ts';

const lex = makeLex(TXS, WALLETS);
const env = { today: TODAY, lex, book: 'pribadi', books: ['pribadi'], nick: '', wallet: (id: string) => id, bookName: (id: string) => id };
const A = (q: string) => ask(q, env).answer;
const R = (q: string) => ask(q, env).read.q;

test('amounts in notes and receipt lines become kilos, liters or pieces', () => {
  const q = (s: string) => { const x = readQty(s); return x && [Math.round(x.n * 1000) / 1000, x.base, x.unit]; };
  assert.deepEqual(q('bawang merah 1/4 kg'), [0.25, 'kg', 'kg']);
  assert.deepEqual(q('bawang putih 250 gr'), [0.25, 'kg', 'kg']);
  assert.deepEqual(q('beras 5kg 70rb'), [5, 'kg', 'kg']);
  assert.deepEqual(q('telur setengah kilo'), [0.5, 'kg', 'kg']);
  assert.deepEqual(q('cabe 1 ons'), [0.1, 'kg', 'kg']);
  assert.deepEqual(q('sekilo jeruk'), [1, 'kg', 'kg']);
  assert.deepEqual(q('minyak goreng 2 liter'), [2, 'l', 'liter']);
  assert.deepEqual(q('Aqua 600 ml'), [0.6, 'l', 'liter']);
  assert.deepEqual(q('bakso pak budi 2 porsi'), [2, 'n', 'porsi']);
  assert.deepEqual(q('telur 1 lusin'), [12, 'n', 'pcs']);
  assert.deepEqual(q('gula 1,5 kg'), [1.5, 'kg', 'kg']);
  assert.equal(readQty('bakso pak budi'), null);
  assert.equal(readQty('hp 5g baru'), null);            // a phone network, not 5 grams
  assert.equal(readQty('kopi 25rb'), null);
});

test('one product per seller and variant; the amount and the verb are not part of it', () => {
  assert.equal(productOf('Bakso Pak Budi').key, productOf('bakso pak budi 2 porsi').key);
  assert.notEqual(productOf('bakso urat pak budi').key, productOf('bakso pak budi').key);
  assert.notEqual(productOf('mie ayam bakso').key, productOf('bakso solo').key);
  assert.equal(productOf('isi pertalite 5 liter').name, 'pertalite');
  assert.equal(productOf('gojek ke kantor').name, 'gojek ke kantor');
  assert.equal(titleish('bakso pak budi'), 'Bakso Pak Budi');
  assert.equal(titleish('es teh manis'), 'Es teh manis');
});

test('change is written as rupiah and percent', () => {
  assert.equal(change(15000, 18000).txt, 'naik 3rb (+20%)');
  assert.equal(change(20000, 15000).txt, 'turun 5rb (−25%)');
  assert.equal(change(28000, 30000).big, '+7,1%');
  assert.equal(change(25000, 25000).dir, 'sama');
});

test('up or down against a period: the same product, the nearest purchase when that period is empty', () => {
  for (const q of ['harga bakso pak budi naik berapa dibanding 3 bulan lalu', 'bakso pk budi naik brp dr 3 bln lalu', 'kenaikan harga bakso pak budi vs 3 bulan yang lalu']) {
    const a = A(q);
    assert.equal(R(q).intent, 'price', q);
    assert.match(a.text, /naik 3rb \(\+20%\).*15rb\/porsi \(2 Sep, dicatat 2 porsi 30rb\).*18rb\/porsi \(28 Nov\)/, q);
    assert.equal(a.big, '+20%', q);
    assert.equal(a.tone, 'up', q);
    assert.ok(a.alts?.some((x) => x.label === 'Bakso urat Pak Budi'), q);
    assert.deepEqual(a.chart?.pts.filter((p) => p.k).map((p) => p.d + p.k), ['2026-09-02base', '2026-11-28cur'], q);
  }
  const u = A('harga bakso urat pak budi naik dibanding 3 bulan lalu');
  assert.match(u.text, /^Sekitar 3 bulan lalu \(September\) kamu nggak beli bakso urat Pak Budi\. Yang terdekat 20 Okt\./);
  assert.match(u.text, /naik 2rb \(\+10%\)/);
  const t = A('harga bakso pak budi hari ini vs 3 bulan lalu');
  assert.match(t.text, /^Hari ini kamu belum beli/);
  assert.match(t.text, /naik 3rb \(\+20%\)/);
  // the latest purchase is itself in the period asked about
  assert.match(A('harga bawang merah naik dibanding bulan lalu').text, /justru bulan lalu \(12 Nov\)/);
  // bought then, but the amount was not noted
  assert.match(A('harga bawang merah naik dibanding oktober').text, /^Oktober kamu beli bawang merah \(8 Okt, 12rb\), tapi jumlahnya nggak dicatat/);
  // a date to compare with, from a chip
  assert.match(A('harga bakso pak budi 20 agu vs sekarang').text, /dari 15rb\/porsi \(20 Agu\) jadi 18rb\/porsi \(28 Nov\)/);
});

test('up or down without a period: the latest product (a one-off is skipped), against the purchase before', () => {
  const b = A('harga bakso naik?');
  assert.match(b.text, /bakso solo turun 5rb \(−25%\)/);
  assert.match(b.assume || '', /mie ayam bakso.*baru sekali/);
  assert.equal(b.tone, 'down');
  assert.match(A('harga telur naik?').text, /naik 2rb \(\+7,1%\).*28rb\/kg.*30rb\/kg \(25 Nov, dicatat setengah kilo 15rb\)/);
  assert.match(A('indomie naik?').text, /naik Rp200 \(\+6,5%\).*3,1rb\/pcs \(15 Okt, dicatat 5 pcs 15,5rb\)/);
  const k = A('harga kopi janji jiwa naik?');
  assert.match(k.text, /masih sama/);
  assert.equal(k.big, 'Sama');
  assert.match(A('harga gojek ke kantor naik?').text, /gojek ke kantor naik 2rb \(\+11%\).*: dari 18rb \(3 Nov\)/);
});

test('the price now: per kg / liter / porsi, with what was noted; weighed goods without an amount say so', () => {
  const bm = A('harga bawang merah');
  assert.match(bm.text, /terakhir 40rb\/kg — Kamis, 12 Nov \(dicatat 1\/4 kg 10rb\)\. Sebelumnya 36rb\/kg \(10 Sep\), naik 4rb/);
  assert.equal(bm.big, '40rb/kg');
  assert.match(A('harga bawang putih bulan lalu').text, /36rb\/kg \(20 Nov, dicatat 250 gr 9rb\)/);
  assert.match(A('harga beras').text, /beras pandan wangi terakhir 15rb\/kg.*10 kg 150rb.*15,6rb\/kg/);
  const p = A('harga pertalite');
  assert.match(p.text, /10rb\/liter/);
  assert.match(p.text, /30 Nov kamu beli 20rb, tapi jumlahnya nggak dicatat/);
  assert.match(A('es kopi susu harganya').text, /18rb\/gelas.*2 gelas 36rb/);
  const c = A('harga cabai sekarang');
  assert.match(c.text, /belum bisa kuhitung.*jumlahnya nggak dicatat.*cabai 1\/4 kg/);
  // a shared bill is priced in full, and is not "per porsi"
  const s = A('harga nasi padang bareng');
  assert.match(s.text, /terakhir 120rb 🍛/);
  assert.match((s.how || []).join(' '), /harga penuh/);
});

test('cheapest and dearest, the average, and what went up', () => {
  const m = A('bakso paling murah di mana');
  assert.match(m.text, /Bakso solo 15rb\/porsi \(30 Nov\)\. Lalu mie ayam bakso 17rb\/porsi, bakso Pak Budi 18rb\/porsi, bakso urat Pak Budi 22rb\/porsi/);
  assert.match(A('bakso termahal').text, /Bakso urat Pak Budi 22rb\/porsi/);
  assert.match(A('kapan bakso pak budi paling murah').text, /paling murah 15rb\/porsi 🍜 — 10 Jun, 15 Jul, 20 Agu, 2 Sep\. Paling mahal 18rb \(28 Nov\)/);
  assert.match(A('rata-rata harga bakso pak budi').text, /15,67rb\/porsi.*dari 6 pembelian/);
  const up = A('harga apa saja yang naik');
  assert.equal(R('harga apa saja yang naik').price, 'risers');
  assert.match(up.text, /5 barang yang harganya naik: bakso Pak Budi 2rb \(\+13%\) jadi 18rb\/porsi/);
  assert.match(up.text, /Yang turun: bakso solo/);
  assert.doesNotMatch(up.text, /gojek|nasi padang/);  // no unit, or a shared bill
  assert.match(A('harga apa yang turun').text, /bakso solo/);
});

test('prices of things never noted are not guessed from the subcategory', () => {
  assert.equal(A('harga sate').kind, 'none');
  assert.match(A('harga es teh').text, /“es teh”/);
  assert.match(A('harga bensin').text, /pertalite/);   // the subcategory's own name is fine
  // comparisons of spending and of shops come in later parts
  assert.equal(R('pengeluaran bulan ini lebih boros dari bulan lalu?').intent, 'compare');
  assert.equal(R('telur lebih murah di indomaret atau alfamart').intent, 'shops');
  assert.equal(R('transaksi paling mahal bulan ini').soon, 'rank');
  assert.equal(R('kapan terakhir naik gojek').intent, 'last');
});
