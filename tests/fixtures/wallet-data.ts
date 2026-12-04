// Made-up wallets for Dwit's wallet questions (stage 3b): transfers with admin fees, a monthly bank fee, securities
// cash (RDN), a balance adjustment, and balance checks. "Today" is Thursday 3 December 2026.
import type { Tx, Wallet } from '../../src/model.ts';

export const TODAY = '2026-12-03';
export const WALLETS: Wallet[] = [
  { id: 'tunai', name: 'Tunai', short: 'T', group: 'Tunai', color: '#0F9D58', init: 300_000, order: 0, aliases: ['tunai', 'cash'], book: 'pribadi' },
  { id: 'bsb', name: 'BSB', short: 'B', group: 'Bank', color: '#1E6FD9', init: 5_000_000, order: 1, aliases: ['bsb'], book: 'pribadi' },
  { id: 'gopay', name: 'GoPay', short: 'G', group: 'E-wallet', color: '#00AED6', init: 0, order: 2, aliases: ['gopay'], book: 'pribadi' },
  { id: 'ovo', name: 'OVO', short: 'O', group: 'E-wallet', color: '#4C2A86', init: 0, order: 3, aliases: ['ovo'], book: 'pribadi' },
  { id: 'ipot', name: 'IPOT', short: 'I', group: 'Sekuritas', color: '#E5262A', init: 0, order: 4, aliases: ['ipot', 'rdn'], book: 'pribadi' },
];

let n = 0;
const at = (date: string, hour = 12) => new Date(`${date}T${String(hour).padStart(2, '0')}:00:00`).getTime();
function tx(date: string, note: string, amount: number, extra: Partial<Tx>): Tx {
  return { id: 'w' + ++n, date, type: 'out', cat: null, sub: null, amount, wallet: 'tunai', to: null, note, book: 'pribadi', createdAt: at(date), updatedAt: 0, ...extra };
}
const out = (date: string, note: string, amount: number, wallet: string, cat: string, sub: string, extra: Partial<Tx> = {}) => tx(date, note, amount, { wallet, cat, sub, ...extra });
const tf = (id: string, date: string, amount: number, from: string, to: string, note = 'Transfer') => ({ ...tx(date, note, amount, { type: 'tf', wallet: from, to }), id });
const fee = (date: string, amount: number, of: string, from = 'bsb') => out(date, 'Biaya transfer', amount, from, 'biaya', 'Biaya transfer', { feeOf: of });

export const TXS: Tx[] = [
  tx('2026-11-25', 'Gaji November', 8_000_000, { type: 'in', wallet: 'bsb', cat: 'gaji', sub: 'Gaji bulanan' }),
  tf('t1', '2026-11-26', 200_000, 'bsb', 'gopay', 'Isi saldo GoPay'), fee('2026-11-26', 2_500, 't1'),
  tf('t2', '2026-11-10', 100_000, 'bsb', 'gopay', 'Isi saldo GoPay'), fee('2026-11-10', 2_500, 't2'),
  tf('t3', '2026-12-02', 50_000, 'bsb', 'ovo', 'Isi saldo OVO'), fee('2026-12-02', 1_000, 't3'),
  tf('t4', '2026-11-15', 1_000_000, 'bsb', 'ipot', 'Setor RDN'),
  out('2026-11-20', 'biaya bulanan rekening', 12_500, 'bsb', 'biaya', 'Biaya bulanan'),
  out('2026-11-28', 'gojek ke kantor', 18_000, 'gopay', 'transport', 'Ojek online'),
  out('2026-11-29', 'kopi', 25_000, 'gopay', 'makan', 'Kopi & minuman'),
  out('2026-12-01', 'bakso', 15_000, 'tunai', 'makan', 'Makan'),
  out('2026-12-02', 'sewa kos', 1_500_000, 'bsb', 'rumah', 'Sewa & kos', { fixed: true }),
  out('2026-11-30', 'Selisih saldo', 5_000, 'tunai', 'selisih', 'Tidak tercatat', { adj: true }),
  out('2026-12-03', 'es teh', 5_000, 'ovo', 'makan', 'Kopi & minuman'),
];
const ms = (d: string) => new Date(`${d}T19:00:00`).getTime();
export const RECON = { gopay: { at: ms('2026-12-01'), real: 257_000, gap: 0 }, bsb: { at: ms('2026-11-20'), real: 11_682_500, gap: -12_500 } };
