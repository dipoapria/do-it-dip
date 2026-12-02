// Price statistics for one share from its daily history (Yahoo Finance via the stock-analysis Edge Function):
// returns per period, 52-week range, moving averages, RSI, volatility, drawdown and volume trend.
// Pure functions (tested in Node). Facts only: the app explains them, it does not turn them into buy/sell advice.

/** One trading day: [unix seconds, close, volume]. */
export type Bar = [number, number, number];

const DAY = 86400;
const at = (bars: Bar[], i: number) => bars[Math.max(0, Math.min(bars.length - 1, i))];

/** Close on or before `t` (unix seconds), or null when the history does not reach back that far. */
export function closeAt(bars: Bar[], t: number): number | null {
  if (!bars.length || bars[0][0] > t + DAY) return null;
  let lo = 0, hi = bars.length - 1;
  while (lo < hi) { const m = (lo + hi + 1) >> 1; if (bars[m][0] <= t) lo = m; else hi = m - 1; }
  return bars[lo][1];
}

export interface Returns { [k: string]: number | null }
/** Price change over 1 week, 1/3/6 months, year to date, 1, 3 and 5 years. */
export function returns(bars: Bar[]): Returns {
  if (!bars.length) return {};
  const last = bars[bars.length - 1], now = last[0], p = last[1];
  const d = new Date(now * 1000), ytd = Date.UTC(d.getUTCFullYear(), 0, 1) / 1000 - DAY;
  const back = (days: number) => { const c = closeAt(bars, now - days * DAY); return c ? p / c - 1 : null; };
  const y0 = closeAt(bars, ytd);
  return { '1M': back(7), '1B': back(30), '3B': back(91), '6B': back(182), YTD: y0 ? p / y0 - 1 : null, '1T': back(365), '3T': back(1095), '5T': back(1826) };
}

/** Simple moving average of the last `n` closes (null when there are fewer). */
export function sma(bars: Bar[], n: number, end = bars.length): number | null {
  if (end < n) return null;
  let s = 0; for (let i = end - n; i < end; i++) s += bars[i][1];
  return s / n;
}

/** Wilder's RSI over `n` days (0–100). */
export function rsi(bars: Bar[], n = 14): number | null {
  if (bars.length <= n) return null;
  let gain = 0, loss = 0;
  for (let i = 1; i <= n; i++) { const ch = bars[i][1] - bars[i - 1][1]; if (ch > 0) gain += ch; else loss -= ch; }
  gain /= n; loss /= n;
  for (let i = n + 1; i < bars.length; i++) {
    const ch = bars[i][1] - bars[i - 1][1];
    gain = (gain * (n - 1) + Math.max(0, ch)) / n; loss = (loss * (n - 1) + Math.max(0, -ch)) / n;
  }
  return loss === 0 ? 100 : 100 - 100 / (1 + gain / loss);
}

/** Bars of the last `days` calendar days. */
export function lastDays(bars: Bar[], days: number): Bar[] {
  if (!bars.length) return [];
  const from = bars[bars.length - 1][0] - days * DAY;
  return bars.filter((b) => b[0] >= from);
}

/** Annualised volatility of daily log returns over the last year. */
export function volatility(bars: Bar[]): number | null {
  const b = lastDays(bars, 365); if (b.length < 30) return null;
  const r: number[] = []; for (let i = 1; i < b.length; i++) if (b[i - 1][1] > 0 && b[i][1] > 0) r.push(Math.log(b[i][1] / b[i - 1][1]));
  const m = r.reduce((s, x) => s + x, 0) / r.length, v = r.reduce((s, x) => s + (x - m) ** 2, 0) / (r.length - 1);
  return Math.sqrt(v) * Math.sqrt(252);
}

/** Deepest fall from a previous high within the last year, with when the high and the low were. */
export function maxDrawdown(bars: Bar[]): { dd: number; peakT: number; lowT: number } | null {
  const b = lastDays(bars, 365); if (b.length < 2) return null;
  let peak = b[0], best = { dd: 0, peakT: b[0][0], lowT: b[0][0] };
  for (const x of b) { if (x[1] > peak[1]) peak = x; const dd = x[1] / peak[1] - 1; if (dd < best.dd) best = { dd, peakT: peak[0], lowT: x[0] }; }
  return best;
}

