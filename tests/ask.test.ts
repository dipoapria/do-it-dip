// Dwit's question bank (stage 1): language, time, and whole questions against made-up records.
// Each meaning is asked several ways (slang, typos, word order); all must land on the same reading and number.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { norm, parseMoney, rs, dist } from '../src/ask/text.ts';
import { readTime } from '../src/ask/when.ts';
import { ask, firstQuestions, makeLex } from '../src/ask/index.ts';
import { prevOf, windows } from '../src/ask/period.ts';
import { rankPeriod } from '../src/ask/rank.ts';
import { TODAY, TXS, WALLETS } from './fixtures/ask-data.ts';

const lex = makeLex(TXS, WALLETS);
const env = { today: TODAY, lex, book: 'pribadi', books: ['pribadi', 'usaha'], nick: 'Bos', wallet: (id: string) => WALLETS.find((w) => w.id === id)?.name || id, bookName: (id: string) => ({ pribadi: 'Pribadi', usaha: 'Usaha' } as Record<string, string>)[id] || id };
const A = (q: string) => ask(q, env);
const units = (q: string) => A(q).read.q.units.map((u) => u.k + ':' + ('any' in u && u.k === 'w' ? u.any.join('/') : u.k === 'sub' ? u.sub : u.cat));

test('language: slang, honorifics, stretched letters, reduplication', () => {
  assert.equal(norm('Kpn trakhir mkn BASO bpk budi??'), 'kapan terakhir makan bakso pak budi');
  assert.equal(norm('brp total pengeluaran bln kmrn'), 'berapa total pengeluaran bulan kemarin');
  assert.equal(norm('rata2 jajan sehari'), 'rata-rata jajan sehari');
  assert.equal(norm('kopiii bangeeet'), 'kopi banget');
  assert.equal(norm('es teh manis'), 'es teh manis');           // "teh" before a word stays tea
  assert.equal(norm('beli 3x'), 'beli 3 kali');
});

test('language: rupiah in casual speech, and the short format', () => {
  const m = (s: string) => parseMoney(norm(s))?.value;
  assert.equal(m('di atas 500rb'), 500_000);
  assert.equal(m('lebih dari 1,5 juta'), 1_500_000);
  assert.equal(m('di atas 500'), 500_000);
  assert.equal(m('dua ratus lima puluh ribu'), 250_000);
  assert.equal(m('lima belas ribu'), 15_000);
  assert.equal(m('setengah juta'), 500_000);
  assert.equal(m('satu setengah juta'), 1_500_000);
  assert.equal(m('ceban'), 10_000);
  assert.equal(m('Rp 87.400'), 87_400);
  assert.equal(m('50k'), 50_000);
  assert.equal(m('2 kali'), undefined);
  assert.equal(m('dua minggu'), undefined);
  assert.deepEqual([500, 1000, 15000, 18500, 18750, 235150, 999999, 1250000, 12345678, 2e9, -18000].map(rs),
    ['Rp500', '1rb', '15rb', '18,5rb', '18,75rb', '235,2rb', '1jt', '1,25jt', '12,35jt', '2M', '−18rb']);
  assert.equal(dist('baso', 'bakso'), 1);
  assert.equal(dist('jnaji', 'janji'), 1);
});

