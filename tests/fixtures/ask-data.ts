// Made-up records that look like real use, for Dwit's question bank. "Today" is Thursday 3 December 2026.
import type { Tx, Wallet } from '../../src/model.ts';

export const TODAY = '2026-12-03';
export const WALLETS: Wallet[] = [
  { id: 'tunai', name: 'Tunai', short: 'T', group: 'Tunai', color: '', init: 500_000, order: 0, aliases: ['tunai', 'cash', 'kes'], book: 'pribadi' },
  { id: 'bsb', name: 'BSB', short: 'B', group: 'Bank', color: '', init: 5_000_000, order: 1, aliases: ['bsb', 'bank sumsel'], book: 'pribadi' },
  { id: 'gopay', name: 'GoPay', short: 'G', group: 'E-wallet', color: '', init: 0, order: 2, aliases: ['gopay', 'gopai', 'go pay'], book: 'pribadi' },
  { id: 'ovo', name: 'OVO', short: 'O', group: 'E-wallet', color: '', init: 0, order: 3, aliases: ['ovo'], book: 'pribadi' },
];

let n = 0;
const at = (date: string, hour = 12) => new Date(`${date}T${String(hour).padStart(2, '0')}:00:00`).getTime();
function tx(date: string, note: string, amount: number, cat: string | null, sub: string | null, extra: Partial<Tx> = {}): Tx {
  const t: Tx = { id: 'x' + ++n, date, type: 'out', cat, sub, amount, wallet: 'tunai', to: null, note, book: 'pribadi', createdAt: at(date), updatedAt: 0, ...extra };
  return t;
}
const inc = (date: string, note: string, amount: number, cat: string, sub: string, extra: Partial<Tx> = {}) => tx(date, note, amount, cat, sub, { type: 'in', wallet: 'bsb', ...extra });

