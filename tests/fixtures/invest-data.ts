// Made-up investments for Dwit (stage 3c): shares bought through securities cash (RDN), one partly sold at a loss,
// a money-market fund, gold, a deposito and a bond with maturity dates, dividends / interest / coupons, and debts for
// net worth. Built with the app's own transaction helpers. "Today" is Thursday 3 December 2026.
import type { Tx, Wallet } from '../../src/model.ts';
import { buyByAmount, buyTx, incomeTx, sellTx, type Asset } from '../../src/invest.ts';
import type { Debt } from '../../src/plan.ts';

export const TODAY = '2026-12-03';
export const WALLETS: Wallet[] = [
  { id: 'bsb', name: 'BSB', short: 'B', group: 'Bank', color: '#1E6FD9', init: 30_000_000, order: 0, aliases: ['bsb'], book: 'pribadi' },
  { id: 'ipot', name: 'IPOT', short: 'I', group: 'Sekuritas', color: '#E5262A', init: 0, order: 1, aliases: ['ipot', 'rdn'], book: 'pribadi' },
];
const asset = (id: string, type: Asset['type'], name: string, code: string, price: number, priceAt: string, extra: Partial<Asset> = {}): Asset =>
  ({ id, type, name, code, price, priceAt, createdAt: 0, ...extra });
export const ASSETS: Asset[] = [
  asset('bbca', 'saham', 'BCA', 'BBCA', 9_500, '2026-12-03T09:00:00', { broker: 'ipot' }),
  asset('tlkm', 'saham', 'Telkom', 'TLKM', 2_700, '2026-11-20T09:00:00', { broker: 'ipot' }),
  asset('rdpu', 'reksadana', 'Sucorinvest Money Market', '', 1_500, '2026-12-01T00:00:00'),
  asset('emas', 'emas', 'Emas Antam', '', 1_400_000, '2026-12-02T00:00:00'),
  asset('depo', 'deposito', 'Deposito BSB 6 bulan', '', 1, '', { rate: 5.25, tenor: 6, start: '2026-07-12', maturity: '2027-01-12' }),
  asset('ori', 'obligasi', 'ORI025', 'ORI025', 1, '', { rate: 6.25, maturity: '2028-07-15' }),
];
const A = (id: string) => ASSETS.find((a) => a.id === id)!;
let n = 0;
const at = (date: string) => new Date(`${date}T12:00:00`).getTime();
const mk = (t: Omit<Tx, 'id' | 'createdAt' | 'updatedAt'>): Tx => ({ ...t, id: 'i' + ++n, createdAt: at(t.date), updatedAt: 0 });

export const TXS: Tx[] = [
  mk({ date: '2026-06-01', type: 'tf', cat: null, sub: null, amount: 5_000_000, wallet: 'bsb', to: 'ipot', note: 'Setor RDN', book: 'pribadi' }),
  mk(buyTx(A('bbca'), 200, 8_500, 2_550, 'ipot', '2026-06-10')),
  mk(buyTx(A('bbca'), 100, 9_000, 1_350, 'ipot', '2026-09-15')),
  mk(incomeTx(A('bbca'), 75_000, 'bsb', '2026-11-25')),
  mk(buyTx(A('tlkm'), 500, 3_200, 2_400, 'ipot', '2026-05-05')),
  mk(sellTx(A('tlkm'), 200, 2_900, 1_740, 'ipot', '2026-10-01')),
  mk(buyByAmount(A('rdpu'), 1_000_000, 1_450, 0, 'bsb', '2026-08-01')),
  mk(buyTx(A('emas'), 2, 1_250_000, 0, 'bsb', '2026-03-10')),
  mk(buyTx(A('depo'), 10_000_000, 1, 0, 'bsb', '2026-07-12')),
  mk(incomeTx(A('depo'), 218_750, 'bsb', '2026-11-12')),
  mk(buyTx(A('ori'), 5_000_000, 1, 0, 'bsb', '2026-07-20')),
  mk(incomeTx(A('ori'), 31_250, 'bsb', '2026-11-15')),
];
export const DEBTS: Debt[] = [
  { id: 'd1', kind: 'utang', name: 'Kredit motor', amount: 6_000_000, date: '2026-06-01', due: '2027-06-01', monthly: 500_000, wallet: '', note: '', createdAt: 0 },
  { id: 'd2', kind: 'piutang', name: 'Budi', amount: 500_000, date: '2026-11-01', due: '', monthly: 0, wallet: '', note: '', createdAt: 0 },
];
