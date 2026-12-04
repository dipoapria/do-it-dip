// Dwit stage 5b-1: "kenapa" — spending up or down taken apart (more often, pricier per time, new, big one-offs, fixed
// costs), against last month or the 3-month average, the last 30 days early in the month, one thing, one category,
// a budget that burst, and the "Kenapa?" chip on comparisons.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ask, makeLex, type AskEnv } from '../src/ask/index.ts';
import { BUDGETS, PHONE, TODAY, TXS, WALLETS } from './fixtures/why-data.ts';

const mkEnv = (o: { today?: string; txs?: typeof TXS; budgets?: Record<string, number> } = {}): AskEnv => {
  const today = o.today || TODAY, txs = (o.txs || TXS).filter((t) => t.date <= today);
  return { today, lex: makeLex(txs, WALLETS), book: 'pribadi', books: ['pribadi'], nick: '', wallet: (id: string) => id, bookName: (id: string) => id, walletsFull: WALLETS, budgets: o.budgets || BUDGETS };
};
const env = mkEnv(), phone = mkEnv({ txs: [...TXS, PHONE] });
const A = (q: string, e = env) => ask(q, e).answer;
const Q = (q: string, e = env) => ask(q, e).read.q;

test('which questions are "kenapa"', () => {
  for (const q of ['kenapa bulan ini boros?', 'kok pengeluaranku banyak banget bulan ini', 'apa yang bikin boros bulan ini', 'kenapa jajan bulan ini banyak?', 'kenapa bensin naik?']) assert.deepEqual([Q(q).intent, Q(q).why, Q(q).whyDir], ['why', 'spend', 'up'], q);
  assert.equal(Q('kenapa bulan ini lebih hemat?').whyDir, 'down');
  for (const q of ['kenapa anggaran makan jebol?', 'kok budget makan cepat habis']) assert.equal(Q(q).why, 'budget', q);
  // other questions: prices, balance, income, tips
  assert.equal(Q('kenapa harga bensin naik').intent, 'price');
  // balance and income are the money questions of 5b-2 (tests/dwit-money.test.ts); tips wait for 5d
  assert.equal(Q('kenapa saldoku tinggal segini').why, 'balance');
  assert.equal(Q('kenapa pemasukan turun').why, 'income');
  assert.notEqual(Q('gimana biar hemat').intent, 'why');
  assert.equal(A('kenapa?').text, 'Kenapa yang mana nih? Coba tanya lebih lengkap, misalnya:');
});

test('more spending than last month: by category, then what inside, and the big one-off', () => {
  const a = A('kenapa bulan ini boros?', phone);
  assert.equal(a.text, 'Bulan ini (1–20 Des) kamu lebih boros 3,12jt (+75%) dibanding 1–20 Nov: 7,29jt vs 4,18jt. Penyebab utamanya: **Belanja +2jt** — “beli hp baru” 3,5jt (sekali besar; 1–20 Nov ada “beli kulkas” 1,5jt); **Transportasi +690rb** — “servis motor” 600rb (sekali besar) dan Bensin lebih mahal per kali (rata-rata 130rb, dulu 100rb, +90rb); **Makan & Minum +525rb**. Yang turun: Hiburan −100rb. Tanpa “beli hp baru” (3,5jt), kamu malah lebih hemat 385rb.');
  assert.equal(a.big, '+3,12jt'); assert.equal(a.tone, 'bad');
  // the waterfall: last month → each category → now (rent the same both months: no step)
  assert.deepEqual(a.fall, { from: { label: '1–20 Nov', v: 4_175_000 }, steps: [{ label: 'Belanja', v: 2_000_000 }, { label: 'Transportasi', v: 690_000 }, { label: 'Makan & Minum', v: 525_000 }, { label: 'Hiburan', v: -100_000 }], to: { label: 'Bulan ini', v: 7_290_000 } });
  assert.equal(a.rows![0].title, 'beli hp baru');
  assert.equal(a.next![0].ask, 'kenapa belanja bulan ini naik');
});

