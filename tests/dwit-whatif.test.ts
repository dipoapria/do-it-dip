// Dwit stage 5c-1: what-ifs — cut a habit (to so many times, stop, a part, a cheaper one, cooking instead with the
// cost guessed from kitchen groceries), a price change, an income change; per month and per year, "setara apa", and
// the effect on a savings goal.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ask, makeLex } from '../src/ask/index.ts';
import { readFreq, readWhatIf } from '../src/ask/whatread.ts';
import { ASSETS, DEBTS, GOALS, TODAY, TXS, WALLETS } from './fixtures/whatif-data.ts';

const env = { today: TODAY, lex: makeLex(TXS, WALLETS), book: 'pribadi', books: ['pribadi'], nick: '', wallet: (id: string) => id, bookName: (id: string) => id, walletsFull: WALLETS, assets: ASSETS, debts: DEBTS, goals: GOALS, budgets: {} };
const A = (q: string, e = env) => ask(q, e).answer;

test('reading what-ifs', () => {
  assert.deepEqual(readFreq('2x seminggu'), { n: 2, per: 'week' });
  assert.deepEqual(readFreq('dua kali sebulan'), { n: 2, per: 'month' });
  assert.deepEqual(readFreq('seminggu sekali'), { n: 1, per: 'week' });
  assert.deepEqual(readFreq('tiap hari'), { n: 1, per: 'day' });
  assert.deepEqual(readWhatIf('kalau ngopi cuma 2x seminggu'), { kind: 'cut', freq: { n: 2, per: 'week' } });
  assert.deepEqual(readWhatIf('kalau ngopi dikurangi 2x seminggu'), { kind: 'cut', freq: { n: 2, per: 'week' }, minus: true });
  assert.deepEqual(readWhatIf('kalau nggak jajan sebulan'), { kind: 'stop', months: 1 });
  assert.deepEqual(readWhatIf('kalau berhenti ngopi'), { kind: 'stop', months: undefined });
  assert.deepEqual(readWhatIf('kalau jajan dikurangi setengah'), { kind: 'part', frac: 0.5 });
  assert.deepEqual(readWhatIf('kalau ganti kopi sachet 5rb'), { kind: 'swap', price: 5000, freq: undefined });
  assert.deepEqual(readWhatIf('kalau masak sendiri 3x seminggu'), { kind: 'cook', freq: { n: 3, per: 'week' }, cook: undefined });
  assert.equal(readWhatIf('kalau masak sendiri 3x seminggu, biaya masak 20rb')?.cook, 20_000);
  assert.deepEqual(readWhatIf('kalau harga bensin naik 20%'), { kind: 'price', pct: 0.2 });
  assert.deepEqual(readWhatIf('kalau sewa naik jadi 1,8jt'), { kind: 'price', abs: 1_800_000 });
  assert.deepEqual(readWhatIf('kalau gaji naik 10%'), { kind: 'income', pct: 0.1 });
  assert.deepEqual(readWhatIf('kalau gaji jadi 9jt'), { kind: 'income', abs: 9_000_000 });
  assert.deepEqual(readWhatIf('kalau nggak dapat bonus'), { kind: 'income', drop: 'bonus' });
  // not what-ifs: follow-ups and the purchase question of 5a
  for (const q of ['kalau bulan lalu', 'kalau kopi', 'kalau sampai akhir bulan', 'kalau 300rb']) assert.equal(readWhatIf(q), null, q);
  assert.equal(ask('kalau beli sepatu 500rb masih aman?', env).read.q.intent, 'runway');
});

test('cutting a habit: to so many times, per month and year, setara, and the savings goal', () => {
  const a = A('kalau ngopi cuma sekali seminggu');
  assert.equal(a.text, 'Sekarang kamu ngopi ±3x seminggu, rata-rata 25rb sekali — ±330rb sebulan. Kalau cuma seminggu sekali, hemat ±220rb sebulan — ±2,6jt setahun. Setahun itu setara ±5 bulan cicilan Kredit motor, atau ±1,5 bulan sewa kos. Kalau selisihnya ditabung ke Dana darurat, tercapai sekitar Mei 2028 — 10 bulan lebih cepat (sebelumnya Mar 2029).');
  assert.equal(a.big, '+220rb/bulan'); assert.equal(a.bigSub, '±2,6jt setahun');
  assert.deepEqual(a.bars!.items.map((i) => [i.label, i.v, !!i.best]), [['Sekarang', 330_000, false], ['Kalau begitu', 110_000, true]]);
  assert.match(A('kalau ngopi 5x seminggu').text, /Jadi kalau 5x seminggu malah nambah ±220rb sebulan\.$/);
  // stop for a while, a part, a cheaper one
  assert.match(A('kalau nggak ngopi sebulan').text, /Kalau nggak ngopi sebulan, hemat ±330rb\.$/);
  assert.match(A('kalau ngopi dikurangi setengah').text, /Kalau ngopi dikurangi setengah, hemat ±160rb sebulan — ±1,95jt setahun\./);
  assert.match(A('kalau ganti kopi sachet 5rb').text, /^Sekarang kamu beli kopi ±3x seminggu.*Kalau ganti yang 5rb sekali, hemat ±260rb sebulan — ±3,15jt setahun\./);
  assert.match(A('kalau berhenti jajan').text, /belum nemu kebiasaan “jajan”/);
});

