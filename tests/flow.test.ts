// What the Masuk/Keluar numbers are made of, and transfers counted apart from them.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { flowCat, flowList, incomeMonths, moves, partsBy, share, total } from '../src/flow.ts';
import { stats } from '../src/stats.ts';
import type { Tx } from '../src/model.ts';

let n = 0;
const tx = (o: Partial<Tx>): Tx => ({ id: 't' + ++n, date: '2026-12-05', type: 'out', cat: 'makan', sub: 'Makan', amount: 0, wallet: 'bca', to: null, note: '', book: 'pribadi', createdAt: n, updatedAt: n, ...o }) as Tx;
const tf = (o: Partial<Tx>): Tx => tx({ type: 'tf', cat: null, sub: null, ...o });
const TXS = [
  tx({ type: 'in', cat: 'gaji', sub: 'Gaji bulanan', amount: 5_300_000, date: '2026-12-01' }),
  tx({ type: 'in', cat: 'bonus', sub: 'Honor', amount: 620_000 }),
  tx({ type: 'in', cat: 'masuk_lain', sub: 'Cashback', amount: 30_000, wallet: 'spay', date: '2026-12-09' }),
  tx({ type: 'in', cat: 'selisih_in', sub: 'Tidak tercatat', amount: 5_000, wallet: 'spay', adj: true }),
  tx({ type: 'in', cat: 'c-hilang', sub: 'x', amount: 1_000 }),
  tx({ type: 'in', cat: 'gaji', sub: 'Gaji bulanan', amount: 5_000_000, date: '2026-11-01' }),
  tx({ type: 'in', cat: 'bonus', sub: 'Bonus', amount: 400_000, date: '2026-11-25' }),
  tx({ amount: 50_000 }), tx({ amount: 10_000, cat: 'selisih', adj: true }),
  tx({ amount: 99_000, cat: null as unknown as string }), // not an expense anywhere else either
  tf({ id: 'a', amount: 150_000, to: 'spay' }), tf({ id: 'b', amount: 100_000, to: 'spay' }), tf({ id: 'c', amount: 500_000, to: 'tunai' }),
  tx({ cat: 'biaya', amount: 1_000, feeOf: 'a' }), tx({ cat: 'biaya', amount: 6_500 }),
  tf({ amount: 1_000_000, to: 'debt:d1', debt: 'd1' }), tf({ amount: 2_000_000, to: 'inv:x', inv: 'x' }),
  tf({ amount: 700_000, to: 'ajaib' }), tf({ amount: 80_000, to: 'spay', date: '2026-11-30' }),
];

test('the list adds up to the number that was tapped', () => {
  for (const mk of ['2026-12', '2026-11']) {
    const st = stats(TXS, mk);
    assert.equal(total(flowList(TXS, 'in', mk)), st.inc);
    assert.equal(total(flowList(TXS, 'out', mk)), st.out);
  }
  assert.equal(flowList(TXS, 'in', '2026-12-05').length, 3);
  assert.equal(total(flowList(TXS, 'in', '2026-11', '2026-11-11')), 5_000_000);
});

test('sources are grouped largest first; a category that is gone joins the general one', () => {
  const p = partsBy(flowList(TXS, 'in', '2026-12'), flowCat);
  assert.deepEqual(p.map((x) => [x.k, x.v, x.n]), [['gaji', 5_300_000, 1], ['bonus', 620_000, 1], ['masuk_lain', 31_000, 2], ['selisih_in', 5_000, 1]]);
  assert.deepEqual(partsBy(flowList(TXS, 'in', '2026-12'), (t) => t.wallet).map((x) => x.k), ['bca', 'spay']);
});

test('income months stop at the first month and keep empty months', () => {
  assert.deepEqual(incomeMonths(TXS, '2026-12', 6, '2026-10'), [{ mk: '2026-10', v: 0 }, { mk: '2026-11', v: 5_400_000 }, { mk: '2026-12', v: 5_956_000 }]);
  assert.equal(incomeMonths(TXS, '2026-12', 6, '2026-01').length, 6);
});

test('transfers: own wallets only, per route, with their own admin fees', () => {
  const m = moves(TXS, '2026-12', (id) => id === 'ajaib');
  assert.deepEqual([m.n, m.total, m.fee], [3, 750_000, 1_000]);
  assert.deepEqual(m.routes.map((r) => [r.from, r.to, r.n, r.v]), [['bca', 'spay', 2, 250_000], ['bca', 'tunai', 1, 500_000]]);
  assert.equal(moves(TXS, '2026-10').n, 0);
  assert.equal(moves(TXS, '2026-12').n, 4); // the securities account is the caller's to leave out
});

test('a small share is not shown as nothing', () => {
  assert.deepEqual([share(5_000, 5_956_000), share(0, 10), share(1, 3), share(5, 5), share(1, 0)], ['<1%', '0%', '33%', '100%', '0%']);
});
