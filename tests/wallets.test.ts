// Dwit stage 3b: balances (now and on a past day), one wallet's flows, spending per wallet, admin fees, transfers,
// and the balance check.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ask, makeLex } from '../src/ask/index.ts';
import { balanceAt } from '../src/ask/wallets.ts';
import { RECON, TODAY, TXS, WALLETS } from './fixtures/wallet-data.ts';

const lex = makeLex(TXS, WALLETS);
const env = { today: TODAY, lex, book: 'pribadi', books: ['pribadi'], nick: '', wallet: (id: string) => WALLETS.find((w) => w.id === id)?.name || id, bookName: (id: string) => id, walletsFull: WALLETS, recon: RECON, reconLog: [] };
const A = (q: string) => ask(q, env).answer;
const Q = (q: string) => ask(q, env).read.q;

test('balances are the same as in the app: opening balance, in, out, transfers', () => {
  const w = (id: string) => WALLETS.find((x) => x.id === id)!;
  assert.equal(balanceAt(TXS, w('bsb')), 10_131_500);
  assert.equal(balanceAt(TXS, w('gopay')), 257_000);
  assert.equal(balanceAt(TXS, w('bsb'), '2026-11-30'), 11_682_500);
});

test('balance now: the total as on Beranda, securities cash apart', () => {
  for (const q of ['total uangku berapa', 'uang saya ada berapa', 'saldo semua dompet', 'sisa saldo semua dompet sekarang']) {
    assert.equal(Q(q).wmode, 'balance', q);
    assert.match(A(q).text, /^Total saldo dompetmu sekarang 10,71jt: BSB 10,13jt, Tunai 280rb, GoPay 257rb, OVO 45rb\. Kas di sekuritas \(IPOT\) 1jt dihitung terpisah\./, q);
    assert.deepEqual(A(q).wallets?.map((x) => x.id), ['bsb', 'tunai', 'gopay', 'ovo'], q);
  }
  const g = A('saldo gopay berapa');
  assert.match(g.text, /^Saldo GoPay sekarang 257rb\. Terakhir dipakai Minggu kemarin, 29 Nov: “kopi” 25rb\. Terakhir dicocokkan 1 Des \(pas\)\./);
  assert.equal(g.big, '257rb');
});

test('balance on a past day', () => {
  assert.match(A('saldo bsb akhir bulan lalu').text, /^Saldo BSB akhir bulan lalu \(30 Nov\) 11,68jt\. Sekarang 10,13jt \(turun 1,55jt\)\./);
  assert.match(A('saldo awal bulan ini').text, /^Total saldo dompetmu awal bulan ini \(1 Des\) 12,23jt.*Sekarang 10,71jt \(turun 1,52jt\)/);
});

test('one wallet in and out, transfers apart; spending per wallet', () => {
  assert.match(A('masuk keluar gopay bulan lalu').text, /^GoPay bulan lalu: masuk 300rb \(transfer dari BSB 300rb\); keluar 43rb \(pengeluaran 43rb\)\. Saldo Rp0 → 257rb\./);
  const r = A('dompet mana paling banyak keluar');
  assert.equal(Q('dompet mana paling banyak keluar').wmode, 'rank');
  assert.match(r.text, /^30 hari terakhir paling banyak keluar dari BSB: 1,52jt \(96%\)\. Lalu GoPay 43rb/);
  assert.doesNotMatch(r.text, /IPOT/);   // a transfer to RDN is not spending
});

test('admin fees with the route that cost the most; transfers between own wallets', () => {
  assert.match(A('biaya admin berapa').text, /^30 hari terakhir biaya admin 18,5rb dari 4x\. Paling banyak BSB → GoPay: 2,5rb tiap kali, 2x = 5rb\. Lalu BSB → OVO 1rb \(1x\)\. 1 biaya lain bukan dari transfer/);
  assert.match(A('biaya admin bulan lalu').text, /^Bulan lalu biaya admin 17,5rb dari 3x/);
  assert.match(A('transfer antar dompet bulan lalu').text, /^Bulan lalu ada 3x transfer antardompet, total 1,3jt: BSB → IPOT 1jt \(1x\), BSB → GoPay 300rb \(2x\)/);
  assert.match(A('top up gopay berapa kali bulan lalu').text, /2x .*GoPay, total 300rb/);
  assert.match(A('kapan terakhir top up gopay').text, /Kamis, 26 Nov: BSB → GoPay 200rb/);
});

test('the balance check, and what waits for later', () => {
  assert.match(A('kapan terakhir cocokkan saldo').text, /^Terakhir cocokkan saldo: GoPay 1 Des \(pas\), BSB 20 Nov \(selisih −12,5rb\)\. Belum pernah: Tunai, OVO\./);
  // "cukup sampai gajian" is answered since stage 5a (tests/dwit-runway.test.ts)
  assert.equal(Q('uangku cukup nggak sampai gajian').intent, 'runway');
  // spending with a wallet is still the spending answer
  assert.equal(Q('habis berapa pakai gopay bulan lalu').intent, 'sum');
});
