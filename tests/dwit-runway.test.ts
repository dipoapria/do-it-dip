// Dwit stage 5a: enough until payday / the end of the month / a date, how many days the money lasts, safe per day,
// a purchase, a new instalment, when payday is (schedule, history, said; weekends), and a payday said.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ask, makeLex, type AskEnv } from '../src/ask/index.ts';
import { readRunway } from '../src/ask/runread.ts';
import { ASSETS, BUDGETS, DEBTS, GOALS, RULES, TODAY, TXS, WALLETS } from './fixtures/runway-data.ts';

const mkEnv = (o: { today?: string; txs?: typeof TXS; wallets?: typeof WALLETS; rules?: typeof RULES; payDay?: number } = {}): AskEnv => {
  const today = o.today || TODAY, txs = (o.txs || TXS).filter((t) => t.date <= today), wallets = o.wallets || WALLETS;
  return { today, lex: makeLex(txs, wallets), book: 'pribadi', books: ['pribadi'], nick: '', wallet: (id: string) => id, bookName: (id: string) => id, walletsFull: wallets, recon: {}, reconLog: [], assets: ASSETS, debts: DEBTS, goals: GOALS, budgets: BUDGETS, rules: o.rules || RULES, payDay: o.payDay || 0 };
};
const env = mkEnv();
const A = (q: string, e = env) => ask(q, e).answer;
const poorer = (by: number) => WALLETS.map((w) => (w.id === 'bsb' ? { ...w, init: w.init - by } : w));

test('which runway question is asked', () => {
  const R = (q: string) => readRunway(q.toLowerCase().replace(/[?!]/g, '').trim());
  for (const q of ['cukup nggak sampai gajian?', 'uangku cukup nggak', 'duit masih aman sampai gajian?', 'saldo cukup sampai gajian ga']) assert.equal(R(q)?.rmode, 'payday', q);
  assert.deepEqual(R('cukup sampai akhir bulan?'), { rmode: 'until', until: 'eom' });
  assert.deepEqual(R('uangku cukup sampai tgl 20'), { rmode: 'until', until: 20 });
  for (const q of ['uangku tahan berapa hari', 'kapan uangku habis', 'berapa lama lagi uangku']) assert.equal(R(q)?.rmode, 'days', q);
  for (const q of ['sehari boleh habis berapa', 'jatah harian sampai gajian', 'batas aman per hari']) assert.equal(R(q)?.rmode, 'perday', q);
  assert.deepEqual(R('kalau beli sepatu 500rb masih aman?'), { rmode: 'afford', cost: 500_000, costWhat: 'sepatu', tenor: undefined });
  assert.equal(R('mampu beli laptop 5 juta?')?.cost, 5_000_000);
  assert.equal(R('aman nggak beli iphone 15 seharga 15jt')?.cost, 15_000_000);
  assert.deepEqual(R('aman nggak ambil cicilan hp 500rb/bulan 12 bulan'), { rmode: 'credit', cost: 500_000, costWhat: 'hp', tenor: 12 });
  assert.equal(R('kalau nambah cicilan 300rb sebulan masih aman?')?.rmode, 'credit');
  for (const q of ['kapan gajian', 'gajian berapa hari lagi', 'tanggal berapa aku gajian']) assert.equal(R(q)?.rmode, 'when', q);
  assert.deepEqual(R('gajianku tanggal 28'), { rmode: 'setpay', payDay: 28 });
  assert.deepEqual(R('aku gajian tiap tanggal 25'), { rmode: 'setpay', payDay: 25 });
  assert.deepEqual(R('gajian tiap akhir bulan'), { rmode: 'setpay', payDay: 31 });
  // not runway questions
  for (const q of ['kapan terakhir gajian', 'aman nggak bulan ini', 'cicilanku aman nggak', 'anggaran makan cukup sampai akhir bulan', 'saldo gopay', 'kalau ngopi cuma 2x seminggu hemat berapa', 'habis berapa beli bakso 15rb']) assert.equal(R(q), null, q);
  assert.equal(ask('kapan terakhir gajian', env).read.q.intent, 'last');
  assert.equal(ask('cicilanku aman nggak', env).read.q.pmode, 'dsr');
});

