// Dwit stage 6b (laptop): opening suggestions that follow the rekap period, where an answer points on the rekap
// ("Tampilkan di rekap"), and two readings the suggestions need (a year is not an amount; "kategori terbesar").
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ask, makeLex, periodStarters, rekapTarget } from '../src/ask/index.ts';
import { readCommand } from '../src/ask/command.ts';
import * as R from './fixtures/runway-data.ts';

const env = { today: R.TODAY, lex: makeLex(R.TXS, R.WALLETS), book: 'pribadi', books: ['pribadi'], nick: '', wallet: (id: string) => id, bookName: (id: string) => id, walletsFull: R.WALLETS, assets: R.ASSETS, debts: R.DEBTS, goals: R.GOALS, budgets: R.BUDGETS, rules: R.RULES };
const go = (q: string) => { const r = ask(q, env); return rekapTarget(r.read, r.answer, 'pribadi'); };

test('opening suggestions follow the period on the rekap', () => {
  // (the fixture's today is 5 Dec 2026)
  assert.deepEqual(periodStarters({ mode: 'month', mk: '2026-12', year: 2026 }, R.TODAY).map((c) => c.label), ['Habis berapa bulan ini?', 'Paling boros buat apa bulan ini?', 'Bulan ini dibanding November?', 'Transaksi terbesar bulan ini']);
  assert.deepEqual(periodStarters({ mode: 'month', mk: '2026-11', year: 2026 }, R.TODAY).map((c) => c.ask), ['habis berapa november', 'paling banyak habis buat apa november', 'november dibanding oktober', 'transaksi terbesar november']);
  assert.equal(periodStarters({ mode: 'month', mk: '2026-01', year: 2026 }, R.TODAY)[2].ask, 'januari dibanding desember 2025');
  assert.deepEqual(periodStarters({ mode: 'year', mk: '2026-12', year: 2026 }, R.TODAY).map((c) => c.label), ['Habis berapa tahun ini?', 'Paling boros buat apa tahun ini?', 'Transaksi terbesar tahun ini', 'Pemasukan tahun ini']);
  assert.equal(periodStarters({ mode: 'year', mk: '2025-12', year: 2025 }, R.TODAY)[0].ask, 'habis berapa tahun 2025');
  // every suggestion is understood and answered
  for (const p of [{ mode: 'month' as const, mk: '2026-12', year: 2026 }, { mode: 'month' as const, mk: '2026-11', year: 2026 }, { mode: 'month' as const, mk: '2025-12', year: 2025 }, { mode: 'year' as const, mk: '2026-12', year: 2026 }, { mode: 'year' as const, mk: '2025-12', year: 2025 }])
    for (const c of periodStarters(p, R.TODAY)) { const a = ask(c.ask, env).answer; assert.ok(a.kind !== 'unknown' && a.kind !== 'chat', `${c.ask} → ${a.kind}: ${a.text}`); }
});

test('where an answer points on the rekap', () => {
  assert.deepEqual(go('habis berapa november'), { mode: 'month', mk: '2026-11' });
  assert.deepEqual(go('habis berapa makan november'), { mode: 'month', mk: '2026-11', cat: 'makan' });
  assert.deepEqual(go('habis berapa kemarin'), { mode: 'month', mk: '2026-12', day: '2026-12-04' });
  assert.deepEqual(go('habis berapa tahun ini'), { mode: 'year', year: 2026 });
  assert.deepEqual(go('november dibanding oktober'), { mode: 'month', mk: '2026-11' });
  assert.deepEqual(go('kenapa pengeluaran november turun'), { mode: 'month', mk: '2026-11' });
  // nothing on the rekap for these: a week, a command, a wallet balance, a chat
  for (const q of ['habis berapa minggu ini', 'catat bakso 15rb', 'saldo bsb', 'halo', 'kapan terakhir beli bensin']) assert.equal(go(q), null, q);
});

test('a year is not an amount; "kategori terbesar" is a ranking', () => {
  for (const q of ['pengeluaran oktober 2026', 'pemasukan tahun 2026', 'kategori terbesar november 2026', 'pengeluaran 01/11/2026'])
    assert.notEqual(readCommand(q, q)?.kind, 'ask', q);
  assert.equal(readCommand('bakso 15rb', 'bakso 15rb')?.kind, 'ask');
  assert.equal(readCommand('beli kopi 25000', 'beli kopi 25000')?.kind, 'ask');
  assert.match(ask('kategori terbesar november', env).answer.text, /^Bulan lalu paling banyak buat Makan & Minum/);
  assert.match(ask('pemasukan tahun 2026', env).answer.text, /^Pemasukan tahun ini: 32jt/);
});
