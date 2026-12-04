// Made-up purchases for Dwit's shop comparisons (stage 2c): the same kinds of things at several shops (receipts and
// "di pasar" notes), two ride services, and two sellers. "Today" is Thursday 3 December 2026.
import type { Tx, Wallet } from '../../src/model.ts';

export const TODAY = '2026-12-03';
export const WALLETS: Wallet[] = [
  { id: 'tunai', name: 'Tunai', short: 'T', group: 'Tunai', color: '', init: 500_000, order: 0, aliases: ['tunai', 'cash'], book: 'pribadi' },
  { id: 'gopay', name: 'GoPay', short: 'G', group: 'E-wallet', color: '', init: 0, order: 1, aliases: ['gopay'], book: 'pribadi' },
];

let n = 0;
const at = (date: string, hour = 12) => new Date(`${date}T${String(hour).padStart(2, '0')}:00:00`).getTime();
function tx(date: string, note: string, amount: number, cat: string, sub: string, extra: Partial<Tx> = {}): Tx {
  return { id: 's' + ++n, date, type: 'out', cat, sub, amount, wallet: 'tunai', to: null, note, book: 'pribadi', createdAt: at(date), updatedAt: 0, ...extra };
}
const rcpt = (date: string, shop: string, items: { name: string; amount: number; qty?: number }[]) =>
  tx(date, `Belanja ${shop}`, items.reduce((s, i) => s + i.amount, 0), 'belanja', 'Kebutuhan harian', { rcptName: shop, items });

export const TXS: Tx[] = [
  rcpt('2026-08-10', 'Superindo', [{ name: 'Gula Pasir 1 kg', amount: 16000 }]),
  rcpt('2026-10-20', 'Indomaret', [{ name: 'Gula Pasir 1 kg', amount: 17500 }, { name: 'Susu Ultra 1 L', amount: 19000 }, { name: 'Telur 1 kg', amount: 28000 }]),
  rcpt('2026-11-15', 'Indomaret', [{ name: 'Gula Pasir 1 kg', amount: 18000 }, { name: 'Beras Pandan Wangi 5 kg', amount: 78000 }]),
  rcpt('2026-11-25', 'Alfamart', [{ name: 'Gula Pasir 2 kg', amount: 34000 }, { name: 'Susu Ultra 1 L', amount: 18500 }, { name: 'Beras Pandan Wangi 10 kg', amount: 150000 }, { name: 'Telur Ayam 1/2 kg', amount: 15000 }]),
  tx('2026-11-28', 'gula di pasar 1/2 kg', 8000, 'belanja', 'Kebutuhan harian'),
  tx('2026-11-01', 'gula 1 kg', 17000, 'belanja', 'Kebutuhan harian'),          // no shop noted
  // rides
  tx('2026-11-03', 'gojek ke kantor', 18000, 'transport', 'Ojek online', { wallet: 'gopay' }),
  tx('2026-11-17', 'gojek ke kantor', 20000, 'transport', 'Ojek online', { wallet: 'gopay' }),
  tx('2026-11-20', 'gojek ke stasiun', 30000, 'transport', 'Ojek online', { wallet: 'gopay' }),
  tx('2026-11-10', 'grab ke kantor', 22000, 'transport', 'Ojek online'),
  tx('2026-11-24', 'grab ke stasiun', 25000, 'transport', 'Ojek online'),
  // sellers
  tx('2026-10-14', 'bakso pak budi', 16000, 'makan', 'Makan'),
  tx('2026-11-28', 'bakso pak budi', 18000, 'makan', 'Makan'),
  tx('2026-11-30', 'bakso solo', 15000, 'makan', 'Makan'),
];
