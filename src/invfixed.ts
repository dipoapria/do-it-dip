// Deposito and bonds (SBN): maturity, interest / coupon schedule, roll-over, and moving old records to the
// rupiah format. Pure: no storage or UI.
//
// A deposito is kept as units = principal at price 1. A bond is kept as units = nominal (face value) at a
// price that is a fraction of par (1 = 100%). Interest and coupons are estimated after tax; the user can
// correct each one.
import type { Tx } from './model.ts';
import type { Asset } from './invest.ts';

export const TAX = { deposito: 0.2, obligasi: 0.1 } as const;
export const TENORS = [1, 3, 6, 12, 24];
const pad = (n: number) => String(n).padStart(2, '0');

/** "2026-01-31" + 1 month → "2026-02-28" (the day is clamped to the end of the month). */
export function addMonthsISO(d: string, n: number): string {
  const y = Number(d.slice(0, 4)), m0 = Number(d.slice(5, 7)) - 1 + n, day = Number(d.slice(8, 10));
  const yy = y + Math.floor(m0 / 12), mm = ((m0 % 12) + 12) % 12;
  const last = new Date(Date.UTC(yy, mm + 1, 0)).getUTCDate();
  return `${yy}-${pad(mm + 1)}-${pad(Math.min(day, last))}`;
}
/** Whole days from a to b (ISO dates). */
export const daysBetween = (a: string, b: string) => Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 86400000);
/** The same month as `d` on day `day` (clamped to the end of the month). */
function withDay(d: string, day: number): string {
  const last = new Date(Date.UTC(Number(d.slice(0, 4)), Number(d.slice(5, 7)), 0)).getUTCDate();
  return `${d.slice(0, 8)}${pad(Math.min(day, last))}`;
}
const firstOf = (d: string) => d.slice(0, 8) + '01';

/** Coupon day of Indonesian retail bonds by series: ORI on the 15th, SBR / ST / SR on the 10th; 0 = unknown. */
export function sbnPayDay(series: string): number {
  const s = (series || '').toUpperCase();
  if (/^ORI\d/.test(s)) return 15;
  if (/^(SBR|ST|SR)\d/.test(s)) return 10;
  return 0;
}

export interface Pay { due: string; gross: number; net: number; last: boolean }
export const taxOf = (a: Asset) => a.tax ?? (a.type === 'deposito' ? TAX.deposito : TAX.obligasi);

/**
 * Interest payments of the current deposito term, or bond coupons up to maturity, for `principal` rupiah.
 * Deposito: interest per day on a 365-day year, paid monthly or once at maturity.
 * Bonds: a full month pays rate ÷ 12; a broken first or last period is pro-rated by days.
 */
export function schedule(a: Asset, principal: number): Pay[] {
  const r = (a.rate || 0) / 100, out: Pay[] = [];
  if (!r || !principal || !a.start || !a.maturity || a.maturity <= a.start) return out;
  const tax = taxOf(a);
  const add = (due: string, gross: number) => out.push({ due, gross: Math.round(gross), net: Math.round(gross * (1 - tax)), last: due === a.maturity });
  if (a.type === 'deposito') {
    if (a.payout === 'end') { add(a.maturity, (principal * r * daysBetween(a.start, a.maturity)) / 365); return out; }
    let prev = a.start;
    for (let k = 1; k < 600; k++) {
      const next = addMonthsISO(a.start, k), due = next < a.maturity ? next : a.maturity;
      add(due, (principal * r * daysBetween(prev, due)) / 365);
      prev = due; if (due >= a.maturity) break;
    }
    return out;
  }
  const day = a.payDay || Number(a.start.slice(8, 10));
  const month = (due: string) => daysBetween(withDay(addMonthsISO(firstOf(due), -1), day), due) || 30;
  let due = withDay(a.start, day), prev = a.start;
  if (due <= a.start) due = withDay(addMonthsISO(firstOf(a.start), 1), day);
  while (due <= a.maturity && out.length < 600) {
    add(due, ((principal * r) / 12) * Math.min(1, daysBetween(prev, due) / month(due)));
    prev = due; due = withDay(addMonthsISO(firstOf(due), 1), day);
  }
  if (prev < a.maturity) add(a.maturity, ((principal * r) / 12) * Math.min(1, daysBetween(prev, a.maturity) / month(a.maturity)));
  return out;
}