test('time: periods, days, payday, ranges', () => {
  const c = { today: TODAY, paydays: ['2026-10-25', '2026-11-25'] };
  const one = (s: string) => { const r = readTime(norm(s), c).spans[0]; return r ? `${r.from}..${r.to}` : ''; };
  assert.equal(one('bulan ini'), '2026-12-01..2026-12-31');
  assert.equal(one('bln kmrn'), '2026-11-01..2026-11-30');
  assert.equal(one('bulan lalu'), '2026-11-01..2026-11-30');
  assert.equal(one('3 bulan lalu'), '2026-09-01..2026-09-30');
  assert.equal(one('3 bulan terakhir'), '2026-09-04..2026-12-03');
  assert.equal(one('minggu lalu'), '2026-11-23..2026-11-29');
  assert.equal(one('minggu ini'), '2026-11-30..2026-12-06');
  assert.equal(one('kemarin'), '2026-12-02..2026-12-02');
  assert.equal(one('kemarin lusa'), '2026-12-01..2026-12-01');
  assert.equal(one('senin kemarin'), '2026-11-30..2026-11-30');
  assert.equal(one('tgl 25 nov'), '2026-11-25..2026-11-25');
  assert.equal(one('tanggal 5'), '2026-11-05..2026-11-05');   // 5 Dec is still ahead
  assert.equal(one('5/10'), '2026-10-05..2026-10-05');
  assert.equal(one('oktober'), '2026-10-01..2026-10-31');
  assert.equal(one('desember lalu'), '2025-12-01..2025-12-31');
  assert.equal(one('okt 2025'), '2025-10-01..2025-10-31');
  assert.equal(one('tahun lalu'), '2025-01-01..2025-12-31');
  assert.equal(one('dari 1 okt sampai 15 okt'), '2026-10-01..2026-10-15');
  assert.equal(one('antara oktober dan november'), '2026-10-01..2026-11-30');
  assert.equal(one('sejak oktober'), '2026-10-01..2026-12-03');
  assert.equal(one('sebelum 1 nov'), '..2026-10-31');
  assert.equal(one('sejak gajian'), '2026-11-25..2026-12-03');
  assert.equal(one('pas gajian'), '2026-11-25..2026-11-25');
  assert.equal(one('akhir bulan lalu'), '2026-11-21..2026-11-30');
  assert.equal(one('weekend kemarin'), '2026-11-28..2026-11-29');
  assert.equal(one('q3'), '2026-07-01..2026-09-30');
  assert.equal(one('seminggu terakhir'), '2026-11-27..2026-12-03');
  assert.equal(one('selama ini'), '..2026-12-03');
  assert.equal(one('bawang 1/4 kg'), '');                       // a fraction, not a date
  assert.equal(readTime(norm('tadi pagi'), c).spans[0].tod, 'pagi');
  assert.equal(readTime(norm('tiap sabtu'), c).spans[0].wd, 6);
});

test('when: "kapan terakhir makan bakso", asked many ways', () => {
  for (const q of ['kapan terakhir makan bakso', 'kpn trakhir mkn baso', 'terakhir kali beli bakso kapan ya', 'bakso terakhir kapan?', 'kapan ya terakhir aku makan bakso', 'Kapan Terakhir Makan BAKSO??', 'kapan terakhir makan bkaso']) {
    const { read, answer } = A(q);
    assert.equal(read.q.intent, 'last', q);
    assert.deepEqual(units(q), ['w:bakso'], q);
    assert.equal(answer.rows?.[0].date, '2026-12-01', q);
    assert.match(answer.text, /1 Des/, q);
    assert.match(answer.text, /15rb/, q);
    assert.ok(answer.alts?.some((a) => a.label === 'Hanya Pak Budi'), q);
  }
});

test('when: a seller with an honorific, typos in the name, and the first time', () => {
  for (const q of ['kapan terakhir makan bakso pak budi', 'kpn trakhir mkn baso bpk budi', 'bakso pak budi terakhir kapan', 'kapan terakhir beli bakso bapak budi']) {
    const a = A(q).answer;
    assert.equal(a.rows?.[0].date, '2026-11-28', q);
    assert.match(a.text, /18rb/, q);
  }
  const f = A('kapan pertama kali beli kopi').answer;
  assert.equal(f.rows?.[0].date, '2026-09-12');
  assert.match(f.text, /12 Sep/);
});

test('when: subcategory words, dictionary words, and a ride', () => {
  for (const q of ['kapan terakhir isi bensin', 'terakhir isi bbm kapan', 'kapan terakhir beli bensin']) assert.equal(A(q).answer.rows?.[0].date, '2026-11-30', q);
  assert.equal(A('kapan terakhir beli pertamax').answer.rows?.[0].date, '2026-11-02');
  const g = A('kapan terakhir naik gojek');
  assert.equal(g.read.q.intent, 'last');
  assert.equal(g.answer.rows?.[0].date, '2026-11-17');
  assert.equal(A('kapan terakhir gajian').answer.rows?.[0].date, '2026-11-25');
  assert.equal(A('kapan terakhir ke indomaret').answer.rows?.[0].date, '2026-11-15');
});

test('how much: spending equals Rekap, flows, books, wallets', () => {
  // this month: 25 + 25 + 15 + 15 + 1.500 (rb)
  for (const q of ['pengeluaran bulan ini', 'habis berapa bulan ini', 'total pengeluaran bln ini', 'bulan ini abis brp', 'berapa pengeluaranku bulan ini']) {
    const a = A(q).answer;
    assert.equal(a.big, '1,58jt', q);
  }
  // November: everything with a category, the balance difference included, transfers excluded
  const nov = A('pengeluaran bulan lalu').answer;
  assert.equal(nov.big, '6,11jt');
  assert.match(nov.how!.join(' '), /Rp6\.114\.000/);
  assert.equal(A('pemasukan bulan lalu').answer.big, '8,02jt');
  assert.equal(A('pengeluaran pakai gopay bulan ini').answer.big, '25rb');
  assert.equal(A('pengeluaran di buku usaha bulan lalu').answer.big, '120rb');
  assert.equal(A('pengeluaran semua buku bulan lalu').answer.big, '6,23jt');
});

