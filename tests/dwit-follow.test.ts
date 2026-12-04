// Dwit stage 4a: follow-up questions borrow what they lack from the question before, and say how they were read.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ask, makeLex } from '../src/ask/index.ts';
import { core } from '../src/ask/follow.ts';
import { TODAY, TXS, WALLETS } from './fixtures/ask-data.ts';

const lex = makeLex(TXS, WALLETS);
const env = { today: TODAY, lex, book: 'pribadi', books: ['pribadi', 'usaha'], nick: '', wallet: (id: string) => WALLETS.find((w) => w.id === id)?.name || id, bookName: (id: string) => ({ pribadi: 'Pribadi', usaha: 'Usaha' } as Record<string, string>)[id] || id, walletsFull: WALLETS };
/** A conversation: each question gets the reading of the last answered one. Returns [follow, answer text] per turn. */
function talk(...qs: string[]): [string | undefined, string][] {
  let prev = null as ReturnType<typeof ask>['read'] | null;
  return qs.map((q) => {
    const r = ask(q, env, prev);
    if (!['chat', 'unknown', 'soon'].includes(r.answer.kind)) prev = r.read;
    return [r.follow, r.answer.text];
  });
}

test('follow-up markers and soft endings are only markers', () => {
  assert.equal(core('kalau bulan lalu gimana'), 'bulan lalu');
  assert.equal(core('gimana kalau yang pakai gopay aja'), 'pakai gopay');
  assert.equal(core('terus kopi'), 'kopi');
});

test('a new period, subject, wallet or book', () => {
  const t = talk('habis berapa buat bakso bulan ini', 'kalau bulan lalu?', 'kalau kopi?', 'yang pakai gopay aja', 'di buku usaha?');
  assert.equal(t[0][0], undefined);
  assert.deepEqual(t[1], ['habis berapa buat bakso bulan lalu', t[1][1]]);
  assert.match(t[1][1], /bulan lalu \(November\) habis 18rb buat bakso/i);
  assert.equal(t[2][0], 'habis berapa buat kopi bulan lalu');
  assert.match(t[2][1], /Kopi bulan lalu \(November\): 65rb dari 3x/);
  assert.equal(t[3][0], 'habis berapa buat kopi bulan lalu pakai gopay');
  assert.match(t[3][1], /25rb dari 1x/);
  assert.match(t[4][0] || '', /di buku usaha$/);
  const w = talk('saldo gopay', 'kalau ovo?');
  assert.equal(w[1][0], 'saldo ovo');
  assert.match(w[1][1], /^Saldo OVO sekarang/);
  assert.equal(talk('bulan lalu paling boros buat apa', 'kalau oktober?')[1][0], 'paling boros buat apa oktober');
  assert.equal(talk('kapan terakhir beli kopi janji jiwa', 'netflix?')[1][0], 'kapan terakhir beli netflix');
});

test('another kind of answer about the same thing; the period, wallet and book carry over', () => {
  const t = talk('habis berapa buat kopi bulan lalu', 'berapa kali?', 'rinciannya?', 'kapan terakhir?', 'rata-ratanya?');
  assert.equal(t[1][0], 'berapa kali kopi bulan lalu');
  assert.match(t[1][1], /kopi 3x/);
  assert.equal(t[2][0], 'rincian kopi bulan lalu');
  assert.equal(t[3][0], 'kapan terakhir kopi');
  assert.match(t[4][0] || '', /^rata-rata kopi/);
  const p = talk('pengeluaran bulan lalu', 'yang paling mahal?', 'di buku usaha?', 'berapa kali?');
  assert.equal(p[1][0], 'transaksi paling besar bulan lalu');
  assert.match(p[1][1], /“beli hp baru” 3,5jt \(5 Nov\)/);
  assert.equal(p[2][0], 'transaksi paling besar bulan lalu di buku usaha');
  assert.equal(p[3][0], 'berapa kali bulan lalu di buku usaha');
  assert.match(p[3][1], /1 transaksi pengeluaran, totalnya 120rb/);
});

test('pronouns stand for what was talked about', () => {
  const t = talk('kapan terakhir makan bakso', 'itu naik nggak?', 'harganya bulan lalu?');
  assert.equal(t[1][0], 'naik bakso');
  assert.match(t[1][1], /turun 5rb \(−25%\)/);
  assert.match(t[2][0] || '', /^harga bulan lalu bakso/);
});

test('a complete question starts a new topic', () => {
  const t = talk('habis berapa buat bakso bulan ini', 'berapa total pengeluaran bulan lalu', 'kapan terakhir isi bensin', 'saldo semua dompet');
  assert.deepEqual(t.map((x) => x[0]), [undefined, undefined, undefined, undefined]);
  assert.match(t[1][1], /^Pengeluaran bulan lalu \(November\): 6,11jt/);
  // chat and unknown answers are not a topic
  const c = talk('makasih', 'kalau bulan lalu?');
  assert.equal(c[1][0], undefined);
});
