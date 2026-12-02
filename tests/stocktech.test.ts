import { test } from 'node:test';
import assert from 'node:assert/strict';
import { annualised, closeAt, dividendsByYear, maxDrawdown, positionLevel, returns, rsi, series, sma, tech, trendLevel, volatility, type Bar } from '../src/stocktech.ts';

const DAY = 86400, T0 = Date.UTC(2024, 0, 2) / 1000;
/** Trading days (weekdays) with a price from fn(i). */
function make(n: number, fn: (i: number) => number): Bar[] {
  const out: Bar[] = []; let t = T0, i = 0;
  while (out.length < n) { const d = new Date(t * 1000).getUTCDay(); if (d !== 0 && d !== 6) out.push([t, fn(i++), 1000 + i]); t += DAY; }
  return out;
}

test('close on a date and returns per period', () => {
  const b = make(600, (i) => 1000 + i * 10);
  assert.equal(closeAt(b, b[10][0]), b[10][1]);
  assert.equal(closeAt(b, b[0][0] - 10 * DAY), null);
  const r = returns(b);
  assert.ok(r['1T']! > 0.3 && r['1T']! < 0.6);
  assert.equal(r['5T'], null); // history is shorter than 5 years
});

test('moving averages, RSI and trend', () => {
  const up = make(260, (i) => 1000 + i * 5);
  assert.equal(sma(up, 3), (up[257][1] + up[258][1] + up[259][1]) / 3);
  assert.equal(rsi(up), 100); // only rises
  const t = tech(up)!;
  assert.equal(t.trend, 'up');
  assert.equal(trendLevel(t), 'good');
  assert.equal(t.hi52, up[up.length - 1][1]);
  const down = make(260, (i) => 5000 - i * 5);
  assert.equal(tech(down)!.trend, 'down');
  assert.ok(rsi(down)! < 1);
});

test('volatility and drawdown', () => {
  const flat = make(300, () => 1000);
  assert.equal(volatility(flat), 0);
  const v = make(300, (i) => (i < 150 ? 1000 + i * 4 : 1600 - (i - 150) * 6));
  const dd = maxDrawdown(v)!;
  assert.ok(dd.dd < -0.5 && dd.dd > -0.6); // 1596 → 706
});

test('dividends per year, yearly return, lights, chart points', () => {
  const y = dividendsByYear([[Date.UTC(2025, 3, 1) / 1000, 170], [Date.UTC(2025, 10, 20) / 1000, 50], [Date.UTC(2024, 3, 1) / 1000, 150]]);
  assert.deepEqual(y.map((x) => [x.year, x.perShare, x.n]), [[2025, 220, 2], [2024, 150, 1]]);
  assert.ok(Math.abs(annualised(0.21, 365)! - 0.21) < 1e-9);
  assert.equal(annualised(0.1, 10), null);
  assert.equal(positionLevel(0.05), 'good');
  assert.equal(positionLevel(-0.05), 'mid');
  assert.equal(positionLevel(-0.2), 'bad');
  const b = make(1000, (i) => i + 1);
  assert.ok(series(b, 0, 100).length <= 101);
  assert.equal(series(b, 0, 100).at(-1)![1], b.at(-1)![1]);
});

test('terms become buttons once, never inside tags', async () => {
  const { linkTerms } = await import('../src/glossary.ts');
  const h = linkTerms('<b class="PER">PER</b> 15x, PER naik; ROE 20% dan RSI 70. Kata "superlot" bukan lot.');
  assert.equal((h.match(/data-t="per"/g) || []).length, 1);
  assert.ok(h.includes('<b class="PER">'));
  assert.ok(h.includes('data-t="roe"') && h.includes('data-t="rsi"'));
  assert.ok(!h.includes('super<button'));
});