test('not more than last month, but more than usual: explained against the 3-month average', () => {
  const a = A('kenapa bulan ini boros?');
  assert.equal(a.text, 'Dibanding 1–20 Nov pengeluaran bulan ini sebenarnya lebih hemat 385rb, tapi dibanding rata-rata 3 bulan sebelumnya di hari yang sama (3,18jt) memang lebih boros 615rb (+19%): 3,79jt. Penyebab utamanya: **Transportasi +690rb** — “servis motor” 600rb (sekali besar) dan Bensin lebih mahal per kali (rata-rata 130rb, biasanya ±100rb, +90rb); **Makan & Minum +525rb** — ada yang baru: Sushi Tei 280rb dan Kopi & minuman lebih sering (12x, biasanya ±7x, +125rb), mis. Kopi Kenangan. Yang turun: Belanja −500rb, Hiburan −100rb. Tanpa “servis motor” (600rb), selisihnya tinggal 15rb.');
  assert.equal(a.fall!.from.label, 'Rata-rata');
  // nothing extra this month: not boros against either
  const plain = mkEnv({ txs: TXS.filter((t) => !(t.date >= '2026-12-01' && /servis|sushi/.test(t.note))).map((t) => (t.date >= '2026-12-01' && t.note === 'bensin pertamax' ? { ...t, amount: 100_000 } : t.date >= '2026-12-01' && t.note === 'makan siang' ? { ...t, amount: 30_000 } : t)) });
  assert.match(A('kenapa bulan ini boros?', plain).text, /^Pengeluaran bulan ini \(1–20 Des\) nggak boros kok 👍 Lebih hemat .* dari 1–20 Nov .*, dan .* rata-rata 3 bulan sebelumnya .*\. Yang paling banyak bulan ini: Tempat tinggal 1,5jt, Makan & Minum /);
});

test('spending down, asked as such', () => {
  const a = A('kenapa bulan ini lebih hemat?');
  assert.match(a.text, /^Bulan ini \(1–20 Des\) kamu lebih hemat 385rb \(−9,2%\) dibanding 1–20 Nov: 3,79jt vs 4,18jt\. Paling hemat di: \*\*Belanja −1,5jt\*\* — 1–20 Nov ada “beli kulkas” 1,5jt; \*\*Hiburan −100rb\*\* — Nonton Bioskop nggak ada lagi \(−100rb\)\. Yang naik: Transportasi \+690rb, Makan & Minum \+525rb\.$/);
  assert.equal(a.tone, 'good');
  assert.match(A('kenapa bulan ini lebih hemat?', phone).text, /sebenarnya nggak lebih hemat: lebih boros 3,12jt dari 1–20 Nov/);
});

test('one thing, and one category', () => {
  assert.equal(A('kenapa ngopi bulan ini banyak?').text, 'Ngopi bulan ini (1–20 Des) 300rb, 1–20 Nov 175rb — naik 125rb (+71%) ☕. Penyebabnya: Kopi Kenangan lebih sering (12x vs 7x, +125rb).');
  const b = A('kenapa bensin naik?');
  assert.match(b.text, /Penyebabnya: Bensin Pertamax lebih mahal per kali \(rata-rata 130rb, dulu 100rb, \+90rb\)\.$/);
  assert.deepEqual(b.fall!.steps, [{ label: 'Bensin Pertamax lebih mahal', v: 90_000 }]);
  const t = A('kenapa transport bulan ini naik');
  assert.match(t.text, /^Transportasi bulan ini \(1–20 Des\) 990rb, 1–20 Nov 300rb — naik 690rb \(\+230%\).*Penyebab utamanya: \*\*Servis \+600rb\*\* — “servis motor” 600rb \(sekali besar\); \*\*Bensin \+90rb\*\* — Bensin Pertamax lebih mahal per kali/);
});