export interface Tech {
  price: number; t: number;
  hi52: number; lo52: number; pos52: number;
  ma50: number | null; ma200: number | null;
  rsi: number | null; vol: number | null;
  dd: ReturnType<typeof maxDrawdown>;
  volRatio: number | null;
  /** Latest crossing of MA50 over/under MA200 within the last 60 trading days. */
  cross: { kind: 'golden' | 'death'; t: number } | null;
  trend: 'up' | 'down' | 'mixed';
  ret: Returns;
}
export function tech(bars: Bar[]): Tech | null {
  if (bars.length < 5) return null;
  const last = bars[bars.length - 1], y = lastDays(bars, 365);
  const hi52 = Math.max(...y.map((b) => b[1])), lo52 = Math.min(...y.map((b) => b[1]));
  const ma50 = sma(bars, 50), ma200 = sma(bars, 200);
  const avgVol = (n: number) => { const s = bars.slice(-n); return s.length ? s.reduce((a, b) => a + b[2], 0) / s.length : 0; };
  const v20 = avgVol(20), v60 = avgVol(60);
  let cross: Tech['cross'] = null;
  for (let i = bars.length - 1; i >= Math.max(201, bars.length - 60); i--) {
    const a1 = sma(bars, 50, i + 1), b1 = sma(bars, 200, i + 1), a0 = sma(bars, 50, i), b0 = sma(bars, 200, i);
    if (a1 == null || b1 == null || a0 == null || b0 == null) break;
    if (a0 <= b0 && a1 > b1) { cross = { kind: 'golden', t: bars[i][0] }; break; }
    if (a0 >= b0 && a1 < b1) { cross = { kind: 'death', t: bars[i][0] }; break; }
  }
  const p = last[1];
  const trend = ma50 != null && ma200 != null ? (p > ma200 && ma50 > ma200 ? 'up' : p < ma200 && ma50 < ma200 ? 'down' : 'mixed') : 'mixed';
  return { price: p, t: last[0], hi52, lo52, pos52: hi52 > lo52 ? (p - lo52) / (hi52 - lo52) : 0.5, ma50, ma200, rsi: rsi(bars), vol: volatility(bars), dd: maxDrawdown(bars), volRatio: v60 ? v20 / v60 : null, cross, trend, ret: returns(bars) };
}

/** Dividends per calendar year from per-share payments [unix seconds, rupiah]. */
export function dividendsByYear(divs: [number, number][]): { year: number; perShare: number; n: number }[] {
  const m = new Map<number, { year: number; perShare: number; n: number }>();
  for (const [t, v] of divs) { const y = new Date(t * 1000).getUTCFullYear(), r = m.get(y) || { year: y, perShare: 0, n: 0 }; r.perShare += v; r.n++; m.set(y, r); }
  return [...m.values()].sort((a, b) => b.year - a.year);
}

/** Return per year of a holding: (value now + money already received) vs what was paid, over the days held. */
export function annualised(totalReturn: number, days: number): number | null {
  if (days < 30 || totalReturn <= -1) return null;
  return Math.pow(1 + totalReturn, 365 / days) - 1;
}

/** A light per aspect (good / mid / bad), from the facts only. */
export type Level = 'good' | 'mid' | 'bad';
export function positionLevel(gainPct: number | null): Level { return gainPct == null ? 'mid' : gainPct >= 0 ? 'good' : gainPct > -0.1 ? 'mid' : 'bad'; }
export function trendLevel(t: Tech | null): Level { return !t ? 'mid' : t.trend === 'up' ? 'good' : t.trend === 'down' ? 'bad' : 'mid'; }

/** Points of a line chart for the last `days` (thinned to at most `max` points). */
export function series(bars: Bar[], days: number, max = 160): Bar[] {
  const b = days > 0 ? lastDays(bars, days) : bars;
  if (b.length <= max) return b;
  const step = b.length / max, out: Bar[] = [];
  for (let i = 0; i < max; i++) out.push(at(b, Math.floor(i * step)));
  out.push(b[b.length - 1]);
  return out;
}