test('cooking instead of buying: the cost from kitchen groceries, and revising it', () => {
  const a = A('kalau masak sendiri 3x seminggu');
  assert.match(a.text, /^Sekarang kamu beli makan ±5,4x seminggu, rata-rata 50rb sekali — ±1,15jt sebulan\. Kalau masak sendiri 3x seminggu \(±10rb sekali masak, dari belanja dapurmu ±70rb seminggu ÷ 7\), hemat ±520rb sebulan — ±6,25jt setahun\./);
  assert.deepEqual(a.next!.slice(0, 2).map((c) => c.ask), ['kalau masak sendiri 3x seminggu, biaya masak 5rb', 'kalau masak sendiri 3x seminggu, biaya masak 15rb']);
  assert.match(A('kalau masak sendiri 3x seminggu, biaya masak 20rb').text, /\(±20rb sekali masak\), hemat ±390rb sebulan/);
  // no kitchen groceries recorded: asked
  const none = { ...env, lex: makeLex(TXS.filter((t) => t.note !== 'sayur dan bumbu'), WALLETS) };
  const q = A('kalau masak sendiri 3x seminggu', none);
  assert.match(q.text, /^Belum ada catatan belanja dapur/);
  assert.deepEqual(q.next!.map((c) => c.ask), ['kalau masak sendiri 3x seminggu, biaya masak 10rb', 'kalau masak sendiri 3x seminggu, biaya masak 15rb', 'kalau masak sendiri 3x seminggu, biaya masak 20rb']);
});

test('a price change: per time or a fixed cost, and the monthly room', () => {
  const a = A('kalau harga bensin naik 20%');
  assert.equal(a.text, 'Sekarang kamu beli bensin ±3,3x sebulan, rata-rata 100rb sekali — ±330rb sebulan. Kalau harganya naik 20%, jadi ±400rb sebulan, nambah ±67rb sebulan — ±800rb setahun. Setahun itu setara ±1,5 bulan cicilan Kredit motor, atau gaji ±2 hari kerja. Sisa per bulanmu (rata-rata 3 bulan) dari 4,37jt jadi 4,3jt.');
  assert.equal(a.tone, 'bad'); assert.ok(a.bars!.items[1].hot);
  // rent is compared with other things, never with rent itself; no goal talk for a cost
  assert.equal(A('kalau sewa naik jadi 1,8jt').text, 'Sewa sekarang 1,5jt sebulan. Kalau jadi 1,8jt, nambah ±300rb sebulan — ±3,6jt setahun. Setahun itu setara ±7 bulan cicilan Kredit motor, atau gaji ±10 hari kerja. Sisa per bulanmu (rata-rata 3 bulan) dari 4,37jt jadi 4,07jt.');
});

test('an income change: the room each month, the goal, the instalment ratio', () => {
  assert.equal(A('kalau gaji naik 10%').text, 'Pemasukanmu rata-rata 9,42jt sebulan (gaji 8jt), pengeluaran 5,05jt, jadi sisa 4,37jt. Kalau gaji naik 10% (+800rb): sisa per bulan jadi 5,17jt, bertambah ±800rb sebulan — ±9,6jt setahun. Setahun itu setara ±19 bulan cicilan Kredit motor, atau ±6 bulan sewa kos. Kalau selisihnya ditabung ke Dana darurat, tercapai sekitar Agu 2027 — 19 bulan lebih cepat (sebelumnya Mar 2029). Rasio cicilan tetap 5%.');
  const b = A('kalau nggak dapat bonus');
  assert.match(b.text, /Kalau nggak dapat bonus \(rata-rata 3 bulan ±670rb sebulan\): sisa per bulan jadi 3,71jt, berkurang ±670rb sebulan — ±8jt setahun\..* Rasio cicilan dari 5% jadi 6%\.$/);
  assert.equal(b.bars!.items[1].hot, true);
  assert.match(A('kalau gaji jadi 9jt').text, /Kalau gaji jadi 9jt \(\+1jt\): sisa per bulan jadi 5,37jt/);
});

