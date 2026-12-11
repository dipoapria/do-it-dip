// Correcting a wallet's balance without a transaction, taking away old "Selisih saldo" rows, and deleting a wallet that
// has transactions (move / keep / delete them) without disturbing the other wallets.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { adjRows, cleanPlan, initFor, removeInfo, removePlan, type WalletPlan } from '../src/walletfix.ts';
import { balance } from '../src/stats.ts';
import type { Tx, Wallet } from '../src/model.ts';

const wal = (id: string, init: number): Wallet => ({ id, name: id.toUpperCase(), short: id, group: 'E-wallet', color: '#000', init, order: 0, aliases: [id], book: 'pribadi' });
const W = [wal('bsb', 1_000_000), wal('spay', 102_691), wal('gopay', 100_000)];
let n = 0;
const tx = (o: Partial<Tx>): Tx => ({ id: 't' + ++n, date: '2026-11-22', type: 'out', cat: 'makan', sub: 'Makan', amount: 0, wallet: 'spay', to: null, note: '', book: 'pribadi', createdAt: n, updatedAt: n, ...o });
const TXS = [
  tx({ id: 'isi', type: 'tf', cat: null, sub: null, amount: 500_000, wallet: 'bsb', to: 'spay' }),
  tx({ id: 'isifee', cat: 'biaya', amount: 2_500, wallet: 'bsb', feeOf: 'isi' }),
  tx({ id: 'beras', amount: 176_200 }), tx({ id: 'cashback', type: 'in', cat: 'masuk_lain', amount: 50 }),
  tx({ id: 'selisih', cat: 'selisih', amount: 1, adj: true }),
  tx({ id: 'kirim', type: 'tf', cat: null, sub: null, amount: 20_000, wallet: 'spay', to: 'gopay' }),
  tx({ id: 'kirimfee', cat: 'biaya', amount: 1_000, wallet: 'spay', feeOf: 'kirim' }),
  tx({ id: 'cicil', cat: 'tagihan', amount: 30_000, debt: 'd1' }),
];
const bal = (id: string, txs = TXS, ws = W) => balance(txs, ws.find((w) => w.id === id)!);
/** Carry a plan out, as the store does. */
const run = (p: WalletPlan) => {
  const txs = TXS.filter((t) => !p.drop.includes(t.id)).map((t) => ({ ...t, ...(p.patch.find((x) => x.id === t.id)?.set || {}) }));
  const ws = W.filter((w) => w.id !== p.remove).map((w) => ({ ...w, init: p.inits[w.id] ?? w.init }));
  return { txs, ws, bal: (id: string) => bal(id, txs, ws) };
};

test('the real balance is reached by shifting the opening balance (also below zero)', () => {
  const w = W[1];
  for (const real of [95_000, 0, 500_000]) assert.equal(balance(TXS, { ...w, init: initFor(TXS, w, real) }), real);
  assert.ok(initFor(TXS, w, 0) < 0); // the opening balance may be negative, the balance is right
});

test('old Selisih saldo rows go, the balance stays', () => {
  assert.deepEqual(adjRows(TXS, 'spay').map((t) => t.id), ['selisih']);
  const r = run(cleanPlan(TXS, W[1]));
  assert.equal(r.bal('spay'), bal('spay')); assert.equal(r.txs.some((t) => t.adj), false); assert.equal(r.bal('bsb'), bal('bsb'));
});

test('move: the target keeps its balance, or the money is merged', () => {
  const p = removePlan(TXS, W, 'spay', 'move', { target: 'gopay', merge: false }), r = run(p);
  assert.equal(r.bal('gopay'), bal('gopay')); assert.equal(r.bal('bsb'), bal('bsb'));
  assert.deepEqual(p.drop, ['kirim']); // spay → gopay would be a transfer to itself; its admin fee stays as an expense
  assert.equal(r.txs.find((t) => t.id === 'kirimfee')!.feeOf, undefined); assert.equal(r.txs.find((t) => t.id === 'kirimfee')!.wallet, 'gopay');
  assert.equal(r.txs.find((t) => t.id === 'isi')!.to, 'gopay'); assert.equal(p.keepName, false); assert.equal(p.swap, 'gopay');
  const m = run(removePlan(TXS, W, 'spay', 'move', { target: 'gopay', merge: true }));
  assert.equal(m.bal('gopay'), bal('gopay') + bal('spay')); assert.equal(m.bal('bsb'), bal('bsb'));
  // moving into the bank: the top-up from that bank disappears, its fee stays, the bank's balance stays
  const b = run(removePlan(TXS, W, 'spay', 'move', { target: 'bsb', merge: false }));
  assert.equal(b.bal('bsb'), bal('bsb')); assert.equal(b.txs.some((t) => t.id === 'isi'), false); assert.equal(b.txs.some((t) => t.id === 'isifee'), true);
});

test('keep: only the wallet goes; its records stay and its name is remembered', () => {
  const p = removePlan(TXS, W, 'spay', 'keep', { swap: 'bsb' }), r = run(p);
  assert.equal(r.txs.length, TXS.length); assert.deepEqual(p.inits, {}); assert.equal(p.keepName, true); assert.equal(p.swap, 'bsb');
  assert.equal(r.bal('bsb'), bal('bsb')); assert.equal(r.bal('gopay'), bal('gopay'));
});

test('all: its transactions go, debts stay, other balances do not move', () => {
  const p = removePlan(TXS, W, 'spay', 'all'), r = run(p);
  assert.deepEqual(r.txs.map((t) => t.id), ['cicil']); assert.equal(p.keepName, true);
  assert.equal(r.bal('bsb'), bal('bsb')); assert.equal(r.bal('gopay'), bal('gopay'));
  const i = removeInfo(TXS, 'spay', 'all'); assert.equal(i.special, 1); assert.equal(i.total, 7); assert.equal(i.transfers, 2);
  assert.equal(removeInfo(TXS, 'spay', 'move', 'gopay').between, 1);
});
