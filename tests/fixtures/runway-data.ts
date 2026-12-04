// Made-up records for Dwit's runway (stage 5a). "Today" is Saturday 5 December 2026; salary (8jt, Jadwal rutin "Gaji",
// the 25th) came on Friday 23 Oct when the 25th was a Sunday. Bills on the schedule (electricity, Netflix), a
// motorbike loan paid on the 10th, rent and wifi marked fixed without a schedule, a bond paying its coupon into BSB on
// the 15th, a food budget, a savings goal, securities cash, and a big one-off (a new phone) in October.
import type { Tx, Wallet } from '../../src/model.ts';
import type { Rule } from '../../src/recurring.ts';
import type { Asset } from '../../src/invest.ts';
import { invWallet } from '../../src/invest.ts';
import { paymentTx, type Debt, type Goal } from '../../src/plan.ts';
import { addD } from '../../src/ask/when.ts';

export const TODAY = '2026-12-05';
export const WALLETS: Wallet[] = [
  { id: 'bsb', name: 'BSB', short: 'B', group: 'Bank', color: '#1E6FD9', init: 2_000_000, order: 0, aliases: ['bsb'], book: 'pribadi' },
  { id: 'tunai', name: 'Tunai', short: 'T', group: 'Tunai', color: '#0F9D58', init: 300_000, order: 1, aliases: ['tunai'], book: 'pribadi' },
  { id: 'ajaib', name: 'Ajaib', short: 'A', group: 'Sekuritas', color: '#0EA5E9', init: 500_000, order: 90, aliases: ['ajaib'], book: 'pribadi' },
];
export const BUDGETS = { makan: 1_500_000 };
export const GOALS: Goal[] = [{ id: 'g1', name: 'Dana darurat', icon: 'piggy-bank', color: '#13A894', target: 10_000_000, deadline: '', log: [{ date: '2026-11-26', amount: 1_000_000 }], done: false, createdAt: 0 }];
export const DEBTS: Debt[] = [{ id: 'd1', kind: 'utang', name: 'Kredit motor', amount: 6_000_000, date: '2026-06-10', due: '2027-06-10', monthly: 500_000, wallet: '', note: '', createdAt: 0 }];
const born = new Date('2026-08-01T08:00:00').getTime();
const rule = (id: string, type: Rule['type'], amount: number, cat: string, sub: string, note: string, day: number, last: string): Rule =>
  ({ id, type, amount, cat, sub, wallet: 'bsb', to: null, note, book: 'pribadi', every: 'month', day, auto: type === 'in', last, active: true, createdAt: born });
export const RULES: Rule[] = [
  rule('r1', 'in', 8_000_000, 'gaji', 'Gaji bulanan', 'Gaji', 25, '2026-11-25'),
  rule('r2', 'out', 300_000, 'tagihan', 'Listrik', 'Token listrik', 20, '2026-11-20'),
  rule('r3', 'out', 54_000, 'hiburan', 'Langganan', 'Netflix', 12, '2026-11-12'),
];
export const ASSETS: Asset[] = [{ id: 'ori', type: 'obligasi', name: 'ORI026', code: 'ORI026', price: 1, priceAt: '', createdAt: 0, rate: 6, start: '2026-09-01', maturity: '2029-09-15', payTo: 'bsb', tax: 0.1, payDay: 15, auto: true, paidTo: '2026-11-15', v: 2 }];

let n = 0;
const at = (date: string) => new Date(`${date}T12:00:00`).getTime();
const mk = (t: Omit<Tx, 'id' | 'createdAt' | 'updatedAt'>): Tx => ({ ...t, id: 'w' + ++n, createdAt: at(t.date), updatedAt: 0 });
const out = (date: string, note: string, amount: number, cat: string, sub: string, x: Partial<Tx> = {}) => mk({ date, type: 'out', cat, sub, amount, wallet: 'bsb', to: null, note, book: 'pribadi', ...x });
const days = (from: string, to: string) => { const o: string[] = []; for (let d = from; d <= to; d = addD(d, 1)) o.push(d); return o; };

export const TXS: Tx[] = [
  ...['2026-08-25', '2026-09-25', '2026-10-23', '2026-11-25'].map((d) => mk({ date: d, type: 'in', cat: 'gaji', sub: 'Gaji bulanan', amount: 8_000_000, wallet: 'bsb', to: null, note: 'Gaji', book: 'pribadi', rec: d === '2026-08-25' ? undefined : 'r1' })),
  // the habit: lunch every day, fuel on Mondays (3 months before today)
  ...days('2026-09-05', '2026-12-04').map((d) => out(d, 'makan siang', 40_000, 'makan', 'Makan')),
  ...days('2026-09-05', '2026-12-04').filter((d) => new Date(d + 'T00:00:00Z').getUTCDay() === 1).map((d) => out(d, 'bensin', 100_000, 'transport', 'Bensin')),
  out('2026-10-12', 'beli hp baru', 3_500_000, 'belanja', 'Elektronik'),
  // schedules, fixed costs, the loan
  ...['2026-09-20', '2026-10-20', '2026-11-20'].map((d) => out(d, 'Token listrik', 300_000, 'tagihan', 'Listrik', { rec: 'r2' })),
  ...['2026-09-12', '2026-10-12', '2026-11-12'].map((d) => out(d, 'Netflix', 54_000, 'hiburan', 'Langganan', { rec: 'r3' })),
  ...['2026-09-28', '2026-10-28', '2026-11-28'].map((d) => out(d, 'sewa kos', 1_200_000, 'rumah', 'Sewa', { fixed: true })),
  ...['2026-09-15', '2026-10-15', '2026-11-15'].map((d) => out(d, 'wifi', 350_000, 'tagihan', 'Internet', { fixed: true })),
  ...['2026-07-10', '2026-08-10', '2026-09-10', '2026-10-10', '2026-11-10'].map((d) => mk(paymentTx(DEBTS[0], 500_000, 'bsb', d))),
  // the bond (10jt from BSB)
  mk({ date: '2026-09-01', type: 'tf', cat: null, sub: null, amount: 10_000_000, wallet: 'bsb', to: invWallet('ori'), note: 'Beli ORI026', book: 'pribadi', inv: 'ori', units: 10_000_000, unitPrice: 1 }),
  // today so far
  out(TODAY, 'makan siang', 20_000, 'makan', 'Makan', { wallet: 'tunai' }),
];
