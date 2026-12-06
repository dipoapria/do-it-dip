// Dwit stage 6a-1: commands — record (a preview made by the app's parser), ask first for a sentence with an amount,
// ask only for a missing price, and open screens; questions stay questions.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ask, makeLex } from '../src/ask/index.ts';
import { readCommand } from '../src/ask/command.ts';
import * as R from './fixtures/runway-data.ts';

const env = { today: R.TODAY, lex: makeLex(R.TXS, R.WALLETS), book: 'pribadi', books: ['pribadi'], nick: '', wallet: (id: string) => id, bookName: (id: string) => id, walletsFull: R.WALLETS, assets: R.ASSETS, debts: R.DEBTS, goals: R.GOALS, budgets: R.BUDGETS, rules: R.RULES };
const A = (q: string) => ask(q, env).answer;
const Q = (q: string) => ask(q, env).read.q;

test('reading commands', () => {
  assert.deepEqual(readCommand('Catat bakso 15rb pakai bsb', 'catat bakso 15rb pakai bsb'), { kind: 'record', text: 'bakso 15rb pakai bsb' });
  assert.deepEqual(readCommand('tolong catat makan siang 40rb, es teh 5rb ya', 'tolong catat makan siang 40rb es teh 5rb ya'), { kind: 'record', text: 'makan siang 40rb, es teh 5rb' });
  assert.deepEqual(readCommand('bakso 15rb', 'bakso 15rb'), { kind: 'ask', text: 'bakso 15rb' });
  assert.equal(readCommand('catatan bakso', 'catatan bakso'), null);
  assert.equal(readCommand('bakso 15rb?', 'bakso 15rb'), null);
  assert.deepEqual(readCommand('buka anggaran', 'buka anggaran'), { kind: 'open', what: 'anggaran', soft: false });
  assert.equal(readCommand('tambah target liburan 5jt', 'tambah target liburan 5jt')?.kind, 'plan'); // stage 6a-2
  assert.equal(readCommand('tambah target liburan', 'tambah target liburan')?.kind, 'later');
  // questions stay questions
  for (const q of ['lihat transaksi makan siang', 'ke indomaret berapa kali', 'transaksi di atas 500rb', 'habis berapa bulan ini', 'kopi 2x seminggu', 'gajianku tanggal 28', 'kalau beli sepatu 500rb masih aman?']) assert.notEqual(Q(q).intent, 'cmd', q);
});

test('recording: a preview for the app, ask first, ask only for a missing price', () => {
  const a = A('catat bakso 15rb pakai bsb');
  assert.equal(a.text, 'Ini yang akan kucatat — cek dulu ya:');
  assert.deepEqual(a.cmd, { kind: 'record', text: 'bakso 15rb pakai bsb' });
  const b = A('bakso 15rb');
  assert.equal(b.text, 'Mau kucatat “bakso 15rb”?');
  assert.deepEqual(b.next, [{ label: 'Catat', ask: 'catat bakso 15rb' }, { label: 'Bukan, cari di catatan', ask: 'cari bakso' }]);
  assert.equal(A('transfer 200rb bsb ke tunai').text, 'Mau kucatat “transfer 200rb bsb ke tunai”?');
  const c = A('catat makan siang');
  assert.equal(c.text, 'Berapa harganya “makan siang”? Terakhir 20rb. Ketik misalnya “catat makan siang 15rb”.');
  assert.deepEqual(c.next, [{ label: '20rb seperti biasa', ask: 'catat makan siang 20rb' }]);
  assert.match(A('tambah target liburan').text, /^Kurang lengkap nih\./);
});

test('opening screens', () => {
  const open = (q: string) => { const a = A(q); return [a.text, a.cmd?.to, a.cmd?.id, a.cmd?.mk]; };
  assert.deepEqual(open('buka anggaran'), ['Oke, kubuka Anggaran.', 'budget', undefined, undefined]);
  assert.deepEqual(open('buka dompet bsb'), ['Oke, kubuka dompet BSB.', 'wallet', 'bsb', undefined]);
  assert.deepEqual(open('lihat target dana darurat'), ['Oke, kubuka target Dana darurat.', 'goal', 'g1', undefined]);
  assert.deepEqual(open('buka utang kredit motor'), ['Oke, kubuka utang Kredit motor.', 'debt', 'd1', undefined]);
  assert.deepEqual(open('buka rekap bulan lalu'), ['Oke, kubuka Rekap bulan lalu.', 'rekap', '1', '2026-11']);
  assert.deepEqual(open('ke beranda'), ['Oke, kubuka Beranda.', 'tab', '0', undefined]);
  assert.deepEqual(open('buka ORI026'), ['Oke, kubuka ORI026.', 'asset', 'ori', undefined]);
  assert.deepEqual(open('buka pengaturan'), ['Oke, kubuka Lainnya (pengaturan).', 'tab', '3', undefined]);
  assert.deepEqual(open('buka scan struk'), ['Oke, kubuka foto struk.', 'scan', undefined, undefined]);
  assert.deepEqual(open('buka cocokkan saldo bsb'), ['Oke, kubuka cocokkan saldo BSB.', 'recon', 'bsb', undefined]);
  assert.match(A('buka kalender').text, /^Aku belum tahu layar “kalender”\. Yang bisa kubuka:/);
});