test('how much: a subject, with and without a period', () => {
  const a = A('berapa habis buat bakso');
  assert.equal(a.answer.big, '15rb');                  // this month by default…
  assert.match(a.answer.text, /Selama ini 144rb \(8x\)/); // …with the whole history
  for (const q of ['habis berapa buat bakso pak budi selama ini', 'total bakso pak budi selama ini']) assert.equal(A(q).answer.big, '109rb', q);
  assert.equal(A('pengeluaran makan bulan ini').answer.big, '80rb');
  assert.equal(A('habis brp buat transport bulan lalu').answer.big, '733rb');
  assert.equal(A('berapa habis buat ojol bulan lalu').answer.big, '79rb');
  assert.equal(A('berapa total gaji 3 bulan terakhir').answer.big, '24jt');
  // a receipt product counts its own line, not the whole receipt
  const s = A('berapa habis buat sabun selama ini').answer;
  assert.equal(s.big, '23rb');
  assert.match(s.how!.join(' '), /harga produknya saja/);
  // a shared bill counts my part
  assert.equal(A('makan bareng selama ini').answer.big, '50rb');
});

test('how often', () => {
  for (const q of ['berapa kali beli kopi bulan lalu', 'brp x beli kopi bln kemarin', 'seberapa sering beli kopi bulan lalu']) {
    const a = A(q).answer;
    assert.equal(a.big, '3x', q);                       // 4, 19 and 27 Nov
  }
  const i = A('berapa kali ke indomaret').answer;
  assert.equal(i.big, '2x');                              // one receipt split in two counts once
  assert.match(i.text, /Bulan ini belum ada/);
  assert.equal(A('berapa transaksi bulan ini').answer.big, '5x');
});

test('lists, prices, filters, time of day, weekdays', () => {
  const big = A('transaksi di atas 500rb bulan lalu').answer;
  assert.equal(big.rows?.length, 2);
  assert.match(big.text, /beli hp baru/);
  assert.equal(A('cari transaksi lebih dari 1 juta').answer.rows?.length, 3);
  const bw = A('berapa harga bawang bulan kemarin').answer;
  assert.equal(bw.rows?.length, 2);
  assert.match(bw.text, /bawang putih 8rb \(20 Nov, jumlah tidak dicatat\).*bawang merah 40rb\/kg \(12 Nov, dicatat 1\/4 kg 10rb\)/);
  assert.match(A('tadi pagi beli apa').answer.text, /kopi janji jiwa/);
  assert.match(A('kemarin malam makan apa').answer.text, /mie ayam/);
  assert.doesNotMatch(A('kemarin malam makan apa').answer.text, /nasi padang/);
  assert.match(A('pengeluaran tiap sabtu bulan lalu').answer.text, /tiap Sabtu/);
});

test('averages', () => {
  const d = A('rata-rata pengeluaran per hari').answer;
  assert.match(d.text, /sehari/);
  const t = A('rata-rata beli kopi').answer;
  assert.match(t.text, /sekali/);
});

test('a word alone gives its summary; what is not in the records is said plainly', () => {
  const b = A('bakso').answer;
  assert.match(b.text, /terakhir/);
  assert.match(b.text, /8x/);
  const n = A('kapan terakhir beli durian').answer;
  assert.equal(n.kind, 'unknown');
  assert.match(n.text, /durian/);
  const x = A('xyzabc');
  assert.equal(x.answer.kind, 'unknown');
});

test('talk: nickname, hello, thanks, help, and questions for later stages', () => {
  for (const [q, nick] of [['panggil aku bos aja', 'Bos'], ['panggil saya Rani ya', 'Rani'], ['mulai sekarang panggil gue kak ran', 'Kak Ran'], ['aku mau dipanggil boss', 'Boss']]) {
    const r = A(q);
    assert.equal(r.read.q.intent, 'nick', q);
    assert.equal(r.answer.nick, nick, q);
  }
  assert.equal(A('halo').read.q.intent, 'hello');
  assert.equal(A('makasih ya').read.q.intent, 'thanks');
  assert.equal(A('kamu bisa apa').read.q.intent, 'help');
  assert.equal(A('harga bakso pak budi naik berapa dibanding 3 bulan lalu').read.q.price, 'compare');
  assert.equal(A('bulan ini lebih boros dari bulan lalu?').read.q.intent, 'compare');
  assert.equal(A('telur lebih murah di indomaret atau alfamart').read.q.intent, 'shops');
  assert.equal(A('kenapa bulan ini boros').read.q.intent, 'why'); // stage 5b (tests/dwit-why.test.ts)
  assert.equal(A('tips hemat').read.q.intent, 'tip'); // stage 5d (tests/dwit-tips.test.ts)
});

