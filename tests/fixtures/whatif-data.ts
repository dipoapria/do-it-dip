// Made-up records for Dwit's what-ifs (stage 5c-1): the money-question records (salary 8jt, a bonus and fees in
// October, lunch 50rb every day, fuel on Mondays, rent 1,5jt fixed, the motorbike loan 500rb a month, a 3jt phone,
// 1jt set aside for the emergency fund), plus coffee on Monday, Wednesday and Friday (Kopi Kenangan 25rb) and kitchen
// groceries every Sunday (sayur dan bumbu 70rb). "Today" is Saturday 5 December 2026.
import type { Tx } from '../../src/model.ts';
import { addD } from '../../src/ask/when.ts';
import { ASSETS, DEBTS, GOALS, TODAY, TXS as BASE, WALLETS } from './money-data.ts';

export { ASSETS, DEBTS, GOALS, TODAY, WALLETS };
let n = 0;
const at = (date: string) => new Date(`${date}T12:00:00`).getTime();
const out = (date: string, note: string, amount: number, cat: string, sub: string): Tx => ({ id: 'w' + ++n, date, type: 'out', cat, sub, amount, wallet: 'bsb', to: null, note, book: 'pribadi', createdAt: at(date), updatedAt: 0 });
const days = (from: string, to: string) => { const o: string[] = []; for (let d = from; d <= to; d = addD(d, 1)) o.push(d); return o; };
const wd = (d: string) => new Date(d + 'T00:00:00Z').getUTCDay();

export const TXS: Tx[] = [
  ...BASE,
  ...days('2026-09-05', '2026-12-04').filter((d) => [1, 3, 5].includes(wd(d))).map((d) => out(d, 'kopi kenangan', 25_000, 'makan', 'Kopi & minuman')),
  ...days('2026-09-05', '2026-12-04').filter((d) => wd(d) === 0).map((d) => out(d, 'sayur dan bumbu', 70_000, 'belanja', 'Kebutuhan harian')),
];
