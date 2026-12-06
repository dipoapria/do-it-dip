// Quantities in Dwit: "berapa kali beli es teh" says times and pieces, prices are per piece (3 gelas for 15rb = 5rb a
// glass, not 15rb), and records without quantities answer as before.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ask, makeLex } from '../src/ask/index.ts';
import type { Tx, Wallet } from '../src/model.ts';

const W: Wallet[] = [{ id: 'tunai', name: 'Tunai', short: 'T', group: 'Tunai', color: '#0F9D58', init: 500_000, order: 0, aliases: ['tunai'], book: 'pribadi' }];
let n = 0;
const tx = (date: string, amount: number, note: string, items?: Tx['items']): Tx => ({ id: 'q' + ++n, date, type: 'out', cat: 'makan', sub: 'Kopi & minuman', amount, wallet: 'tunai', to: null, note, book: 'pribadi', createdAt: Date.parse(date + 'T12:00:00') + n, updatedAt: 0, ...(items ? { items } : {}) });
const TXS = [
  tx('2026-11-20', 5_000, 'Es teh'),
  tx('2026-12-01', 15_000, 'Es teh', [{ name: 'Es teh', amount: 15_000, qty: 3, unit: 'gelas' }]),
  tx('2026-12-03', 5_000, 'Es teh'),
  tx('2026-12-05', 24_000, 'Es teh', [{ name: 'Es teh', amount: 24_000, qty: 4, unit: 'gelas' }]),
  tx('2026-12-04', 20_000, 'Warteg · 2 barang', [{ name: 'Nasi', amount: 10_000, qty: 2 }, { name: 'Es teh', amount: 10_000, qty: 2, unit: 'gelas' }]),
];
const env = { today: '2026-12-06', lex: makeLex(TXS, W), book: 'pribadi', books: ['pribadi'], nick: '', wallet: (id: string) => id, bookName: (id: string) => id, walletsFull: W, assets: [], debts: [], goals: [], budgets: {}, rules: [] };
const A = (q: string) => ask(q, env).answer;

test('how many times, and how many pieces', () => {
  assert.match(A('berapa kali beli es teh bulan ini').text, /4x \(10 gelas\)/);
  assert.match(A('berapa kali beli nasi bulan ini').text, /1x \(2 buah\)/);
});

test('prices are per piece', () => {
  const t = A('harga es teh').text;
  assert.match(t, /6rb/); // the last one: 4 gelas for 24rb
  assert.doesNotMatch(t, /24rb per gelas|24rb\/gelas/);
});