test('first questions come from the notes, without a dangling "ke" / "di"', () => {
  const qs = firstQuestions(env, 6);
  assert.equal(qs.length, 6);
  for (const q of qs) {
    assert.doesNotMatch(q.label, /\b(ke|di|dari|buat|untuk|yang)\?$/, q.label);
    assert.ok(A(q.ask).answer.kind !== 'unknown', q.ask);
  }
});

test('periods compared: the same days while a period runs, the week from Monday, the month before', () => {
  const pv = prevOf({ from: '2026-12-01', to: '2026-12-31', label: 'bulan ini', unit: 'month', anchor: TODAY });
  assert.deepEqual([pv.from, pv.to, pv.label], ['2026-11-01', '2026-11-30', 'November']);
  const w = windows({ from: '2026-03-01', to: '2026-03-31', label: 'bulan ini', unit: 'month', anchor: '2026-03-31' }, { from: '2026-02-01', to: '2026-02-28', label: 'Februari', unit: 'month', anchor: '2026-02-28' }, '2026-03-31');
  assert.deepEqual([w.a.to, w.b.to, w.partial], ['2026-03-31', '2026-02-28', true]);   // February has no 29–31
});

test('this month against last month: same days, the biggest causes, last month in full', () => {
  for (const q of ['bulan ini lebih boros dari bulan lalu?', 'bln ini lbh boros dr bln kmrn?', 'pengeluaran bulan ini vs bulan lalu', 'apakah bulan ini lebih hemat dibanding bulan lalu', 'pengeluaranku naik dibanding bulan lalu?']) {
    const r = A(q), a = r.answer;
    assert.equal(r.read.q.intent, 'compare', q);
    assert.match(a.text, /bulan ini \(1–3 Des\) kamu lebih hemat 153rb \(−8,8%\) dibanding 1–3 Nov: 1,58jt vs 1,73jt/i, q);
    assert.match(a.text, /Paling hemat di: Transportasi −168rb \(sebelumnya ada “pertamax full tank”\), Hiburan −65rb.*; yang naik: Makan & Minum \+80rb/, q);
    assert.match(a.text, /November penuh: 6,11jt/, q);
    assert.equal(a.big, '−8,8%', q);
    assert.equal(a.tone, 'good', q);
    assert.deepEqual([a.chart2?.a.v.length, a.chart2?.b.v.length, a.chart2?.at, a.chart2?.a.v[2]], [3, 30, 2, 1_580_000], q);
  }
  // no comparison named: also the average of the months before, on the same days
  const b = A('boros nggak bulan ini').answer.text;
  assert.match(b, /lebih hemat 153rb/);
  assert.match(b, /rata-rata 3 bulan sebelumnya di hari yang sama \(617,7rb\)/);
  assert.match(A('pengeluaran naik?').answer.text, /1–3 Des.*1–3 Nov/);
});

test('two finished months, weeks, one category, income', () => {
  const o = A('oktober vs november').answer;
  assert.match(o.text, /^Bulan lalu kamu lebih boros 5,89jt \(26,7x lipat\) dibanding Oktober: 6,11jt vs 229rb/);
  assert.match(o.text, /Tanpa “beli hp baru” \(3,5jt\), selisihnya tinggal 2,38jt/);
  assert.equal(o.big, '26,7x');
  assert.equal(o.tone, 'bad');
  assert.equal(o.chart2?.b.v.length, 31);
  const w = A('minggu ini vs minggu lalu').answer.text;
  assert.match(w, /Minggu ini \(30 Nov – 3 Des\).*dibanding 23–26 Nov/);
  assert.match(w, /Di luar pengeluaran tetap \(sewa kos\), kamu lebih boros 85rb/);
  assert.match(A('transport bulan lalu vs oktober').answer.text, /Transportasi bulan lalu 733rb \(10x\), Oktober 30rb \(1x\).*Servis \+450rb \(“servis motor”\)/);
  assert.match(A('makan bulan ini vs bulan lalu').answer.text, /Makan & Minum 80rb \(4x\).*sedangkan 1–3 Nov belum ada/);
  const i = A('pemasukan bulan ini vs bulan lalu').answer.text;
  assert.match(i, /Gaji biasanya masuk tanggal 25, jadi belum kelihatan\. November penuh: 8,02jt/);
  assert.match(A('pemasukan bulan lalu vs oktober').answer.text, /hampir sama \(naik 15rb, \+0,2%\)/);
  assert.doesNotMatch(A('jajan minggu ini vs minggu lalu').answer.text, /penuh: Rp0/);
});

