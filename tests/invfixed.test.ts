import { test } from 'node:test';
import assert from 'node:assert/strict';
import { addMonthsISO, daysBetween, duePays, isMatured, matchPay, migrateAsset, needsDetails, nextPay, rollOver, sbnPayDay, schedule } from '../src/invfixed.ts';
import { buyByAmount, buyTx, incomeTx, invWallet, oversold, position, sellByAmount, sellTx, unitsLabel, type Asset } from '../src/invest.ts';
import { balance, stats } from '../src/stats.ts';
import type { Tx, Wallet } from '../src/model.ts';

let n = 0;
const tx = (t: Omit<Tx, 'id' | 'createdAt' | 'updatedAt'>): Tx => ({ ...t, id: 't' + ++n, createdAt: n, updatedAt: n });
const W: Wallet = { id: 'bsb', name: 'BSB', short: 'B', group: 'Bank', color: '', init: 50_000_000, order: 0, aliases: [], book: 'pribadi' };
const base = { code: '', price: 1, priceAt: '', createdAt: 0 };

test('month arithmetic clamps to the end of the month', () => {
  assert.equal(addMonthsISO('2026-01-31', 1), '2026-02-28');
  assert.equal(addMonthsISO('2026-11-15', 3), '2027-02-15');
  assert.equal(addMonthsISO('2026-03-10', -3), '2025-12-10');
  assert.equal(daysBetween('2026-01-01', '2027-01-01'), 365);
});

test('deposito paying monthly: interest per day on 365 days, after 20% tax', () => {
  const d: Asset = { ...base, id: 'd', type: 'deposito', name: 'Deposito BSB', rate: 5, tenor: 3, start: '2026-01-31', maturity: addMonthsISO('2026-01-31', 3), payout: 'monthly', auto: true };
  assert.equal(d.maturity, '2026-04-30');
  const s = schedule(d, 10_000_000);
  assert.deepEqual(s.map((p) => p.due), ['2026-02-28', '2026-03-31', '2026-04-30']);
  assert.equal(s[0].gross, Math.round((10_000_000 * 0.05 * 28) / 365)); // 38.356
  assert.equal(s[0].net, Math.round(((10_000_000 * 0.05 * 28) / 365) * 0.8));
  assert.ok(s[2].last && !s[0].last);
  // what is due by a date, and nothing twice once handled
  assert.deepEqual(duePays(d, 10_000_000, '2026-03-31').map((p) => p.due), ['2026-02-28', '2026-03-31']);
  assert.deepEqual(duePays({ ...d, paidTo: '2026-02-28' }, 10_000_000, '2026-03-31').map((p) => p.due), ['2026-03-31']);
  assert.deepEqual(duePays({ ...d, auto: false }, 10_000_000, '2026-03-31'), []);
  assert.equal(nextPay({ ...d, paidTo: '2026-02-28' }, 10_000_000, '2026-03-01')?.due, '2026-03-31');
});

test('deposito paying at maturity: one payment, left for the maturity question', () => {
  const d: Asset = { ...base, id: 'd2', type: 'deposito', name: 'Deposito', rate: 4, tenor: 12, start: '2026-01-10', maturity: '2027-01-10', payout: 'end', auto: true };
  const s = schedule(d, 20_000_000);
  assert.equal(s.length, 1);
  assert.equal(s[0].net, Math.round(20_000_000 * 0.04 * 0.8));
  assert.deepEqual(duePays(d, 20_000_000, '2027-02-01'), []);
  assert.ok(isMatured(d, 20_000_000, '2027-01-10'));
  assert.ok(!isMatured(d, 20_000_000, '2027-01-09'));
  const r = rollOver(d, 3.75);
  assert.equal(r.start, '2027-01-10'); assert.equal(r.maturity, '2028-01-10'); assert.equal(r.rate, 3.75); assert.equal(r.paidTo, '2027-01-10');
});

test('retail bond coupons: monthly on the coupon day, short first period pro-rated, 10% tax', () => {
  assert.equal(sbnPayDay('ORI025'), 15);
  assert.equal(sbnPayDay('sbr013'), 10);
  assert.equal(sbnPayDay('FR0100'), 0);
  const b: Asset = { ...base, id: 'b', type: 'obligasi', name: 'ORI025', code: 'ORI025', rate: 6, start: '2026-03-04', maturity: '2026-06-15', payDay: 15, auto: true };
  const s = schedule(b, 12_000_000);
  assert.deepEqual(s.map((p) => p.due), ['2026-03-15', '2026-04-15', '2026-05-15', '2026-06-15']);
  assert.equal(s[1].gross, 60_000); // 12 juta × 6% ÷ 12
  assert.equal(s[1].net, 54_000);
  assert.equal(s[0].gross, Math.round(60_000 * (11 / 28)));
  assert.ok(s[3].last);
  assert.equal(matchPay(b, 12_000_000, '2026-04-14')?.due, '2026-04-15');
});