test('enough until payday: money, needs on their days, what is left', () => {
  const a = A('cukup nggak sampai gajian?');
  assert.equal(a.text, 'Cukup kok 👍 Sampai gajian Jumat, 25 Des (20 hari lagi), uangmu 6,63jt + masuk 45rb dan perkiraan kebutuhannya ±2,45jt, jadi pas gajian masih sisa ±4,2jt.');
  assert.equal(a.big, '±4,2jt'); assert.equal(a.tone, 'good');
  assert.match(a.assume!, /^Gajian kuanggap 25 Des, dari jadwal rutin “Gaji” \(tiap tgl 25\)\./);
  // the statement: money without the goal's 1jt, spending (food budget left is more than the habit), the loan, schedules,
  // wifi guessed from last month, the bond coupon; rent (28 Des) and the salary itself are after payday
  assert.deepEqual(a.ledger!.map((l) => `${l.label}|${l.v}`), [
    'Uang sekarang|6628000', 'Belanja harian (perkiraan)|-1253495', 'Cicilan Kredit motor|-500000', 'Netflix|-54000', 'Wifi|-350000', 'Kupon ORI026|45000', 'Token listrik|-300000', 'Perkiraan sisa saat gajian|4200000',
  ]);
  assert.match(a.ledger![1].sub!, /±64rb\/hari × 20 hari · ikut sisa anggaran/);
  assert.match(a.ledger![4].sub!, /15 Des · tebakan dari bulan lalu/);
  // the balance line: now, then the end of each day to payday; the bigger flows marked
  assert.equal(a.proj!.pts.length, 21); assert.equal(a.proj!.pts[0], 6_628_000); assert.equal(a.proj!.pts[20], 4_215_505);
  assert.deepEqual(a.proj!.marks.map((m) => `${m.i}:${m.label}`), ['6:Cicilan Kredit motor', '11:Wifi', '16:Token listrik']);
  // how: the big one-off (a new phone) is left out of the habit; schedules and the loan are not in it either
  assert.match(a.how!.join(' '), /rata-rata 91 hari terakhir per kategori \(Rp54\.286\/hari\).*\(1 transaksi\)/);
  assert.match(a.how!.join(' '), /Rp6\.628\.000 − Rp2\.457\.495 \+ Rp45\.000 = Rp4\.215\.505/);
});

test('tight, and not enough: how short, when it runs out, safe per day, the reserve', () => {
  const tight = A('cukup nggak sampai gajian', mkEnv({ wallets: poorer(4_050_000) }));
  assert.match(tight.text, /^Pas-pasan nih: sampai gajian Jumat, 25 Des \(20 hari lagi\), uangmu 2,58jt \+ masuk 45rb dan kebutuhannya ±2,45jt, jadi pas gajian sisa cuma ±170rb\. Biar aman, belanja harian maksimal 72rb \(biasanya ±54rb\)\. Masih ada 1jt yang disisihkan untuk target Dana darurat dan kas Ajaib 500rb kalau darurat\.$/);
  assert.equal(tight.tone, 'flat');
  const short = A('cukup nggak sampai gajian', mkEnv({ wallets: poorer(4_500_000) }));
  assert.match(short.text, /^Kayaknya kurang 😬 Sampai gajian Jumat, 25 Des \(20 hari lagi\), uangmu 2,13jt \+ masuk 45rb dan perkiraan kebutuhannya ±2,45jt, jadi kurang ±280rb\. Kalau belanja seperti biasa, uang habis sekitar Minggu, 20 Des\. Supaya cukup, belanja harian maksimal 49rb \(biasanya ±54rb\)\. Masih ada 1jt/);
  assert.equal(short.big, '−280rb'); assert.equal(short.tone, 'bad');
  // the bills alone are more than the money
  assert.match(A('cukup nggak sampai gajian', mkEnv({ wallets: poorer(7_000_000) })).text, /Tagihan dan cicilannya saja sudah lebih dari uangmu\./);
});

