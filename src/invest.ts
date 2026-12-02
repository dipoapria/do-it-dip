// Investments: pure maths, no storage or UI.
//
// Buying moves money from a wallet into a pseudo wallet "inv:<assetId>" (a transfer), so it is not an expense;
// selling moves the proceeds back. Holdings that existed before the app come from the pseudo wallet "inv-open",
// which touches no real wallet. Dividends, coupons and interest are ordinary income transactions tagged with
// the asset. Cost uses the average method, the usual one for Indonesian retail investors.
import type { Tx } from './model.ts';

export type AssetType = 'saham' | 'reksadana' | 'obligasi' | 'emas' | 'deposito' | 'kripto';
export interface Asset {
  id: string;
  type: AssetType;
  name: string;
  /** Ticker for shares ("BBCA"), used for automatic prices. */
  code: string;
  /** Latest known price per unit (per share, per unit, per gram, per coin; per rupiah of principal = 1 for deposito/obligasi). */
  price: number;
  /** When the price was last updated, ISO date-time, '' if never. */
  priceAt: string;
  createdAt: number;
  /** Wallet id of the securities cash account it is bought through ('' or missing: paid straight from a wallet). */
  broker?: string;
  /** Deposito / bonds: interest or coupon rate in % per year (5.25). */
  rate?: number;
  /** Deposito: term in months. */
  tenor?: number;
  /** Deposito: start of the current term. Bonds: purchase (settlement) date. ISO date. */
  start?: string;
  /** Deposito / bonds: maturity date, ISO. */
  maturity?: string;
  /** Deposito: interest paid every month or once at maturity. Bonds always pay monthly. */
  payout?: 'monthly' | 'end';
  /** Deposito: what usually happens at maturity: paid out, rolled over (interest to the account), or rolled over with the interest added. */
  roll?: 'cair' | 'aro' | 'aro+';
  /** Wallet where interest and coupons (and the principal at the end) land. */
  payTo?: string;
  /** Tax on interest / coupons (0.2 deposito, 0.1 bonds). */
  tax?: number;
  /** Bonds: coupon day of the month (ORI the 15th, SBR/ST/SR the 10th). */
  payDay?: number;
  /** Record interest / coupons by themselves on their dates. */
  auto?: boolean;
  /** Last due date already handled, so an automatic entry the user deleted is not added again. */
  paidTo?: string;
  /** Reksadana: 'pu' pasar uang, 'pt' pendapatan tetap, 'cp' campuran, 'sh' saham. Emas: 'fisik' | 'digital'. */
  kind?: string;
  /** Record format: 2 = deposito/bonds kept in rupiah (principal as units at price 1, bond price as a fraction of par). */
  v?: number;
}

export interface TypeInfo { n: string; unit: string; c: string; i: string; hint: string; lot?: number; decimals: number }
export const ASSET_TYPES: Record<AssetType, TypeInfo> = {
  saham: { n: 'Saham', unit: 'lot', c: '#2F7CF6', i: 'chart-candlestick', hint: 'Kode emiten, mis. BBCA', lot: 100, decimals: 0 },
  reksadana: { n: 'Reksadana', unit: 'unit', c: '#8B5CF6', i: 'layers', hint: 'Nama produk reksadana', decimals: 4 },
  obligasi: { n: 'Obligasi / SBN', unit: 'unit', c: '#0EA5A4', i: 'landmark', hint: 'Mis. ORI025, SBR013', decimals: 0 },
  emas: { n: 'Emas', unit: 'gram', c: '#E0A100', i: 'gem', hint: 'Mis. Emas Antam, Tabungan Emas', decimals: 4 },
  deposito: { n: 'Deposito', unit: 'unit', c: '#16A34A', i: 'piggy-bank', hint: 'Mis. Deposito BSB 6 bulan', decimals: 0 },
  kripto: { n: 'Kripto', unit: 'koin', c: '#F25A24', i: 'coins', hint: 'Mis. Bitcoin, Ethereum', decimals: 8 },
};
export const ALL_TYPES = Object.keys(ASSET_TYPES) as AssetType[];

export const invWallet = (id: string) => 'inv:' + id;
export const INV_OPEN = 'inv-open';
export const isInvWallet = (w: string | null | undefined) => !!w && (w.startsWith('inv:') || w === INV_OPEN);

export interface Position {
  units: number;        // held now (shares, units, grams, coins)
  cost: number;         // what the held units cost (average method), incl. buy fees
  avg: number;          // cost per unit
  value: number;        // units × latest price
  gain: number;         // value − cost (unrealised)
  gainPct: number | null;
  realized: number;     // profit/loss of what was sold (proceeds − average cost)
  income: number;       // dividends, coupons, interest received
  invested: number;     // money put in over time (all buys)
}

const byTime = (a: Tx, b: Tx) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.createdAt - b.createdAt);

/** Position of one asset from its transactions (buys, sells, income), oldest first. */
export function position(a: Asset, txs: Tx[]): Position {
  let units = 0, cost = 0, realized = 0, income = 0, invested = 0;
  for (const t of txs.filter((x) => x.inv === a.id).sort(byTime)) {
    const u = t.units ?? 0;
    if (t.type === 'tf' && t.to === invWallet(a.id)) { units += u; cost += t.amount; invested += t.amount; }
    else if (t.type === 'tf' && t.wallet === invWallet(a.id)) {
      const part = units > 0 ? Math.min(1, u / units) : 1, out = cost * part;
      realized += t.amount - out; cost -= out; units = Math.max(0, units - u);
    } else if (t.type === 'in') {
      income += t.amount;
      // interest added to the principal (deposito rolled over with its interest): more units, at their own value
      if (t.wallet === invWallet(a.id)) { units += t.units ?? t.amount; cost += t.amount; }
    }
  }
  if (units < 1e-9) { units = 0; cost = 0; }
  const value = units * a.price, gain = value - cost;
  return { units, cost, avg: units ? cost / units : 0, value, gain, gainPct: cost > 0 ? gain / cost : null, realized, income, invested };
}

