// Dwit stage 7: insights when Dwit opens — unusual spending this month (the same thing much pricier, one big
// transaction, a category above usual, a day far above the daily average), good news (a category below usual, a habit
// less often) and prices up; up to 3, warnings first; one transaction never makes three cards.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ask, insights, makeLex } from '../src/ask/index.ts';
import type { Tx, Wallet } from '../src/model.ts';

const TODAY = '2026-12-20';
const WALLETS: Wallet[] = [{ id: 'bsb', name: 'BSB', short: 'B', group: 'Bank', color: '#1E6FD9', init: 20_000_000, order: 0, aliases: ['bsb'], book: 'pribadi' }];
let n = 0;
const tx = (date: string, amount: number, note: string, cat: string, sub: string, o: Partial<Tx> = {}): Tx => ({ id: 'x' + ++n, date, type: 'out', cat, sub, amount, wallet: 'bsb', to: null, note, book: 'pribadi', createdAt: Date.parse(date + 'T12:00:00') + n, updatedAt: 0, ...o });
const d = (mk: string, day: number) => `${mk}-${String(day).padStart(2, '0')}`;
function data(dec: (mk: string) => Tx[]): Tx[] {
  const out: Tx[] = [];
  for (const mk of ['2026-09', '2026-10', '2026-11']) {
    for (let i = 1; i <= 28; i++) out.push(tx(d(mk, i), 25_000, 'makan siang', 'makan', 'Makan'));
    for (const i of [2, 6, 9, 13, 16, 20, 23, 27]) out.push(tx(d(mk, i), 25_000, 'kopi kenangan', 'makan', 'Kopi & minuman'));
    for (const i of [3, 10, 17, 24]) out.push(tx(d(mk, i), 30_000, 'bensin', 'transport', 'Bensin'));
    for (const i of [8, 22]) out.push(tx(d(mk, i), 100_000, 'indomaret', 'belanja', 'Kebutuhan harian'));
    for (const i of [5, 12, 19]) out.push(tx(d(mk, i), 150_000, 'nonton', 'hiburan', 'Nonton'));
    out.push(tx(d(mk, 15), 28_000, 'telur 1kg', 'belanja', 'Kebutuhan harian'));
    out.push(tx(d(mk, 1), 1_200_000, 'sewa kos', 'rumah', 'Sewa & kos', { fixed: true }));
  }
  return [...out, ...dec('2026-12')];
}
const usual = (mk: string) => [
  ...Array.from({ length: 19 }, (_, i) => tx(d(mk, i + 1), 25_000, 'makan siang', 'makan', 'Makan')),
  tx(d(mk, 2), 25_000, 'kopi kenangan', 'makan', 'Kopi & minuman'),
  ...[3, 10, 17].map((i) => tx(d(mk, i), 30_000, 'bensin', 'transport', 'Bensin')),
  tx(d(mk, 1), 1_200_000, 'sewa kos', 'rumah', 'Sewa & kos', { fixed: true }),
];
const TXS = data((mk) => [
  ...usual(mk),
  tx(d(mk, 10), 2_500_000, 'beli kulkas', 'belanja', 'Perabot'),
  tx(d(mk, 18), 90_000, 'bensin', 'transport', 'Bensin'),
  tx(d(mk, 15), 32_000, 'telur 1kg', 'belanja', 'Kebutuhan harian'),
]);
const all = (txs = TXS, today = TODAY) => insights(makeLex(txs, WALLETS), today, 'pribadi');
const line = (i: { kind: string; title: string; text: string }) => `${i.kind} | ${i.title} | ${i.text}`;

test('what stands out this month, warnings first', () => {
  assert.deepEqual(all().map(line), [
    'warn | Transaksi besar: beli kulkas | 2,5jt (10 Des) — biasanya transaksi Belanja ±100rb sekali (25×).',
    'warn | Bensin lebih mahal dari biasanya | 18 Des 90rb, biasanya ±30rb (3×).',
    'good | Hiburan lebih hemat 👍 | Bulan ini Rp0, biasanya ±450rb di tanggal segini (−100%).',
    'good | Kopi Kenangan lebih jarang 👍 | Bulan ini baru 1×, biasanya sudah ±5× di tanggal segini.',
    'price | Harga telur naik | 15 Des 32rb/kg, biasanya ±28rb/kg (+14%).',
  ]);
  // the kulkas is one card: not again as "Belanja lagi tinggi" or "Kamis 10 Des lebih boros"
  assert.equal(all().filter((i) => /Belanja lagi tinggi|lebih boros/.test(i.title)).length, 0);
});

test('a category above usual and a day far above average (without one big purchase)', () => {
  const txs = data((mk) => [...usual(mk), ...[4, 5, 6, 7, 8, 9].map((i) => tx(d(mk, i), 80_000, 'shopee', 'belanja', 'Belanja online')), tx(d(mk, 14), 90_000, 'martabak', 'makan', 'Jajan'), tx(d(mk, 14), 85_000, 'kado ulang tahun', 'sosial', 'Kondangan')]);
  const ins = all(txs);
  assert.ok(ins.some((i) => i.key === 'cat:belanja:2026-12' && i.text === 'Bulan ini 480rb, biasanya ±130rb di tanggal segini (+275%).'), ins.map(line).join('\n'));
  const day = ins.find((i) => i.key.startsWith('day:'))!;
  assert.equal(line(day), 'warn | Senin 14 Des lebih boros | Senin 14 Des habis 200rb — 3,6× rata-rata harianmu (±56rb).');
  // the same category or day signature changes only when it climbs further
  assert.equal(ins.find((i) => i.key === 'cat:belanja:2026-12')!.sig, '15');
});

test('no insights without a month of history; recurring and fixed costs never stand out', () => {
  assert.deepEqual(all(TXS.filter((t) => t.date >= '2026-11-25')), []);
  const rent = data((mk) => [...usual(mk), tx(d(mk, 5), 3_000_000, 'cicilan laptop', 'tagihan', 'Cicilan & paylater', { rec: 'r1' })]);
  assert.equal(all(rent).filter((i) => /laptop|Tagihan/i.test(i.title)).length, 0);
});

test('every card button is understood by Dwit', () => {
  const env = { today: TODAY, lex: makeLex(TXS, WALLETS), book: 'pribadi', books: ['pribadi'], nick: '', wallet: (id: string) => id, bookName: (id: string) => id, walletsFull: WALLETS, assets: [], debts: [], goals: [], budgets: {}, rules: [] };
  const txs2 = data((mk) => [...usual(mk), ...[4, 5, 6, 7, 8, 9].map((i) => tx(d(mk, i), 80_000, 'shopee', 'belanja', 'Belanja online')), tx(d(mk, 14), 90_000, 'martabak', 'makan', 'Jajan'), tx(d(mk, 14), 85_000, 'kado ulang tahun', 'sosial', 'Kondangan')]);
  for (const [txs, list] of [[TXS, all()], [txs2, all(txs2)]] as const) {
    const e = { ...env, lex: makeLex(txs as Tx[], WALLETS) };
    for (const i of list) { const a = ask(i.ask, e).answer; assert.ok(!['unknown', 'chat', 'soon'].includes(a.kind), `${i.ask} → ${a.kind}: ${a.text}`); }
  }
});