test('rankings: most spent by category (fixed costs named apart), biggest transactions, most often', () => {
  assert.equal(rankPeriod(A('paling boros buat apa').read.q, TODAY).span.label, '30 hari terakhir');   // the month is 3 days old
  const r = A('paling boros buat apa').answer;
  assert.match(r.text, /^30 hari terakhir paling banyak buat Belanja: 3,56jt \(80%\)/);
  assert.match(r.text, /Pengeluaran tetap \(sewa kos, 1,5jt\) nggak ikut peringkat\. Bulan ini baru 3 hari, jadi aku pakai 30 hari terakhir\./);
  assert.equal(r.bars?.items[0].hot, true);
  for (const q of ['bulan lalu paling boros buat apa', 'pengeluaran terbesar bulan lalu buat apa', 'bulan kemarin paling boros di mana', 'ranking pengeluaran bulan lalu']) {
    const t = A(q).answer.text;
    assert.equal(A(q).read.q.intent, 'rank', q);
    assert.match(t, /ulan lalu paling banyak buat Belanja: 3,56jt \(77%\)\. Lalu Transportasi 733rb \(16%\)/, q);
    assert.match(t, /Di Belanja paling besar “beli hp baru” 3,5jt; di Transportasi paling besar “servis motor” 450rb/, q);
  }
  assert.equal(A('top 3 pengeluaran bulan lalu').answer.bars?.items.length, 3);
  assert.match(A('transaksi paling besar bulan lalu').answer.text, /“beli hp baru” 3,5jt \(5 Nov\), “sewa kos” 1,5jt \(1 Nov\), “servis motor” 450rb/);
  assert.equal(A('transaksi paling mahal').read.q.rank, 'tx');
  assert.match(A('paling sering beli apa bulan lalu').answer.text, /Kopi & minuman 5x \(total 75rb\)\. Lalu Ojek online 4x/);
  assert.match(A('makan bulan lalu paling banyak buat apa').answer.text, /buat Kopi & minuman: 75rb \(39%\)/);
  assert.match(A('pemasukan terbesar dari mana bulan lalu').answer.text, /dari Gaji: 8jt/);
});

test('patterns: weekday, part of the month, around payday, time noted', () => {
  const w = A('hari apa paling boros');
  assert.equal(w.read.q.pattern, 'weekday');
  assert.match(w.answer.text, /3 bulan terakhir, kamu paling boros hari Selasa: rata-rata 19,08rb sehari/);
  assert.match(w.answer.text, /Nggak ikut: sewa kos \(pengeluaran tetap\), “servis motor” 450rb \(sekali besar\), “beli hp baru” 3,5jt \(sekali besar\)/);
  assert.deepEqual(w.answer.bars?.items.map((b) => b.label), ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu']);
  assert.match(A('weekend lebih boros nggak').answer.text, /akhir pekan rata-rata 11,27rb sehari, hari kerja 10,53rb — mirip/);
  assert.match(A('awal atau akhir bulan paling boros').answer.text, /paling boros di awal bulan \(tgl 1–10\): rata-rata 18,23rb sehari\. Tengah bulan 8,83rb, akhir bulan 5,1rb/);
  const g = A('habis gajian langsung boros?');
  assert.equal(g.read.q.pattern, 'payday');
  assert.match(g.answer.text, /^Seminggu setelah gajian pengeluaran rata-rata 32rb, seminggu sebelumnya 57rb — habis gajian malah lebih hemat 25rb \(−44%\)\. Dari 3 kali gajian \(25 Sep, 25 Okt, 25 Nov\)/);
  const j = A('jam berapa paling sering ngopi');
  assert.equal(j.read.q.pattern, 'tod');
  assert.match(j.answer.text, /ngopi paling sering siang: 8x dari 9.*Ini jam kamu mencatat, bukan jam beli/);
  assert.match(A('kopi paling sering hari apa').answer.text, /3 bulan terakhir, kopi paling sering hari Kamis: 4x/);
  // not patterns
  assert.equal(A('sejak gajian habis berapa').read.q.intent, 'sum');
  assert.equal(A('lebih boros bulan ini atau bulan lalu').read.q.intent, 'compare');
  assert.equal(A('kenapa bulan lalu boros').read.q.intent, 'why');
});