export const TXS: Tx[] = [
  // bakso: Pak Budi (prices go up) and Bakso Solo
  tx('2026-06-10', 'bakso pak budi', 15000, 'makan', 'Makan'),
  tx('2026-07-15', 'Bakso Pak Budi', 15000, 'makan', 'Makan'),
  tx('2026-08-20', 'bakso pak budi', 15000, 'makan', 'Makan'),
  tx('2026-09-02', 'bakso pak budi 2 porsi', 30000, 'makan', 'Makan'),
  tx('2026-10-14', 'bakso pak budi', 16000, 'makan', 'Makan'),
  tx('2026-10-05', 'bakso solo', 20000, 'makan', 'Makan'),
  tx('2026-11-28', 'Bakso Pak Budi', 18000, 'makan', 'Makan', { wallet: 'gopay' }),
  tx('2026-12-01', 'Bakso solo', 15000, 'makan', 'Makan'),
  // coffee
  tx('2026-09-12', 'kopi janji jiwa', 25000, 'makan', 'Kopi & minuman', { wallet: 'gopay' }),
  tx('2026-10-01', 'kopi janji jiwa', 25000, 'makan', 'Kopi & minuman', { wallet: 'gopay' }),
  tx('2026-10-22', 'kopi kenangan', 22000, 'makan', 'Kopi & minuman', { wallet: 'ovo' }),
  tx('2026-11-04', 'kopi janji jiwa', 25000, 'makan', 'Kopi & minuman', { wallet: 'gopay' }),
  tx('2026-11-19', 'kopi kenangan', 22000, 'makan', 'Kopi & minuman', { wallet: 'ovo' }),
  tx('2026-11-27', 'es kopi susu', 18000, 'makan', 'Kopi & minuman'),
  tx('2026-12-03', 'kopi janji jiwa', 25000, 'makan', 'Kopi & minuman', { wallet: 'gopay', createdAt: at('2026-12-03', 8) }),
  tx('2026-11-08', 'es teh manis', 5000, 'makan', 'Kopi & minuman'),
  tx('2026-11-21', 'es teh manis', 5000, 'makan', 'Kopi & minuman'),
  // other food
  tx('2026-12-02', 'nasi padang', 25000, 'makan', 'Makan', { createdAt: at('2026-12-02', 13) }),
  tx('2026-12-02', 'mie ayam', 15000, 'makan', 'Makan', { createdAt: at('2026-12-02', 20) }),
  tx('2026-11-22', 'makan bareng tim', 50000, 'makan', 'Makan', { split: { total: 200000, n: 4 } }),
  tx('2026-11-14', 'martabak manis', 35000, 'makan', 'Jajan'),
  // transport
  tx('2026-10-10', 'bensin', 30000, 'transport', 'Bensin'),
  tx('2026-11-02', 'pertamax full tank', 150000, 'transport', 'Bensin', { wallet: 'bsb' }),
  tx('2026-11-16', 'bensin', 30000, 'transport', 'Bensin'),
  tx('2026-11-30', 'isi pertalite', 20000, 'transport', 'Bensin'),
  tx('2026-11-03', 'gojek ke kantor', 18000, 'transport', 'Ojek online', { wallet: 'gopay' }),
  tx('2026-11-10', 'gojek ke kantor', 18000, 'transport', 'Ojek online', { wallet: 'gopay' }),
  tx('2026-11-17', 'gojek ke kantor', 18000, 'transport', 'Ojek online', { wallet: 'gopay' }),
  tx('2026-11-24', 'grab ke stasiun', 25000, 'transport', 'Ojek online', { wallet: 'ovo' }),
  tx('2026-11-06', 'parkir', 2000, 'transport', 'Parkir'),
  tx('2026-11-13', 'parkir', 2000, 'transport', 'Parkir'),
  tx('2026-11-18', 'servis motor', 450000, 'transport', 'Servis', { wallet: 'bsb' }),
  // groceries: a receipt split by category, and one receipt with products
  tx('2026-11-15', 'Belanja Indomaret', 45000, 'belanja', 'Kebutuhan harian', { rcpt: 'r1', rcptName: 'Belanja Indomaret', items: [{ name: 'Sabun Lifebuoy', amount: 12000 }, { name: 'Beras 5 kg', amount: 33000 }] }),
  tx('2026-11-15', 'Belanja Indomaret', 15000, 'makan', 'Jajan', { rcpt: 'r1', rcptName: 'Belanja Indomaret', items: [{ name: 'Chitato', amount: 10000 }, { name: 'Aqua 600 ml', amount: 5000 }] }),
  tx('2026-10-20', 'Belanja Indomaret', 39000, 'belanja', 'Kebutuhan harian', { items: [{ name: 'Telur 1 kg', amount: 28000 }, { name: 'Sabun Lifebuoy', amount: 11000 }] }),
  tx('2026-11-12', 'bawang merah 1/4 kg', 10000, 'belanja', 'Kebutuhan harian'),
  tx('2026-11-20', 'bawang putih', 8000, 'belanja', 'Kebutuhan harian'),
  tx('2026-10-08', 'bawang merah', 12000, 'belanja', 'Kebutuhan harian'),
  tx('2026-11-05', 'beli hp baru', 3500000, 'belanja', 'Belanja online', { wallet: 'bsb' }),
  // home and bills
  tx('2026-11-01', 'sewa kos', 1500000, 'rumah', 'Sewa & kos', { wallet: 'bsb', fixed: true }),
  tx('2026-12-01', 'sewa kos', 1500000, 'rumah', 'Sewa & kos', { wallet: 'bsb', fixed: true }),
  tx('2026-10-03', 'netflix', 65000, 'hiburan', 'Langganan', { wallet: 'bsb' }),
  tx('2026-11-03', 'netflix', 65000, 'hiburan', 'Langganan', { wallet: 'bsb' }),
  tx('2026-11-10', 'pulsa telkomsel', 50000, 'tagihan', 'Internet & pulsa', { wallet: 'gopay' }),
  tx('2026-11-30', 'Selisih saldo', 10000, 'selisih', 'Tidak tercatat', { adj: true }),
  // income
  inc('2026-09-25', 'Gaji September', 8000000, 'gaji', 'Gaji bulanan'),
  inc('2026-10-25', 'Gaji Oktober', 8000000, 'gaji', 'Gaji bulanan'),
  inc('2026-11-25', 'Gaji November', 8000000, 'gaji', 'Gaji bulanan'),
  inc('2026-11-12', 'cashback gopay', 15000, 'masuk_lain', 'Cashback', { wallet: 'gopay' }),
  // a transfer between own wallets (not spending)
  tx('2026-11-26', 'Isi saldo GoPay', 200000, null, null, { type: 'tf', wallet: 'bsb', to: 'gopay' }),
  // the Usaha book
  inc('2026-11-12', 'jual kue', 300000, 'penjualan', 'Penjualan tunai', { book: 'usaha', wallet: 'tunai' }),
  tx('2026-11-11', 'bahan kue', 120000, 'modal', 'Bahan baku', { book: 'usaha' }),
];