export interface Portfolio { value: number; cost: number; gain: number; gainPct: number | null; realized: number; income: number }
export function portfolio(assets: Asset[], txs: Tx[]): Portfolio {
  const p = assets.map((a) => position(a, txs));
  const value = p.reduce((s, x) => s + x.value, 0), cost = p.reduce((s, x) => s + x.cost, 0);
  return { value, cost, gain: value - cost, gainPct: cost > 0 ? (value - cost) / cost : null, realized: p.reduce((s, x) => s + x.realized, 0), income: p.reduce((s, x) => s + x.income, 0) };
}

type NewTx = Omit<Tx, 'id' | 'createdAt' | 'updatedAt'>;
/** Buy `units` at `price` (+ fee) from `wallet` ('' = already owned before the app: no wallet changes). */
export function buyTx(a: Asset, units: number, price: number, fee: number, wallet: string, date: string): NewTx {
  return { date, type: 'tf', cat: null, sub: null, amount: Math.round(units * price + fee), wallet: wallet || INV_OPEN, to: invWallet(a.id), note: `${a.type === 'deposito' ? 'Setor' : 'Beli'} ${a.name}`, book: 'pribadi', inv: a.id, units, unitPrice: price };
}
/** Sell `units` at `price` (− fee/tax); the proceeds go to `wallet`. */
export function sellTx(a: Asset, units: number, price: number, fee: number, wallet: string, date: string): NewTx {
  return { date, type: 'tf', cat: null, sub: null, amount: Math.max(0, Math.round(units * price - fee)), wallet: invWallet(a.id), to: wallet, note: `${a.type === 'deposito' ? 'Pencairan' : 'Jual'} ${a.name}`, book: 'pribadi', inv: a.id, units, unitPrice: price };
}
/** What income from this asset is called: dividen, kupon, bunga, pembagian hasil. */
export const incomeLabel = (a: Asset) => (a.type === 'saham' ? 'Dividen' : a.type === 'obligasi' ? 'Kupon' : a.type === 'deposito' ? 'Bunga' : a.type === 'reksadana' ? 'Pembagian hasil' : 'Hasil');
/** Dividend, coupon or interest received in `wallet` (or added to the asset itself: wallet = its pseudo wallet). */
export function incomeTx(a: Asset, amount: number, wallet: string, date: string): NewTx {
  const t: NewTx = { date, type: 'in', cat: 'masuk_lain', sub: a.type === 'deposito' ? 'Bunga' : 'Dividen & kupon', amount, wallet, to: null, note: `${incomeLabel(a)} ${a.name}`, book: 'pribadi', inv: a.id };
  if (wallet === invWallet(a.id)) t.units = amount / (a.price || 1);
  return t;
}
const roundTo = (x: number, d: number) => Math.round(x * 10 ** d) / 10 ** d;
/** Buy for a total in rupiah (reksadana, emas): units = (total − fee) ÷ price unless the exact units are given. */
export function buyByAmount(a: Asset, total: number, price: number, fee: number, wallet: string, date: string, units = 0): NewTx {
  const d = ASSET_TYPES[a.type].decimals, u = units || roundTo((total - fee) / price, d);
  return { ...buyTx(a, u, price, fee, wallet, date), amount: Math.round(total), unitPrice: units ? (total - fee) / units : price };
}
/** Sell for a total in rupiah received: units = (total + fee) ÷ price unless the exact units are given. */
export function sellByAmount(a: Asset, total: number, price: number, fee: number, wallet: string, date: string, units = 0): NewTx {
  const d = ASSET_TYPES[a.type].decimals, u = units || roundTo((total + fee) / price, d);
  return { ...sellTx(a, u, price, fee, wallet, date), amount: Math.round(total), unitPrice: units ? (total + fee) / units : price };
}
/** True when some sale (in date order) sells more than was held at that moment. */
export function oversold(a: Asset, txs: Tx[]): boolean {
  let units = 0;
  for (const t of txs.filter((x) => x.inv === a.id).sort(byTime)) {
    if (t.type === 'tf' && t.to === invWallet(a.id)) units += t.units ?? 0;
    else if (t.type === 'tf' && t.wallet === invWallet(a.id)) { units -= t.units ?? 0; if (units < -1e-6) return true; }
    else if (t.type === 'in' && t.wallet === invWallet(a.id)) units += t.units ?? t.amount;
  }
  return false;
}

/** "12 lot", "152,3456 unit", "2,5 gram"; deposito "Rp10.000.000", bonds "nominal Rp10.000.000". */
export function unitsLabel(a: Asset, units: number): string {
  if (a.type === 'deposito' || a.type === 'obligasi') return `${a.type === 'obligasi' ? 'nominal ' : ''}Rp${Math.round(units).toLocaleString('id-ID')}`;
  const t = ASSET_TYPES[a.type], n = t.lot ? units / t.lot : units;
  return `${n.toLocaleString('id-ID', { maximumFractionDigits: t.lot ? 2 : t.decimals })} ${t.unit}`;
}

/** "1.523,45" → 1523.45, "152,3456" → 152.3456, "5.600" → 5600, "0.5" → 0.5, "5600" → 5600 (Indonesian number input). */
export function parseDec(v: string): number {
  let s = v.replace(/[^\d.,]/g, '');
  if (!s) return 0;
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
  else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
  const n = Number(s);
  return Number.isFinite(n) ? n : 0;
}
