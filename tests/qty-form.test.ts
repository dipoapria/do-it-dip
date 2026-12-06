// Quantities in the manual form (J2): steps, typed quantities, price per piece ↔ total, rows, what is saved, and the
// form state when a saved transaction is edited again.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fromRows, mEach, mFromTx, mSave, mTotal, readQtyIn, stepQty, toRows } from '../src/mitems.ts';

test('steps and typed quantities', () => {
  assert.equal(stepQty(1, 'gelas', 1), 2); assert.equal(stepQty(1, 'gelas', -1), 1);
  assert.equal(stepQty(1, 'kg', 1), 1.5); assert.equal(stepQty(0.5, 'kg', -1), 0.5);
  assert.equal(stepQty(500, 'gram', 1), 600);
  assert.equal(readQtyIn('1,25', 'kg'), 1.25); assert.equal(readQtyIn('1,5', 'gelas'), null); assert.equal(readQtyIn('3', 'gelas'), 3); assert.equal(readQtyIn('0', 'buah'), null);
});

test('price per piece or total: the other one follows', () => {
  assert.equal(mTotal({ amt: '', note: '', qty: 3, target: 'each', each: '5000' }), 15_000);
  assert.equal(mTotal({ amt: '20000', note: '', qty: 3, target: 'total', each: '' }), 20_000);
  assert.equal(mEach({ amt: '20000', note: '', qty: 3, target: 'total' }), 6_667);
  assert.equal(mTotal({ amt: '12000', note: '' }), 12_000);
  assert.equal(mTotal({ amt: '', note: '', rows: [{ name: 'Nasi', qty: 2, unit: '', each: 5000 }, { name: 'Tempe', qty: 3, unit: '', each: 2000 }] }), 16_000);
});

test('what is saved', () => {
  assert.deepEqual(mSave({ amt: '15000', note: 'Es teh', qty: 3, unit: 'gelas', target: 'each', each: '5000' }, 'Kopi & minuman'), { amount: 15_000, note: 'Es teh', items: [{ name: 'Es teh', amount: 15_000, qty: 3, unit: 'gelas' }] });
  assert.deepEqual(mSave({ amt: '15000', note: '', qty: 1 }, 'Makan'), { amount: 15_000, note: 'Makan' });
  const rows = [{ name: 'Nasi', qty: 2, unit: '', each: 5000 }, { name: 'Tempe', qty: 3, unit: '', each: 2000 }, { name: '', qty: 1, unit: '', each: 0 }];
  assert.deepEqual(mSave({ amt: '', note: 'Warteg', rows }, 'Makan'), { amount: 16_000, note: 'Warteg · 2 barang', items: [{ name: 'Nasi', amount: 10_000, qty: 2 }, { name: 'Tempe', amount: 6_000, qty: 3 }] });
  assert.equal(mSave({ amt: '', note: '', rows }, 'Makan').note, 'Nasi, tempe');
  assert.equal(mSave({ amt: '', note: '', qty: 1.5, unit: 'kg', target: 'each', each: '28000' }, 'Belanja').amount, 42_000);
});

test('editing a saved transaction, and switching between the normal form and rows', () => {
  assert.deepEqual(mFromTx({ amount: 15_000, note: 'Es teh', items: [{ name: 'Es teh', amount: 15_000, qty: 3, unit: 'gelas' }] }), { note: 'Es teh', qty: 3, unit: 'gelas', target: 'each', each: '5000', amt: '15000', rows: null });
  const f = mFromTx({ amount: 20_000, note: 'Warteg · 3 barang', items: [{ name: 'Nasi', amount: 10_000, qty: 2 }, { name: 'Tempe', amount: 6_000, qty: 3 }, { name: 'Es teh', amount: 4_000, qty: 1 }] });
  assert.equal(f.note, 'Warteg'); assert.deepEqual(f.rows!.map((r) => `${r.name} ${r.qty}×${r.each}`), ['Nasi 2×5000', 'Tempe 3×2000', 'Es teh 1×4000']);
  assert.deepEqual(toRows({ amt: '', note: 'Nasi', qty: 2, unit: '', target: 'each', each: '5000' }), [{ name: 'Nasi', qty: 2, unit: '', each: 5000 }, { name: '', qty: 1, unit: '', each: 0 }]);
  assert.deepEqual(fromRows({ name: 'Nasi', qty: 2, unit: '', each: 5000 }), { rows: null, note: 'Nasi', qty: 2, unit: '', target: 'each', each: '5000', amt: '10000' });
});

test('a total that does not divide evenly stays exact in rows', () => {
  const rows = toRows({ amt: '20000', note: 'Es teh', qty: 3, unit: 'gelas', target: 'total' });
  assert.deepEqual(rows[0], { name: 'Es teh', qty: 3, unit: 'gelas', each: 6667, amt: 20_000 });
  assert.equal(mTotal({ amt: '', note: '', rows: [rows[0], { name: 'Nasi goreng', qty: 1, unit: '', each: 18_000 }] }), 38_000);
  assert.deepEqual(fromRows(rows[0]), { rows: null, note: 'Es teh', qty: 3, unit: 'gelas', target: 'total', each: '6667', amt: '20000' });
  assert.equal(mFromTx({ amount: 30_000, note: 'Warteg · 2 barang', items: [{ name: 'Es teh', amount: 10_000, qty: 3 }, { name: 'Nasi', amount: 20_000, qty: 1 }] }).rows![0].amt, 10_000);
});
