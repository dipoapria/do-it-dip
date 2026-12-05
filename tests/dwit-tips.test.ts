// Dwit stage 5d-1: saving tips — the 3 biggest chances (habits with their thriftiest month, a cheaper shop,
// subscriptions, a category above usual), one line of praise, categories excluded by the person, "Sudah tahu" for
// 30 days, and ideas for one habit.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ask, makeLex } from '../src/ask/index.ts';
import { RULES, TODAY, TXS, WALLETS } from './fixtures/tips-data.ts';

const mk = (noTip: string[] = [], tipSeen: Record<string, string> = {}) => ({ today: TODAY, lex: makeLex(TXS, WALLETS), book: 'pribadi', books: ['pribadi'], nick: '', wallet: (id: string) => id, bookName: (id: string) => id, walletsFull: WALLETS, rules: RULES, noTip, tipSeen });
const env = mk();
const A = (q: string, e = env) => ask(q, e).answer;
const keys = (q: string, e = env) => (A(q, e).tips || []).map((t) => t.key);

test('which questions are tips', () => {
  for (const q of ['gimana biar hemat?', 'saran hemat dong', 'tips ngurangin ngopi', 'gimana biar jajan nggak boros', 'cara berhemat']) assert.equal(ask(q, env).read.q.intent, 'tip', q);
  assert.deepEqual(ask('jangan sarankan kesehatan', env).read.q.tipCfg, { cat: 'kesehatan', on: false });
  assert.deepEqual(ask('boleh sarankan makan lagi', env).read.q.tipCfg, { cat: 'makan', on: true });
  // not tips: why, the payday question of 5a, what-ifs
  assert.equal(ask('kenapa bulan ini boros', env).read.q.intent, 'why');
  assert.equal(ask('gimana biar cukup sampai gajian', env).read.q.intent, 'runway');
  assert.equal(ask('gimana kalau ngopi dikurangi setengah', env).read.q.intent, 'whatif');
});

test('the 3 biggest chances, with praise; a category above usual is not counted as a monthly saving', () => {
  const a = A('gimana biar hemat?');
  assert.equal(a.text, 'Ini 3 peluang hemat terbesar dari catatanmu, bisa ±460rb sebulan. Yang sudah bagus: Transportasi 63% lebih rendah dari biasanya 👍');
  assert.equal(a.big, '±460rb/bulan');
  assert.deepEqual(a.tips!.map((t) => [t.key, t.title, t.save, !!t.over]), [
    ['cat:belanja:2026-12', 'Belanja lagi tinggi', 660_000, true],
    ['habit:makan siang', 'Makan siang', 310_000, false],
    ['habit:kopi kenangan', 'Kopi kenangan', 150_000, false],
  ]);
  assert.equal(a.tips![2].text, '±10x sebulan, rata-rata ±25rb sekali (±250rb). Oktober kamu cuma 4x — kalau kembali ke situ, hemat ±150rb sebulan.');
  assert.deepEqual([a.tips![2].askLabel, a.tips![2].ask], ['Hitung kalau 4x sebulan', 'kalau kopi kenangan cuma 4x sebulan']);
  assert.equal(a.tips![0].ask, 'kenapa belanja bulan ini naik');
  // the chip question works as a what-if
  assert.match(A(a.tips![2].ask!).text, /Kalau cuma 4x sebulan, hemat ±150rb sebulan/);
});

test('excluded categories are never suggested; subscriptions and the cheaper shop come up', () => {
  assert.deepEqual(keys('saran hemat dong', mk(['makan', 'belanja'])), ['sub:spotify', 'habit:gojek kantor', 'sub:netflix']);
  const s = A('saran hemat dong', mk(['makan', 'belanja'])).tips![0];
  assert.equal(s.text, '±55rb sebulan (660rb setahun). Masih sering dipakai? Kalau berhenti, hemat ±55rb sebulan.');
  const shop = A('gimana biar hemat', mk(['makan', 'hiburan', 'transport'])).tips!.find((t) => t.key.startsWith('shop:'))!;
  assert.equal(shop.text, 'Di Alfamart 34rb/kg, di Indomaret 28rb/kg. Kamu beli ±2 kg sebulan di Alfamart — kalau di Indomaret, hemat ±12rb sebulan.');
  assert.equal(shop.ask, 'telur di alfamart atau indomaret');
  // set by chat
  assert.match(A('jangan sarankan makan').text, /^Oke, Makan & Minum nggak akan kusarankan lagi\./);
  assert.deepEqual(A('jangan sarankan makan').noTip, { cat: 'makan', on: false });
  assert.equal(A('boleh sarankan makan lagi', mk(['makan'])).text, 'Oke, Makan & Minum boleh kusarankan lagi.');
});

test('"Sudah tahu" rests a tip for 30 days', () => {
  const seen = { 'cat:belanja:2026-12': '2026-12-10', 'habit:makan siang': '2026-11-01' };
  assert.deepEqual(keys('gimana biar hemat?', mk([], seen)), ['habit:makan siang', 'habit:kopi kenangan', 'sub:spotify']);
});

test('ideas for one habit: the thriftiest month, a cheaper kind, the days it happens most', () => {
  const a = A('tips ngurangin ngopi');
  assert.equal(a.text, 'Ngopi ±11x sebulan (±260rb). Ini 3 ide dari catatanmu sendiri:');
  assert.equal(a.big, 'hingga ±160rb/bulan');
  assert.deepEqual(a.tips!.map((t) => t.title), ['Patokannya bulan terhematmu', 'Kopi Sachet lebih murah', 'Paling sering Senin & Rabu']);
  assert.equal(a.tips![1].text, 'Kopi Kenangan rata-rata 25rb, Kopi Sachet 5rb. Kalau separuhnya pindah ke Kopi Sachet, hemat ±100rb sebulan.');
  assert.equal(a.tips![0].ask, 'kalau ngopi cuma 4x sebulan');
  assert.match(A('tips ngurangin nonton').text, /belum nemu “nonton”/);
});

test('early in the month a category is compared per 30 days', () => {
  const today = '2026-12-06', e = { ...mk(), today, lex: makeLex(TXS.filter((t) => t.date <= today), WALLETS) };
  assert.equal(A('gimana biar hemat', e).tips![0].text, '30 hari terakhir 668rb, biasanya ±68rb per 30 hari — lebih ±600rb.');
});