/** Payments due by `today` that are not handled yet. The final interest of an "at maturity" deposito waits for the maturity question. */
export function duePays(a: Asset, principal: number, today: string): Pay[] {
  if (!a.auto) return [];
  return schedule(a, principal).filter((p) => p.due <= today && (!a.paidTo || p.due > a.paidTo) && !(a.type === 'deposito' && a.payout === 'end' && p.last));
}
/** The next payment from today on that is not handled yet. */
export function nextPay(a: Asset, principal: number, today: string): Pay | null {
  return schedule(a, principal).find((p) => p.due >= today && (!a.paidTo || p.due > a.paidTo)) || null;
}
/** The scheduled payment a manually recorded one most likely stands for: the unhandled one closest to `date`, within a week. */
export function matchPay(a: Asset, principal: number, date: string): Pay | null {
  const near = schedule(a, principal).filter((p) => (!a.paidTo || p.due > a.paidTo) && Math.abs(daysBetween(date, p.due)) <= 7);
  return near.sort((x, y) => Math.abs(daysBetween(date, x.due)) - Math.abs(daysBetween(date, y.due)))[0] || null;
}
/** Days until maturity (negative once past); null without a maturity date. */
export const daysLeft = (a: Asset, today: string) => (a.maturity ? daysBetween(today, a.maturity) : null);
/** Matured and still held: waiting for "extend or pay out". */
export const isMatured = (a: Asset, units: number, today: string) => !!a.maturity && units > 0 && a.maturity <= today && (a.type === 'deposito' || a.type === 'obligasi');
/** Deposito / bonds still missing what the schedule needs. */
export function needsDetails(a: Asset): boolean {
  if (a.type === 'deposito') return !a.rate || !a.tenor || !a.start || !a.maturity;
  if (a.type === 'obligasi') return !a.rate || !a.maturity;
  return false;
}
/** The next term of a deposito that is extended (ARO), optionally at a new rate / tenor. */
export function rollOver(a: Asset, rate?: number, tenor?: number): Asset {
  const start = a.maturity as string, t = tenor || a.tenor || 1;
  return { ...a, start, tenor: t, maturity: addMonthsISO(start, t), paidTo: start, rate: rate || a.rate };
}

export interface Migrated { asset: Asset; txs: Tx[] }
/**
 * Old deposito / bond records into the rupiah format; null when the asset is already in it.
 * Old records were either "principal as units at Rp1" (kept) or "units at a rupiah price per unit"
 * (each buy/sell becomes units × price rupiah at 1). Deposito interest moves to the subcategory "Bunga".
 */
export function migrateAsset(a: Asset, txs: Tx[]): Migrated | null {
  if (a.v === 2) return null;
  if (a.type !== 'deposito' && a.type !== 'obligasi') return { asset: { ...a, v: 2 }, txs: [] };
  const changed: Tx[] = [];
  for (const t of txs) {
    if (t.inv !== a.id) continue;
    let c: Tx | null = null;
    if (t.type === 'tf' && t.units != null && (t.unitPrice ?? 0) > 2) c = { ...t, units: Math.round(t.units * (t.unitPrice as number)), unitPrice: 1 };
    if (a.type === 'deposito' && t.type === 'in' && t.sub === 'Dividen & kupon') c = { ...(c || t), sub: 'Bunga' };
    if (c) changed.push(c);
  }
  const price = a.type === 'deposito' || !a.price || a.price > 2 ? 1 : a.price;
  return { asset: { ...a, price, v: 2, tax: a.tax ?? TAX[a.type] }, txs: changed };
}