test('follow-ups keep the habit; a goal can be named', () => {
  const prev = ask('kalau ngopi cuma sekali seminggu', env).read;
  assert.equal(ask('kalau berhenti?', env, prev).follow, 'kalau ngopi berhenti');
  assert.equal(ask('kalau berhenti ngopi?', env, prev).follow, undefined);
  assert.match(A('kalau ngopi cuma sekali seminggu untuk target dana darurat').text, /ditabung ke Dana darurat/);
  // without a change said, "kalau ngopi?" is not a what-if (it is the usual profile of the habit)
  assert.equal(ask('kalau ngopi?', env).read.q.intent, 'profile');
});

/* ---------------- stage 5c-2: saving toward a goal, paying a debt faster ---------------- */
const two = { ...env, goals: [...GOALS, { id: 'g2', name: 'Liburan Bali', icon: 'plane', color: '#3D8BFF', target: 5_000_000, deadline: '2027-06-30', log: [{ date: '2026-11-01', amount: 1_000_000 }], done: false, createdAt: 0 }] };

test('reading saving and debt what-ifs', () => {
  const R = (q: string) => readWhatIf(q, TODAY);
  assert.deepEqual(R('kalau nabung 1jt/bulan, kapan dana darurat tercapai'), { kind: 'save', rate: undefined, amount: 1_000_000, add: undefined, horizon: undefined, until: undefined });
  assert.deepEqual(R('nabung 500rb tiap bulan setahun dapat berapa'), { kind: 'save', rate: undefined, amount: 500_000, add: undefined, horizon: 12, until: undefined });
  assert.equal(R('nabung 500rb tiap bulan 6 bulan dapat berapa')?.horizon, 6);
  assert.deepEqual(R('kalau mau dana darurat tercapai juni 2027 nabung berapa'), { kind: 'save', rate: undefined, until: '2027-06' });
  assert.deepEqual(R('kalau sekarang kusisihkan 2jt ke dana darurat'), { kind: 'save', rate: undefined, lump: 2_000_000 });
  assert.equal(R('kalau nabung tambah 500rb')?.add, true);
  assert.deepEqual(R('kalau cicil 1jt/bulan kapan kredit motor lunas'), { kind: 'debt', rate: undefined, amount: 1_000_000, add: undefined, horizon: undefined, until: undefined });
  assert.equal(R('kalau bayar lebih 500rb tiap bulan, lunas kapan')?.add, true);
  assert.equal(R('kalau mau lunas akhir tahun depan cicil berapa')?.until, '2027-12');
  assert.deepEqual(R('kalau kubayar 2jt sekarang'), { kind: 'debt', rate: undefined, lump: 2_000_000 });
  assert.deepEqual(R('kalau kulunasi sekarang'), { kind: 'debt', rate: undefined, lump: 'all' });
  assert.equal(R('kalau cicil 1jt/bulan dengan bunga 12% setahun kapan lunas')?.rate, 0.12);
  // the plain plan questions of stage 3d stay as they are
  for (const q of ['dana darurat kapan tercapai', 'utangku berapa saja', 'kapan terakhir bayar cicilan']) assert.notEqual(ask(q, env).read.q.intent, 'whatif', q);
});

test('saving: so much a month, how much in a year, by a month, a lump sum now', () => {
  const a = A('kalau nabung 1jt/bulan, kapan dana darurat tercapai?');
  assert.equal(a.text, 'Dana darurat terkumpul 1jt dari 10jt (kurang 9jt). Dengan laju sekarang (±330rb/bulan) tercapai sekitar Mar 2029. Kalau nabung 1jt/bulan, tercapai sekitar Sep 2027 — 18 bulan lebih cepat. Itu 670rb lebih banyak dari biasanya; sisa per bulanmu (rata-rata 3 bulan) dari 4,37jt jadi 3,71jt.');
  assert.deepEqual(a.progress!.map((p) => [p.label, p.sub, p.v]), [['Sekarang · ±330rb/bulan', 'tercapai Mar 2029 · 6 bulan lagi 3jt', 3_000_000], ['Kalau 1jt/bulan', 'tercapai Sep 2027 · 6 bulan lagi 7jt', 7_000_000]]);
  assert.equal(A('nabung 500rb tiap bulan setahun dapat berapa').text, 'Nabung 500rb tiap bulan, dalam setahun terkumpul 6jt. Dana darurat jadi 7jt dari 10jt (70%). Itu 170rb lebih banyak dari biasanya; sisa per bulanmu (rata-rata 3 bulan) dari 4,37jt jadi 4,21jt.');
  assert.match(A('kalau mau dana darurat tercapai juni 2027 nabung berapa').text, /^Supaya Dana darurat tercapai Juni 2027 \(6 bulan lagi\), perlu nabung ±1,5jt\/bulan — sekarang ±330rb\/bulan, jadi tambah ±1,15jt\./);
  assert.equal(A('kalau sekarang kusisihkan 2jt ke dana darurat').text, 'Kalau sekarang kamu sisihkan 2jt ke Dana darurat, terkumpul 3jt dari 10jt (kurang 7jt). Dengan laju sekarang (±330rb/bulan) tercapai sekitar Sep 2028 — 6 bulan lebih cepat. Setelah disisihkan, pas gajian 25 Des masih sisa ±6,15jt.');
  assert.match(A('kalau nabung tambah 500rb').text, /Kalau nabung tambah 500rb \(jadi ±830rb\/bulan\), tercapai sekitar Nov 2027 — 16 bulan lebih cepat\./);
});