test('details needed before a schedule exists', () => {
  assert.ok(needsDetails({ ...base, id: 'x', type: 'deposito', name: 'D' }));
  assert.ok(!needsDetails({ ...base, id: 'x', type: 'deposito', name: 'D', rate: 5, tenor: 1, start: '2026-01-01', maturity: '2026-02-01' }));
  assert.ok(!needsDetails({ ...base, id: 'x', type: 'emas', name: 'E' }));
});

test('deposito placement, interest added to the principal, and paying out', () => {
  const d: Asset = { ...base, id: 'dp', type: 'deposito', name: 'Deposito BSB' };
  const txs = [tx(buyTx(d, 10_000_000, 1, 0, 'bsb', '2026-01-10'))];
  assert.equal(unitsLabel(d, 10_000_000), 'Rp10.000.000');
  txs.push(tx(incomeTx(d, 320_000, invWallet(d.id), '2027-01-10'))); // rolled over with its interest
  let p = position(d, txs);
  assert.equal(p.units, 10_320_000); assert.equal(p.value, 10_320_000); assert.equal(p.income, 320_000); assert.equal(p.gain, 0);
  assert.equal(balance(txs, W), 50_000_000 - 10_000_000); // the bank account never saw the interest
  assert.equal(stats(txs, '2027-01').inc, 320_000);
  assert.equal(incomeTx(d, 1, 'bsb', '2027-01-10').sub, 'Bunga');
  txs.push(tx(sellTx(d, p.units, 1, 0, 'bsb', '2028-01-10')));
  p = position(d, txs);
  assert.equal(p.units, 0); assert.equal(p.realized, 0);
  assert.equal(balance(txs, W), 50_000_000 + 320_000);
});

test('reksadana and emas bought for a rupiah total; units follow the price', () => {
  const rd: Asset = { ...base, id: 'rd', type: 'reksadana', name: 'RDPU', price: 1523.45 };
  const b = buyByAmount(rd, 1_000_000, 1523.45, 0, 'bsb', '2026-11-01');
  assert.equal(b.amount, 1_000_000);
  assert.equal(b.units, 656.4049);
  const exact = buyByAmount(rd, 1_000_000, 1523.45, 0, 'bsb', '2026-11-01', 656.4);
  assert.equal(exact.units, 656.4); assert.equal(exact.amount, 1_000_000);
  const txs = [tx(b)];
  const s = sellByAmount(rd, 500_000, 1600, 0, 'bsb', '2026-12-01');
  assert.equal(s.amount, 500_000); assert.equal(s.units, 312.5);
  txs.push(tx(s));
  assert.ok(!oversold(rd, txs));
  txs.push(tx(sellTx(rd, 400, 1600, 0, 'bsb', '2026-12-02')));
  assert.ok(oversold(rd, txs));
});

test('old deposito / bond records move to rupiah, once', () => {
  const d: Asset = { ...base, id: 'od', type: 'deposito', name: 'Depo lama', price: 10_000_000 };
  const old = [tx(buyTx(d, 1, 10_000_000, 0, 'bsb', '2026-01-01')), tx({ ...incomeTx(d, 30_000, 'bsb', '2026-02-01'), sub: 'Dividen & kupon' })];
  const before = position(d, old);
  const m = migrateAsset(d, old)!;
  assert.equal(m.asset.price, 1); assert.equal(m.asset.v, 2); assert.equal(m.asset.tax, 0.2);
  const fixed = old.map((t) => m.txs.find((x) => x.id === t.id) || t);
  assert.equal(fixed[0].units, 10_000_000); assert.equal(fixed[0].unitPrice, 1); assert.equal(fixed[1].sub, 'Bunga');
  const after = position(m.asset, fixed);
  assert.equal(after.value, before.value); assert.equal(after.cost, before.cost);
  assert.equal(migrateAsset(m.asset, fixed), null);
  // already "principal as units at Rp1": nothing to change in the transactions
  const ob: Asset = { ...base, id: 'ob', type: 'obligasi', name: 'ORI', price: 1 };
  const m2 = migrateAsset(ob, [tx(buyTx(ob, 5_000_000, 1, 0, 'bsb', '2026-01-01'))])!;
  assert.equal(m2.txs.length, 0); assert.equal(m2.asset.tax, 0.1);
  // other types only get the format mark
  assert.deepEqual(migrateAsset({ ...base, id: 'e', type: 'emas', name: 'Emas' }, [])!.txs, []);
});
