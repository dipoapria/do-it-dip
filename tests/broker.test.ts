import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseLine, type ParseCtx } from '../src/parser.ts';
import { DEFAULT_WALLETS, type Tx, type Wallet } from '../src/model.ts';
import { balance } from '../src/stats.ts';
import { buyTx, type Asset } from '../src/invest.ts';

const ctx: ParseCtx = {
  today: '2026-11-30',
  learned: {},
  wallets: [...DEFAULT_WALLETS.map((w) => ({ id: w.id, aliases: w.aliases })), { id: 'ipot', aliases: ['ipot', 'kas ipot', 'rdn ipot', 'indo premier', 'rdn', 'sekuritas'] }],
  defaults: { bank: 'bsb', cash: 'tunai' },
};

test('sentences move money in and out of the securities cash', () => {
  const a = parseLine('topup ipot 2jt dari bsb admin 2500', ctx);
  assert.deepEqual([a.type, a.wallet, a.to, a.amount, a.fee], ['tf', 'bsb', 'ipot', 2000000, 2500]);
  const b = parseLine('tarik ipot 500rb ke bsb', ctx);
  assert.deepEqual([b.type, b.wallet, b.to, b.amount], ['tf', 'ipot', 'bsb', 500000]);
  const c = parseLine('transfer ke rdn 1jt dari gopay', ctx);
  assert.deepEqual([c.type, c.wallet, c.to], ['tf', 'gopay', 'ipot']);
});

test('what was not spent on shares stays in the securities cash', () => {
  const ipot: Wallet = { id: 'ipot', name: 'IPOT', short: 'IPOT', group: 'Sekuritas', color: '#0EA5E9', init: 150000, order: 90, aliases: ['ipot'], book: 'pribadi' };
  const bsb: Wallet = { ...DEFAULT_WALLETS[0], init: 5000000, book: 'pribadi' } as Wallet;
  const asset: Asset = { id: 'a1', type: 'saham', name: 'BBCA', code: 'BBCA', price: 9000, priceAt: '', createdAt: 1, broker: 'ipot' };
  const t = (o: Partial<Tx>): Tx => ({ id: Math.random().toString(36), date: '2026-11-30', type: 'tf', cat: null, sub: null, amount: 0, wallet: 'bsb', to: 'ipot', note: '', book: 'pribadi', createdAt: 1, updatedAt: 1, ...o });
  const txs = [t({ amount: 1000000 }), { ...buyTx(asset, 100, 9000, 2700, 'ipot', '2026-11-30'), id: 'b', createdAt: 1, updatedAt: 1 } as Tx];
  assert.equal(balance(txs, bsb), 4000000);
  assert.equal(balance(txs, ipot), 150000 + 1000000 - 902700); // 247.300 still at IPOT
});