test('until the end of the month or a date: the salary and rent on the way are counted', () => {
  const a = A('uangku cukup sampai akhir bulan?');
  assert.match(a.text, /^Cukup kok 👍 Sampai akhir bulan, 31 Des \(26 hari lagi\), uangmu 6,63jt \+ masuk 8,05jt dan perkiraan kebutuhannya ±4,1jt, jadi di akhir bulan masih sisa ±10,55jt\.$/);
  assert.ok(a.ledger!.some((l) => l.label === 'Gaji' && l.v === 8_000_000));
  assert.ok(a.ledger!.some((l) => l.label === 'Sewa kos' && l.v === -1_200_000 && /28 Des · tebakan dari bulan lalu/.test(l.sub || '')));
  assert.match(a.assume!, /^Termasuk gaji 25 Des — dari jadwal rutin/);
  const d = A('cukup sampai tanggal 20?');
  assert.match(d.text, /Sampai Minggu, 20 Des \(15 hari lagi\).*di tgl 20 masih sisa ±4,45jt/);
  assert.ok(d.ledger!.some((l) => l.label === 'Token listrik'), 'the 20th itself is covered');
});

test('how many days the money lasts, and safe per day', () => {
  const a = A('uangku tahan berapa hari?');
  assert.match(a.text, /^Tanpa gaji berikutnya, uangmu \(6,63jt\) tahan sekitar 54 hari — sampai ±Kamis, 28 Jan 2027, kalau belanja seperti biasa \(±54rb\/hari\) plus tagihan dan cicilannya\. Gajian Jumat, 25 Des \(20 hari lagi\), jadi aman\./);
  assert.equal(a.big, '±54 hari');
  const p = A('sehari boleh habis berapa sampai gajian?');
  assert.match(p.text, /^Sampai gajian Jumat, 25 Des \(20 hari\), aman belanja maksimal 280rb sehari — biasanya kamu habis ±54rb sehari, jadi masih longgar 👍\.$/);
  assert.equal(p.ledger!.at(-1)!.v, 5_469_000);
  assert.match(A('sehari boleh habis berapa', mkEnv({ wallets: poorer(4_500_000) })).text, /maksimal 49rb sehari — biasanya kamu habis ±54rb sehari, jadi pas dengan kebiasaanmu\./);
  assert.match(A('sehari boleh habis berapa', mkEnv({ wallets: poorer(5_000_000) })).text, /maksimal 24rb sehari — .*perlu lebih hemat ±30rb sehari\. Masih ada 1jt/);
});

test('a purchase: still enough, tight, a budget that bursts, or not yet', () => {
  assert.match(A('kalau beli sepatu 500rb masih aman?').text, /^Aman 👍 Setelah beli sepatu 500rb, pas gajian masih sisa ±3,7jt \(tanpa beli ±4,2jt\)\.$/);
  assert.match(A('kalau beli makan malam 1,5jt aman?').text, /^Uangnya cukup: setelah beli makan malam 1,5jt, pas gajian masih sisa ±2,9jt\. Tapi anggaran Makan & Minum bulan ini jadi lewat 180rb\.$/);
  const no = A('kalau beli laptop 5jt aman nggak?');
  assert.match(no.text, /^Belum aman: kalau beli laptop 5jt sekarang, sampai gajian Jumat, 25 Des kurang ±780rb — uang habis sekitar Kamis, 17 Des\. Kalau belinya setelah gajian 25 Des, uang sampai gajian tetap aman\./);
  assert.equal(no.ledger!.find((l) => l.label === 'Beli laptop')?.v, -5_000_000);
  assert.equal(no.proj!.marks[0].label, 'Beli laptop');
  assert.match(A('kalau beli sepatu 500rb masih aman?', mkEnv({ wallets: poorer(4_500_000) })).text, /^Belum aman: tanpa beli sepatu pun, sampai gajian Jumat, 25 Des uangmu sudah kurang ±280rb\. Kalau ditambah 500rb, kurangnya jadi ±780rb\./);
});

test('a new instalment: the instalment ratio and the monthly room', () => {
  const a = A('aman nggak ambil cicilan hp 500rb/bulan 12 bulan?');
  assert.equal(a.text, 'Cicilan baru hp 500rb/bulan bikin total cicilanmu 1jt = 13% dari pemasukan rata-rata (8jt) — masih di bawah batas aman 30%. Rata-rata 3 bulan, pemasukan 8jt dan pengeluaran 5,16jt, jadi sisa 2,84jt/bulan; setelah cicilan baru tinggal 2,34jt. Totalnya 6jt selama 12 bulan.');
  assert.equal(a.big, '13%'); assert.equal(a.tone, 'good');
  assert.match(A('kalau nambah cicilan 2jt sebulan masih aman?').text, /= 31% dari pemasukan rata-rata \(8jt\) — sudah lewat batas aman 30%, mulai berat/);
});

