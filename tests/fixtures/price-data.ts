// Made-up purchases for Dwit's price questions (stage 2a): the same things bought again over months, with and without
// amounts, from different sellers and in different variants. "Today" is Thursday 3 December 2026.
import type { Tx, Wallet } from '../../src/model.ts';

export const TODAY = '2026-12-03';
export const WALLETS: Wallet[] = [
  { id: 'tunai', name: 'Tunai', short: 'T', group: 'Tunai', color: '', init: 500_000, order: 0, aliases: ['tunai', 'cash'], book: 'pribadi' },
  { id: 'bsb', name: 'BSB', short: 'B', group: 'Bank', color: '', init: 5_000_000, order: 1, aliases: ['bsb'], book: 'pribadi' },
];

let n = 0;
const at = (date: string, hour = 12) => new Date(`${date}T${String(hour).padStart(2, '0')}:00:00`).getTime();
function tx(date: string, note: string, amount: number, cat: string, sub: string, extra: Partial<Tx> = {}): Tx {
  return { id: 'p' + ++n, date, type: 'out', cat, sub, amount, wallet: 'tunai', to: null, note, book: 'pribadi', createdAt: at(date), updatedAt: 0, ...extra };
}

export const TXS: Tx[] = [
  // bakso Pak Budi (plain): 15rb a portion for months, then up
  tx('2026-06-10', 'bakso pak budi', 15000, 'makan', 'Makan'),
  tx('2026-07-15', 'Bakso Pak Budi', 15000, 'makan', 'Makan'),
  tx('2026-08-20', 'bakso pak budi', 15000, 'makan', 'Makan'),
  tx('2026-09-02', 'bakso pak budi 2 porsi', 30000, 'makan', 'Makan'),
  tx('2026-10-14', 'bakso pak budi', 16000, 'makan', 'Makan'),
  tx('2026-11-28', 'Bakso Pak Budi', 18000, 'makan', 'Makan'),
  // a variant from the same seller, another seller, and a different dish with bakso in it
  tx('2026-10-20', 'bakso urat pak budi', 20000, 'makan', 'Makan'),
  tx('2026-11-05', 'bakso urat pak budi', 22000, 'makan', 'Makan'),
  tx('2026-10-05', 'bakso solo', 20000, 'makan', 'Makan'),
  tx('2026-11-30', 'bakso solo', 15000, 'makan', 'Makan'),
  tx('2026-12-02', 'mie ayam bakso', 17000, 'makan', 'Makan'),
  // coffee: the same price every time
  tx('2026-09-12', 'kopi janji jiwa', 25000, 'makan', 'Kopi & minuman'),
  tx('2026-10-01', 'kopi janji jiwa', 25000, 'makan', 'Kopi & minuman'),
  tx('2026-11-04', 'kopi janji jiwa', 25000, 'makan', 'Kopi & minuman'),
  tx('2026-11-27', 'es kopi susu 2 gelas', 36000, 'makan', 'Kopi & minuman'),
  // weighed goods: with and without the amount
  tx('2026-09-10', 'bawang merah 1/2 kg', 18000, 'belanja', 'Kebutuhan harian'),
  tx('2026-10-08', 'bawang merah', 12000, 'belanja', 'Kebutuhan harian'),
  tx('2026-11-12', 'bawang merah 1/4 kg', 10000, 'belanja', 'Kebutuhan harian'),
  tx('2026-10-01', 'bawang putih', 8000, 'belanja', 'Kebutuhan harian'),
  tx('2026-11-20', 'bawang putih 250 gr', 9000, 'belanja', 'Kebutuhan harian'),
  tx('2026-10-20', 'telur 1 kg', 28000, 'belanja', 'Kebutuhan harian'),
  tx('2026-11-25', 'telur setengah kilo', 15000, 'belanja', 'Kebutuhan harian'),
  tx('2026-09-01', 'minyak goreng 2 liter', 36000, 'belanja', 'Kebutuhan harian'),
  tx('2026-11-10', 'minyak goreng 1 liter', 19000, 'belanja', 'Kebutuhan harian'),
  tx('2026-11-18', 'cabai', 10000, 'belanja', 'Kebutuhan harian'),
  tx('2026-10-18', 'cabai', 7000, 'belanja', 'Kebutuhan harian'),
  // receipts: products with sizes and counts
  tx('2026-08-15', 'Belanja Indomaret', 75000, 'belanja', 'Kebutuhan harian', { rcptName: 'Indomaret', items: [{ name: 'Beras Pandan Wangi 5 kg', amount: 75000 }] }),
  tx('2026-10-15', 'Belanja Indomaret', 93500, 'belanja', 'Kebutuhan harian', { rcptName: 'Indomaret', items: [{ name: 'Beras Pandan Wangi 5 kg', amount: 78000 }, { name: 'Indomie Goreng', amount: 15500, qty: 5 }] }),
  tx('2026-11-25', 'Belanja Alfamart', 156600, 'belanja', 'Kebutuhan harian', { rcptName: 'Alfamart', items: [{ name: 'Beras Pandan Wangi 10 kg', amount: 150000 }, { name: 'Indomie Goreng', amount: 6600, qty: 2 }] }),
  // fuel: liters noted twice
  tx('2026-10-01', 'isi pertalite 5 liter', 50000, 'transport', 'Bensin'),
  tx('2026-11-16', 'pertalite 10 liter', 100000, 'transport', 'Bensin'),
  tx('2026-11-30', 'isi pertalite', 20000, 'transport', 'Bensin'),
  // a trip has no unit; a shared bill is priced in full
  tx('2026-11-03', 'gojek ke kantor', 18000, 'transport', 'Ojek online'),
  tx('2026-11-17', 'gojek ke kantor', 20000, 'transport', 'Ojek online'),
  tx('2026-10-22', 'nasi padang bareng', 30000, 'makan', 'Makan', { split: { total: 90000, n: 3 } }),
  tx('2026-11-22', 'nasi padang bareng', 40000, 'makan', 'Makan', { split: { total: 120000, n: 3 } }),
];
