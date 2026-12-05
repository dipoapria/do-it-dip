// Made-up records for Dwit's saving tips (stage 5d-1). "Today" is Sunday 20 December 2026; habits run steadily from
// July: lunch every day (30rb), Kopi Kenangan on Monday, Wednesday and Friday (25rb) — only Mondays in October —, a
// Gojek ride on Tuesday and Thursday (20rb), fuel on the 3rd and 17th (100rb, none in December), eggs at Alfamart
// on the 10th (2kg, 68rb) and once at Indomaret (2kg, 56rb), Spotify on the 15th (55rb), Netflix on the schedule
// (54rb), kopi sachet on Saturdays in December (5rb), and new clothes on 5 December (600rb).
import type { Tx, Wallet } from '../../src/model.ts';
import type { Rule } from '../../src/recurring.ts';
import { addD } from '../../src/ask/when.ts';

export const TODAY = '2026-12-20';
export const WALLETS: Wallet[] = [{ id: 'tunai', name: 'Tunai', short: 'T', group: 'Tunai', color: '', init: 30_000_000, order: 0, aliases: ['tunai'], book: 'pribadi' }];
export const RULES: Rule[] = [{ id: 'r1', type: 'out', amount: 54_000, cat: 'hiburan', sub: 'Langganan', wallet: 'tunai', to: null, note: 'Netflix', book: 'pribadi', every: 'month', day: 12, auto: true, last: '2026-12-12', active: true, createdAt: 0 }];

let n = 0;
const at = (date: string) => new Date(`${date}T12:00:00`).getTime();
const out = (date: string, note: string, amount: number, cat: string, sub: string, x: Partial<Tx> = {}): Tx => ({ id: 't' + ++n, date, type: 'out', cat, sub, amount, wallet: 'tunai', to: null, note, book: 'pribadi', createdAt: at(date), updatedAt: 0, ...x });
const days = (from: string, to: string) => { const o: string[] = []; for (let d = from; d <= to; d = addD(d, 1)) o.push(d); return o; };
const wd = (d: string) => new Date(d + 'T00:00:00Z').getUTCDay();
const all = days('2026-07-01', '2026-12-19');

export const TXS: Tx[] = [
  ...all.map((d) => out(d, 'makan siang', 30_000, 'makan', 'Makan')),
  ...all.filter((d) => (d.startsWith('2026-10') ? wd(d) === 1 : [1, 3, 5].includes(wd(d)))).map((d) => out(d, 'kopi kenangan', 25_000, 'makan', 'Kopi & minuman')),
  ...all.filter((d) => [2, 4].includes(wd(d))).map((d) => out(d, 'gojek ke kantor', 20_000, 'transport', 'Ojek online')),
  ...all.filter((d) => !d.startsWith('2026-12') && ['03', '17'].includes(d.slice(8))).map((d) => out(d, 'bensin', 100_000, 'transport', 'Bensin')),
  ...all.filter((d) => d.slice(8) === '10').map((d) => out(d, 'telur 2kg di alfamart', 68_000, 'belanja', 'Kebutuhan harian')),
  out('2026-12-15', 'telur 2kg di indomaret', 56_000, 'belanja', 'Kebutuhan harian'),
  ...all.filter((d) => d.slice(8) === '15').map((d) => out(d, 'spotify', 55_000, 'hiburan', 'Langganan')),
  ...all.filter((d) => d.slice(8) === '12').map((d) => out(d, 'Netflix', 54_000, 'hiburan', 'Langganan', { rec: 'r1' })),
  ...all.filter((d) => d.startsWith('2026-12') && wd(d) === 6).map((d) => out(d, 'kopi sachet', 5_000, 'makan', 'Kopi & minuman')),
  out('2026-12-05', 'beli baju', 600_000, 'belanja', 'Pakaian'),
];