test('saving: the goal with the nearest deadline, its deadline, and the others as chips', () => {
  const a = A('kalau nabung 1jt/bulan kapan tercapai', two);
  assert.match(a.text, /^Liburan Bali terkumpul 1jt dari 5jt .* Tenggatnya Juni 2027: terkejar 👍/);
  assert.deepEqual(a.next, [{ label: 'Untuk Dana darurat', ask: 'kalau nabung 1jt/bulan kapan tercapai untuk target dana darurat' }]);
  assert.match(A('kalau nabung 1jt/bulan kapan tercapai untuk target dana darurat', two).text, /^Dana darurat terkumpul/);
  // a debt what-if after a saving one stands on its own (not read as the same goal)
  const prev = ask('kalau nabung 1jt/bulan kapan tercapai', two).read;
  const next = ask('kalau kubayar 2jt sekarang', two, prev);
  assert.equal(next.follow, undefined); assert.equal(next.read.q.wi?.kind, 'debt');
  assert.deepEqual(a.progress!.map((p) => p.v), [3_000_000, 5_000_000]);
});

test('debts: so much a month, more each month, by a month, part or all now, interest when said', () => {
  const a = A('kalau cicil 1jt/bulan, kapan kredit motor lunas?');
  assert.equal(a.text, 'Sisa Kredit motor 3jt dari 6jt. Dengan cicilan sekarang 500rb/bulan lunas sekitar Jun 2027 (6 bulan lagi). Kalau cicil 1jt/bulan, lunas sekitar Mar 2027 — 3 bulan lebih cepat. Itu 500rb lebih banyak dari cicilan sekarang; sisa per bulanmu (rata-rata 3 bulan) dari 4,37jt jadi 3,87jt. Rasio cicilan dari 5% jadi 11%.');
  assert.deepEqual(a.progress!.map((p) => p.sub), ['lunas Jun 2027 · 3 bulan lagi sisa 1,5jt', 'lunas Mar 2027 · 3 bulan lagi sisa Rp0']);
  assert.match(A('kalau bayar lebih 500rb tiap bulan, lunas kapan?').text, /Kalau cicil lebih 500rb \(jadi 1jt\/bulan\), lunas sekitar Mar 2027/);
  assert.equal(A('kalau mau lunas juni 2027 cicil berapa').text, 'Supaya Kredit motor lunas Juni 2027 (6 bulan lagi), cicil ±500rb/bulan — cicilan sekarang (500rb) sudah pas 👍.');
  assert.match(A('kalau mau kredit motor lunas maret 2027 cicil berapa').text, /cicil ±1jt\/bulan — sekarang 500rb\/bulan \(lunas Jun 2027\)\./);
  assert.equal(A('kalau kubayar 2jt sekarang').text, 'Kalau kamu bayar 2jt sekarang, sisa Kredit motor jadi 1jt — dengan 500rb/bulan lunas sekitar Feb 2027, 4 bulan lebih cepat. Setelah bayar, pas gajian 25 Des masih sisa ±6,15jt.');
  assert.match(A('kalau kulunasi sekarang').text, /^Kalau Kredit motor dilunasi sekarang \(3jt\), cicilan 500rb\/bulan selesai — 6 bulan lebih cepat dari jadwal \(Jun 2027\)\./);
  assert.match(A('kalau cicil 1jt/bulan dengan bunga 12% setahun kapan lunas').text, /lunas sekitar Jul 2027 \(7 bulan lagi\).*Dengan bunga 12% setahun, total bunga dari ±110rb jadi ±61rb\./);
});
