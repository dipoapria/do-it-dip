// Dwit stage 4b: teaching (other words, categories, groups), forgetting, and taught words that clash with the notes.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ask, makeLex } from '../src/ask/index.ts';
import { applyTaught, readForget, readTeach, type Taught } from '../src/ask/teach.ts';
import { TODAY, TXS, WALLETS } from './fixtures/ask-data.ts';

const lex = makeLex(TXS, WALLETS);
const taught: Taught[] = [
  { word: 'kopken', kind: 'alias', to: ['kopi kenangan'], at: 1 },
  { word: 'minimarket', kind: 'group', to: ['indomaret', 'alfamart'], at: 1 },
  { word: 'kopi', kind: 'alias', to: ['kopi janji jiwa'], at: 1 },
  { word: 'ojek', kind: 'cat', to: [], cat: 'transport', sub: 'Ojek online', at: 1 },
];
const env = { today: TODAY, lex, book: 'pribadi', books: ['pribadi'], nick: '', wallet: (id: string) => id, bookName: (id: string) => id, taught };
const A = (q: string, tm?: 'use' | 'own') => ask(q, env, null, { taughtMode: tm });

test('teaching sentences', () => {
  assert.deepEqual(readTeach('kopken artinya kopi kenangan'), { word: 'kopken', kind: 'alias', to: ['kopi kenangan'] });
  assert.deepEqual(readTeach('kalau aku bilang pb maksudnya pak budi'), { word: 'pb', kind: 'alias', to: ['pak budi'] });
  assert.deepEqual(readTeach('warung bu sri itu makan'), { word: 'warung bu sri', kind: 'cat', to: [], cat: 'makan' });
  assert.deepEqual(readTeach('ajari: es teh itu jajan'), { word: 'es teh', kind: 'cat', to: [], cat: 'makan', sub: 'Jajan' });
  assert.deepEqual(readTeach('minimarket = indomaret, alfamart'), { word: 'minimarket', kind: 'group', to: ['indomaret', 'alfamart'] });
  for (const q of ['bakso itu enak', 'berapa harga bakso itu', 'apa artinya kopken', 'maksudnya gimana']) assert.equal(readTeach(q), null, q);
  assert.equal(readForget('lupakan kopken'), 'kopken');
  assert.equal(readForget('hapus ajaran warung bu sri'), 'warung bu sri');
});

test('Dwit repeats what it understood and asks to save', () => {
  const a = A('kopken artinya kopi kenangan').answer;
  assert.match(a.text, /^Oke, “kopken” = “kopi kenangan” \(ada di 2 catatan\)\. Waktu mencatat “kopken”, kategorinya ikut ditebak Makan & Minum · Kopi & minuman\. Ini sudah kuingat sebelumnya\. Simpan\?$/);
  assert.deepEqual([a.teach?.kind, a.teachAsk], ['alias', 'save']);
  const s = A('susu ultra artinya susu ultra milk').answer;
  assert.match(s.text, /“susu ultra milk” belum ada di catatanmu, tapi tetap bisa disimpan/);
});

test('taught words are used in questions', () => {
  assert.match(A('kapan terakhir beli kopken').answer.text, /kopi kenangan Kamis, 19 Nov/);
  assert.match(A('habis berapa di minimarket bulan lalu').answer.text, /60rb buat minimarket/);
  assert.equal(A('ojek bulan lalu berapa').read.q.units[0].k, 'sub');
  assert.deepEqual(applyTaught(['kopken', 'gopay'], taught, lex).rest, ['gopay']);
});

test('a taught word that also means something in the notes is asked about every time', () => {
  const a = A('kapan terakhir beli kopi').answer;
  assert.match(a.text, /“kopi” ada di catatanmu, tapi kamu juga mengajariku “kopi” = “kopi janji jiwa”\. Maksudmu yang mana\?/);
  assert.deepEqual(a.choose?.map((c) => c.tm), ['use', 'own']);
  assert.match(A('kapan terakhir beli kopi', 'use').answer.text, /kopi janji jiwa hari ini/);
  assert.match(A('kapan terakhir beli kopi', 'own').answer.text, /“es kopi susu” 27 Nov/);
  // inside a longer name the notes use, the taught word is not read (and not asked about)
  assert.equal(applyTaught(['kopi', 'kenangan'], taught, lex).clash, null);
  assert.match(A('kapan terakhir beli kopi kenangan').answer.text, /kopi kenangan Kamis, 19 Nov/);
});

test('forgetting and the list', () => {
  assert.equal(A('lupakan kopken').answer.forget, 'kopken');
  assert.match(A('lupakan bakso').answer.text, /nggak punya ajaran “bakso”/);
  assert.equal(A('apa saja yang sudah kuajarkan').answer.taughtList, true);
});
