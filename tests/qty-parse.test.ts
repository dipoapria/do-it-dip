// Quantities when recording: "es teh 3x5rb", "5rb x3", "3 gelas 5rb per gelas", "satunya 5rb", "3 gelas 15rb" (total),
// "3 es teh 15rb" (total), "telur 1,5kg 42rb", several items joined by "+", with a split bill — and sentences that
// have no quantity read exactly as before.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseText } from '../src/parser.ts';
import { qtyText } from '../src/qtyparse.ts';

const ctx = { today: '2026-12-06', learned: {}, wallets: [{ id: 'gopay', aliases: ['gopay'] }, { id: 'bsb', aliases: ['bsb'] }], defaults: { cash: 'tunai', bank: 'bsb' }, kw: [], hist: {} };
const P = (s: string) => parseText(s, ctx)[0];
const brief = (s: string) => { const p = P(s); return { amount: p.amount, note: p.note, items: p.items?.map((i) => `${i.name}|${i.qty}|${i.unit || ''}|${i.amount}`) }; };

test('one item with a quantity', () => {
  assert.deepEqual(brief('es teh 3x5rb'), { amount: 15_000, note: 'Es teh', items: ['Es teh|3||15000'] });
  assert.deepEqual(brief('es teh 3 x 5rb gopay'), { amount: 15_000, note: 'Es teh', items: ['Es teh|3||15000'] });
  assert.deepEqual(brief('es teh 5rb x3'), { amount: 15_000, note: 'Es teh', items: ['Es teh|3||15000'] });
  assert.deepEqual(brief('es teh 3 gelas 5rb per gelas'), { amount: 15_000, note: 'Es teh', items: ['Es teh|3|gelas|15000'] });
  assert.deepEqual(brief('es teh 3 gelas satunya 5rb'), { amount: 15_000, note: 'Es teh', items: ['Es teh|3|gelas|15000'] });
  assert.deepEqual(brief('aqua 2 botol @4rb'), { amount: 8_000, note: 'Aqua', items: ['Aqua|2|botol|8000'] });
  assert.deepEqual(brief('gorengan 5rb/biji 4 biji'), { amount: 20_000, note: 'Gorengan', items: ['Gorengan|4|biji|20000'] });
  // a count without x / per: the amount is the total
  assert.deepEqual(brief('es teh 3 gelas 15rb'), { amount: 15_000, note: 'Es teh', items: ['Es teh|3|gelas|15000'] });
  assert.deepEqual(brief('3 es teh 15rb'), { amount: 15_000, note: 'Es teh', items: ['Es teh|3||15000'] });
  assert.deepEqual(brief('bakso 2 porsi 30rb'), { amount: 30_000, note: 'Bakso', items: ['Bakso|2|porsi|30000'] });
  assert.deepEqual(brief('beli telur 1,5kg 42rb'), { amount: 42_000, note: 'Telur', items: ['Telur|1.5|kg|42000'] });
  assert.deepEqual(brief('bensin 2 liter x 10rb'), { amount: 20_000, note: 'Bensin', items: ['Bensin|2|liter|20000'] });
  // a price without "rb" is thousands, as everywhere
  const p = P('es teh 3x5'); assert.equal(p.amount, 15_000); assert.equal(p.assumed, true);
});

test('several items in one record, joined by +', () => {
  assert.deepEqual(brief('warteg nasi 2x5rb + tempe 3x2rb + es teh 4rb gopay'), { amount: 20_000, note: 'Warteg · 3 barang', items: ['Nasi|2||10000', 'Tempe|3||6000', 'Es teh|1||4000'] });
  assert.deepEqual(brief('nasi 2x5rb + tempe 3x2rb'), { amount: 16_000, note: 'Nasi, tempe', items: ['Nasi|2||10000', 'Tempe|3||6000'] });
  assert.deepEqual(brief('susu 2x8rb+roti 10rb di indomaret'), { amount: 26_000, note: 'Indomaret · 2 barang', items: ['Susu|2||16000', 'Roti|1||10000'] });
  assert.deepEqual(brief('warung padang nasi rendang 2x25rb + es jeruk 2x6rb'), { amount: 62_000, note: 'Warung padang · 2 barang', items: ['Nasi rendang|2||50000', 'Es jeruk|2||12000'] });
  const w = P('warteg nasi 2x5rb + tempe 3x2rb pakai gopay'); assert.equal(w.wallet, 'gopay'); assert.equal(w.cat, 'makan');
  // an item without a price: not split, read as before
  assert.equal(P('nasi + tempe 20rb').items, undefined);
});

test('with a split bill: quantity × price first, then my part', () => {
  const p = P('es teh 3x5rb bagi 3');
  assert.equal(p.amount, 5_000); assert.deepEqual(p.split, { n: 3, total: 15_000 }); assert.equal(p.items![0].amount, 15_000);
});

test('sentences without a quantity read exactly as before', () => {
  for (const [s, amt, note] of [['bakso 15rb pakai gopay', 15_000, 'Bakso'], ['sewa kos 3 bulan 1,5jt', 1_500_000, 'Sewa kos 3 bulan'], ['gojek 2 kali 30rb', 30_000, 'Gojek 2 kali'], ['makan bareng 300rb bagi 3', 100_000, 'Makan bareng'], ['5 bakso', 5_000, 'Bakso'], ['1 porsi bakso 15rb', 15_000, '1 porsi bakso'], ['pulsa xl 25rb', 25_000, 'Pulsa xl']] as const) {
    const p = P(s); assert.equal(p.amount, amt, s); assert.equal(p.items, undefined, s); assert.equal(p.note, note, s);
  }
  const tf = P('transfer 200rb bsb ke gopay + admin 2,5rb'); assert.equal(tf.type, 'tf'); assert.equal(tf.amount, 200_000); assert.equal(tf.fee, 2_500); assert.equal(tf.items, undefined);
});

test('how a quantity is shown', () => {
  const rp = (n: number) => `${n / 1000}rb`;
  assert.equal(qtyText({ qty: 3, unit: 'gelas', amount: 15_000 }, rp), '3 gelas × 5rb');
  assert.equal(qtyText({ qty: 1.5, unit: 'kg', amount: 42_000 }, rp), '1,5 kg × 28rb');
  assert.equal(qtyText({ qty: 3, amount: 15_000 }, rp), '3 × 5rb');
});
