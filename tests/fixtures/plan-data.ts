// Made-up budgets, savings goals and debts for Dwit (stage 3d), with the app's own debt helpers. "Today" is Tuesday
// 15 December 2026: half the month has passed, so the budget pace means something.
import type { Tx, Wallet } from '../../src/model.ts';
import { openingTx, paymentTx, type Debt, type Goal } from '../../src/plan.ts';

export const TODAY = '2026-12-15';
export const WALLETS: Wallet[] = [
  { id: 'bsb', name: 'BSB', short: 'B', group: 'Bank', color: '#1E6FD9', init: 20_000_000, order: 0, aliases: ['bsb'], book: 'pribadi' },
  { id: 'tunai', name: 'Tunai', short: 'T', group: 'Tunai', color: '#0F9D58', init: 500_000, order: 1, aliases: ['tunai'], book: 'pribadi' },
];
export const BUDGETS = { makan: 1_500_000, transport: 600_000, hiburan: 200_000, belanja: 1_000_000 };
export const DEBTS: Debt[] = [
  { id: 'd1', kind: 'utang', name: 'Kredit motor', amount: 6_000_000, date: '2026-07-01', due: '2027-06-01', monthly: 500_000, wallet: '', note: '', createdAt: 0 },
  { id: 'd2', kind: 'piutang', name: 'Budi', amount: 500_000, date: '2026-11-01', due: '', monthly: 0, wallet: '', note: '', createdAt: 0 },
  { id: 'd3', kind: 'utang', name: 'Pinjam ke Ani', amount: 1_000_000, date: '2026-09-01', due: '', monthly: 0, wallet: 'bsb', note: '', createdAt: 0 },
];
const g = (id: string, name: string, target: number, deadline: string, log: [string, number][], done = false): Goal =>
  ({ id, name, icon: 'piggy-bank', color: '#13A894', target, deadline, log: log.map(([date, amount]) => ({ date, amount })), done, createdAt: 0 });
export const GOALS: Goal[] = [
  g('g1', 'Dana darurat', 18_000_000, '2027-06-30', [['2026-06-01', 3_000_000], ['2026-09-10', 1_000_000], ['2026-10-10', 1_000_000], ['2026-11-10', 1_000_000], ['2026-12-05', 1_000_000]]),
  g('g2', 'Liburan Bali', 5_000_000, '', [['2026-11-20', 1_000_000]]),
  g('g3', 'Laptop', 10_000_000, '', [['2026-05-01', 10_000_000]], true),
];

let n = 0;
const at = (date: string) => new Date(`${date}T12:00:00`).getTime();
const mk = (t: Omit<Tx, 'id' | 'createdAt' | 'updatedAt'>): Tx => ({ ...t, id: 'p' + ++n, createdAt: at(t.date), updatedAt: 0 });
const out = (date: string, note: string, amount: number, cat: string, sub: string) => mk({ date, type: 'out', cat, sub, amount, wallet: 'tunai', to: null, note, book: 'pribadi' });
const gaji = (date: string) => mk({ date, type: 'in', cat: 'gaji', sub: 'Gaji bulanan', amount: 8_000_000, wallet: 'bsb', to: null, note: 'Gaji', book: 'pribadi' });

export const TXS: Tx[] = [
  gaji('2026-09-25'), gaji('2026-10-25'), gaji('2026-11-25'),
  // December so far: food 1,05jt (of 1,5jt), transport 650rb (of 600rb), fun 40rb, shopping 300rb
  out('2026-12-02', 'makan siang', 350_000, 'makan', 'Makan'), out('2026-12-08', 'makan keluarga', 400_000, 'makan', 'Makan'), out('2026-12-14', 'kopi dan jajan', 300_000, 'makan', 'Jajan'),
  out('2026-12-03', 'bensin', 250_000, 'transport', 'Bensin'), out('2026-12-10', 'servis ringan', 400_000, 'transport', 'Servis'),
  out('2026-12-06', 'nonton', 40_000, 'hiburan', 'Nonton'),
  out('2026-12-12', 'belanja bulanan', 300_000, 'belanja', 'Kebutuhan harian'),
  // the motorbike instalments, a cash loan and its repayment
  ...['2026-08-01', '2026-09-01', '2026-10-01', '2026-11-01'].map((d) => mk(paymentTx(DEBTS[0], 500_000, 'bsb', d))),
  mk(openingTx(DEBTS[2])!), mk(paymentTx(DEBTS[2], 1_000_000, 'bsb', '2026-10-01')),
];
