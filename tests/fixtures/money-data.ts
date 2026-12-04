// Made-up records for Dwit's money questions (stage 5b-2). "Today" is Saturday 5 December 2026. Salary 8jt (23 Oct,
// 25 Nov); October also had a 2jt bonus and two 750rb fees, November one fee. Lunch every day (50rb), fuel on Mondays,
// rent on the 28th (fixed), the motorbike loan paid on the 1st, a phone on 15 Nov, 2jt moved to Ajaib on 27 Nov and
// spent on BBCA there, gold bought straight from BSB in September, and 1jt set aside for the emergency fund on 26 Nov.
import type { Tx, Wallet } from '../../src/model.ts';
import type { Asset } from '../../src/invest.ts';
import { buyTx } from '../../src/invest.ts';
import { paymentTx, type Debt, type Goal } from '../../src/plan.ts';
import { addD } from '../../src/ask/when.ts';

export const TODAY = '2026-12-05';
export const WALLETS: Wallet[] = [
  { id: 'bsb', name: 'BSB', short: 'B', group: 'Bank', color: '#1E6FD9', init: 12_000_000, order: 0, aliases: ['bsb'], book: 'pribadi' },
  { id: 'tunai', name: 'Tunai', short: 'T', group: 'Tunai', color: '#0F9D58', init: 500_000, order: 1, aliases: ['tunai'], book: 'pribadi' },
  { id: 'ajaib', name: 'Ajaib', short: 'A', group: 'Sekuritas', color: '#0EA5E9', init: 0, order: 90, aliases: ['ajaib'], book: 'pribadi' },
];
export const ASSETS: Asset[] = [
  { id: 'bbca', type: 'saham', name: 'Bank Central Asia', code: 'BBCA', price: 9_200, priceAt: '2026-12-04T10:00:00', createdAt: 0, broker: 'ajaib' },
  { id: 'emas', type: 'emas', name: 'Emas Antam', code: '', price: 1_400_000, priceAt: '2026-12-04T10:00:00', createdAt: 0 },
];
export const DEBTS: Debt[] = [{ id: 'd1', kind: 'utang', name: 'Kredit motor', amount: 6_000_000, date: '2026-06-01', due: '2027-06-01', monthly: 500_000, wallet: '', note: '', createdAt: 0 }];
export const GOALS: Goal[] = [{ id: 'g1', name: 'Dana darurat', icon: 'piggy-bank', color: '#13A894', target: 10_000_000, deadline: '', log: [{ date: '2026-11-26', amount: 1_000_000 }], done: false, createdAt: 0 }];

let n = 0;
const at = (date: string) => new Date(`${date}T12:00:00`).getTime();
const mk = (t: Omit<Tx, 'id' | 'createdAt' | 'updatedAt'>): Tx => ({ ...t, id: 'm' + ++n, createdAt: at(t.date), updatedAt: 0 });
const out = (date: string, note: string, amount: number, cat: string, sub: string, x: Partial<Tx> = {}) => mk({ date, type: 'out', cat, sub, amount, wallet: 'bsb', to: null, note, book: 'pribadi', ...x });
const inc = (date: string, note: string, amount: number, cat: string, sub: string) => mk({ date, type: 'in', cat, sub, amount, wallet: 'bsb', to: null, note, book: 'pribadi' });
const days = (from: string, to: string) => { const o: string[] = []; for (let d = from; d <= to; d = addD(d, 1)) o.push(d); return o; };

export const TXS: Tx[] = [
  inc('2026-09-25', 'Gaji', 8_000_000, 'gaji', 'Gaji bulanan'), inc('2026-10-23', 'Gaji', 8_000_000, 'gaji', 'Gaji bulanan'), inc('2026-11-25', 'Gaji', 8_000_000, 'gaji', 'Gaji bulanan'),
  inc('2026-10-24', 'bonus kinerja', 2_000_000, 'bonus', 'Bonus'), inc('2026-10-08', 'honor desain logo', 750_000, 'bonus', 'Honor'), inc('2026-10-20', 'honor desain web', 750_000, 'bonus', 'Honor'),
  inc('2026-11-10', 'honor desain logo', 750_000, 'bonus', 'Honor'),
  ...days('2026-09-26', TODAY).map((d) => out(d, 'makan siang', 50_000, 'makan', 'Makan', { wallet: d.endsWith('5') ? 'tunai' : 'bsb' })),
  ...days('2026-09-26', TODAY).filter((d) => new Date(d + 'T00:00:00Z').getUTCDay() === 1).map((d) => out(d, 'bensin', 100_000, 'transport', 'Bensin')),
  ...['2026-09-28', '2026-10-28', '2026-11-28'].map((d) => out(d, 'sewa kos', 1_500_000, 'rumah', 'Sewa', { fixed: true })),
  ...['2026-07-01', '2026-08-01', '2026-09-01', '2026-10-01', '2026-11-01', '2026-12-01'].map((d) => mk(paymentTx(DEBTS[0], 500_000, 'bsb', d))),
  out('2026-11-15', 'beli hp baru', 3_000_000, 'belanja', 'Elektronik'),
  // investments: gold from BSB; cash to Ajaib, then BBCA (500 shares at 9.600 in October, 200 at 10.000 on 27 Nov)
  mk(buyTx(ASSETS[1], 5, 1_300_000, 0, 'bsb', '2026-09-01')),
  mk({ date: '2026-09-30', type: 'tf', cat: null, sub: null, amount: 4_800_000, wallet: 'bsb', to: 'ajaib', note: 'Isi kas Ajaib', book: 'pribadi' }),
  mk(buyTx(ASSETS[0], 500, 9_600, 0, 'ajaib', '2026-10-01')),
  mk({ date: '2026-11-27', type: 'tf', cat: null, sub: null, amount: 2_000_000, wallet: 'bsb', to: 'ajaib', note: 'Isi kas Ajaib', book: 'pribadi' }),
  mk(buyTx(ASSETS[0], 200, 10_000, 0, 'ajaib', '2026-11-27')),
];