test('early in the month: the last 30 days against the 30 before', () => {
  const a = A('kenapa boros?', mkEnv({ today: '2026-12-04' }));
  assert.match(a.text, /^30 hari terakhir kamu lebih boros 1,66jt \(\+63%\) dibanding 30 hari sebelumnya: 4,28jt vs 2,62jt\. Penyebab utamanya: \*\*Belanja \+1,5jt\*\* — “beli kulkas” 1,5jt \(sekali besar\)/);
  assert.equal(a.assume, 'Bulan baru jalan 4 hari, jadi kupakai 30 hari terakhir (5 Nov – 4 Des) dibanding 30 hari sebelumnya.');
});

test('a budget that burst: when, why, the biggest spends, usual use', () => {
  for (const q of ['kenapa anggaran makan jebol?', 'kenapa anggaranku jebol']) {
    const a = A(q);
    assert.equal(a.text, 'Anggaran Makan & Minum lewat 100rb (terpakai 108% dari 1,2jt) — sudah lewat sejak 18 Des, waktu bulan baru jalan 58%. Dibanding 1–20 Nov (775rb) naik 525rb: **Makan +400rb** — ada yang baru: Sushi Tei 280rb dan Makan Siang lebih mahal per kali (rata-rata 36rb, dulu 30rb, +120rb); **Kopi & minuman +125rb** — Kopi Kenangan lebih sering (12x vs 7x, +125rb). Biasanya kamu pakai ±65% anggaran ini (rata-rata 3 bulan 775rb).', q);
    assert.equal(a.progress![0].tone, 'over'); assert.equal(a.rows!.length, 3);
  }
  assert.match(A('kenapa anggaranku jebol', mkEnv({ budgets: { makan: 5_000_000 } })).text, /^Semua anggaran masih aman 👍/);
  // early in the month (same days of last month), and a limit below the habit
  const early = A('kenapa anggaran makan jebol?', mkEnv({ today: '2026-12-05', budgets: { makan: 250_000 } }));
  assert.equal(early.text, 'Anggaran Makan & Minum lewat 30rb (terpakai 112% dari 250rb) — sudah lewat sejak 5 Des, waktu bulan baru jalan 16%. Dibanding 1–5 Nov (200rb) naik 80rb: **Kopi & minuman +50rb** — Kopi Kenangan lebih sering (4x vs 2x, +50rb); **Makan +30rb** — Makan Siang lebih mahal per kali (rata-rata 36rb, dulu 30rb, +30rb). Biasanya kamu pakai ±310% anggaran ini (rata-rata 3 bulan 775rb) — batasnya memang di bawah kebiasaanmu.');
  // against the average: amounts rounded to the thousand
  const avg = A('kenapa bulan ini boros?');
  assert.match(avg.text, /rata-rata 3 bulan sebelumnya di hari yang sama \(3,18jt\)/);
  assert.equal(avg.fall!.from.v % 1000, 0);
  assert.match(A('kenapa anggaran transport jebol', mkEnv({ budgets: { makan: 5_000_000 } })).text, /^Transportasi belum punya anggaran, jadi belum bisa jebol 😄 Transportasi bulan ini/);
  assert.match(A('kenapa anggaranku jebol', mkEnv({ budgets: {} })).text, /^Kamu belum pasang anggaran/);
});

test('"Kenapa?" on a comparison, and as a follow-up', () => {
  const c = A('bulan ini lebih boros dari bulan lalu?', phone);
  assert.deepEqual(c.next![0], { label: 'Kenapa?', ask: 'kenapa pengeluaran bulan ini naik dibanding bulan lalu' });
  assert.equal(Q('kenapa pengeluaran bulan ini naik dibanding bulan lalu', phone).intent, 'why');
  const prev = ask('pengeluaran bulan ini vs bulan lalu', phone).read;
  assert.equal(ask('kenapa?', phone, prev).follow, 'kenapa pengeluaran bulan ini naik dibanding bulan lalu');
  assert.equal(ask('kenapa?', phone, ask('habis berapa bulan ini', phone).read).follow, 'kenapa pengeluaran bulan ini naik');
  const bud = ask('sisa anggaran makan', env).read;
  assert.equal(ask('kok bisa?', env, bud).follow, 'kenapa anggaran makan jebol');
});