test('payday: the schedule, the history, what was said, weekends, already in', () => {
  assert.match(A('kapan gajian?').text, /^Gajian berikutnya Jumat, 25 Des — 20 hari lagi\.$/);
  // no salary schedule: from the history (25, 25, 23 Oct, 25)
  const hist = mkEnv({ rules: RULES.filter((r) => r.id !== 'r1') });
  assert.match(A('kapan gajian', hist).assume!, /dari riwayat: gaji biasanya masuk tgl 25/);
  // said: the 26th is a Saturday in December; salary came on the Friday before when the 26th... the 25th Sep, a Friday
  const said = A('kapan gajian', mkEnv({ payDay: 26 }));
  assert.match(said.text, /Gajian berikutnya Jumat, 25 Des/);
  assert.match(said.assume!, /katamu gajian tiap tgl 26; 26 Des jatuh hari Sabtu, dan dulu gaji pernah masuk Jumat sebelumnya/);
  // a weekend payday with no example yet: kept, and said
  const oct = A('kapan gajian', mkEnv({ today: '2026-10-20' }));
  assert.match(oct.text, /Minggu, 25 Okt/);
  assert.match(oct.assume!, /25 Okt jatuh hari Minggu dan belum ada contohnya di riwayat, jadi kuanggap tetap tanggal itu/);
  // salary already in today → the next one; due today and not in yet → today
  assert.match(A('kapan gajian', mkEnv({ today: '2026-11-25' })).text, /Jumat, 25 Des — 30 hari lagi/);
  const notYet = mkEnv({ today: '2026-11-25', txs: TXS.filter((t) => t.date !== '2026-11-25') });
  assert.match(A('kapan gajian', notYet).text, /^Hari ini gajian 🎉/);
  assert.match(A('cukup nggak sampai gajian', notYet).text, /^Hari ini kan gajian 🎉/);
});

test('no payday known: ask once, then remember it', () => {
  // the same money, but nothing says it is salary
  const none = mkEnv({ rules: RULES.filter((r) => r.id !== 'r1'), txs: TXS.map((t) => (t.cat === 'gaji' ? { ...t, cat: 'masuk_lain', note: 'Transfer masuk', rec: undefined } : t)) });
  const a = A('cukup nggak sampai gajian?', none);
  assert.match(a.text, /^Aku belum tahu kamu gajian tanggal berapa/);
  assert.deepEqual(a.next!.map((c) => c.ask), ['gajianku tanggal 1', 'gajianku tanggal 25', 'gajianku tanggal 28', 'gajianku tiap akhir bulan']);
  assert.equal(a.payAsk, 'cukup nggak sampai gajian?');
  const s = A('gajianku tanggal 28', none);
  assert.equal(s.text, 'Oke, gajianmu tiap tanggal 28 kuingat 👍'); assert.equal(s.payDay, 28);
  assert.match(A('gajianku tanggal 28').text, /Di jadwal rutin, gaji tercatat tgl 25 — mulai sekarang aku pakai tgl 28 sesuai katamu\./);
  // the end of the month needs no payday
  assert.match(A('cukup sampai akhir bulan?', none).text, /^Cukup kok/);
  // a payday said, but no amount anywhere: the salary is not counted, and that is said
  const saidNone = mkEnv({ rules: RULES.filter((r) => r.id !== 'r1'), txs: TXS.map((t) => (t.cat === 'gaji' ? { ...t, cat: 'masuk_lain', note: 'Transfer masuk', rec: undefined } : t)), payDay: 25 });
  assert.equal(A('cukup sampai akhir bulan?', saidNone).assume, 'Gaji 25 Des belum ikut dihitung — jumlahnya belum ada di jadwal rutin atau catatan.');
});

test('follow-ups after a money question', () => {
  const prev = ask('cukup nggak sampai gajian', env).read;
  assert.equal(ask('kalau sampai akhir bulan?', env, prev).follow, 'cukup nggak sampai akhir bulan');
  const buy = ask('kalau beli sepatu 500rb masih aman?', env).read;
  assert.equal(ask('kalau 300rb?', env, buy).follow, 'kalau beli sepatu 300 ribu masih aman');
  assert.equal(ask('kalau beli tas 2jt?', env, buy).follow, 'beli tas 2 juta masih aman nggak');
});
