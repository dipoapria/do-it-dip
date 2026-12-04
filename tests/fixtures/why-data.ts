// Made-up records for Dwit's "kenapa" (stage 5b-1). "Today" is Sunday 20 December 2026. Every month the same habit on
// days 1–20: lunch 20x 30rb, Kopi Kenangan 7x 25rb, fuel 3x 100rb, the cinema 2x 50rb, rent 1,5jt (fixed). November
// also had a new fridge (1,5jt). December so far: lunch dearer (36rb), coffee more often (12x), fuel dearer (130rb),
// no cinema, a motorbike service (600rb) and a first visit to Sushi Tei (280rb). `PHONE` is a new phone on 15 Dec.
import type { Tx, Wallet } from '../../src/model.ts';

export const TODAY = '2026-12-20';
export const WALLETS: Wallet[] = [{ id: 'tunai', name: 'Tunai', short: 'T', group: 'Tunai', color: '', init: 50_000_000, order: 0, aliases: ['tunai'], book: 'pribadi' }];
export const BUDGETS = { makan: 1_200_000 };

let n = 0;
const at = (date: string) => new Date(`${date}T12:00:00`).getTime();
const out = (date: string, note: string, amount: number, cat: string, sub: string, fixed = false): Tx =>
  ({ id: 'y' + ++n, date, type: 'out', cat, sub, amount, wallet: 'tunai', to: null, note, book: 'pribadi', createdAt: at(date), updatedAt: 0, ...(fixed ? { fixed: true } : {}) });
const d2 = (m: string, d: number) => `${m}-${String(d).padStart(2, '0')}`;

function month(m: string, dec = false): Tx[] {
  const o: Tx[] = [out(d2(m, 1), 'sewa kos', 1_500_000, 'rumah', 'Sewa', true)];
  for (let d = 1; d <= 20; d++) o.push(out(d2(m, d), 'makan siang', dec ? 36_000 : 30_000, 'makan', 'Makan'));
  for (const d of dec ? [1, 2, 3, 5, 6, 8, 9, 11, 13, 15, 17, 19] : [2, 5, 8, 11, 14, 17, 19]) o.push(out(d2(m, d), 'kopi kenangan', 25_000, 'makan', 'Kopi & minuman'));
  for (const d of [4, 11, 18]) o.push(out(d2(m, d), 'bensin pertamax', dec ? 130_000 : 100_000, 'transport', 'Bensin'));
  if (!dec) for (const d of [6, 13]) o.push(out(d2(m, d), 'nonton bioskop', 50_000, 'hiburan', 'Nonton'));
  return o;
}
export const TXS: Tx[] = [
  ...month('2026-08'), ...month('2026-09'), ...month('2026-10'), ...month('2026-11'),
  out('2026-11-10', 'beli kulkas', 1_500_000, 'belanja', 'Elektronik'),
  ...month('2026-12', true),
  out('2026-12-12', 'servis motor', 600_000, 'transport', 'Servis'),
  out('2026-12-14', 'sushi tei', 280_000, 'makan', 'Makan'),
];
export const PHONE: Tx = out('2026-12-15', 'beli hp baru', 3_500_000, 'belanja', 'Elektronik');
