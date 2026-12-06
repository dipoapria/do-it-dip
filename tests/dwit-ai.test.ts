// Dwit stage 8: AI help — the guide the AI rewrites into (every example must be understood by Dwit), exactly what is
// sent (sentence, the question before, names of categories and wallets), which rewrite Dwit answers, and sentences
// remembered from an earlier translation.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { aiGuide, aiPayload, aiPick, ask, makeLex, rememberedQ } from '../src/ask/index.ts';
import { AI_EXAMPLES } from '../src/ask/aihelp.ts';
import type { Taught } from '../src/ask/teach.ts';
import * as R from './fixtures/runway-data.ts';

const env = { today: R.TODAY, lex: makeLex(R.TXS, R.WALLETS), book: 'pribadi', books: ['pribadi'], nick: '', wallet: (id: string) => id, bookName: (id: string) => id, walletsFull: R.WALLETS, assets: R.ASSETS, debts: R.DEBTS, goals: R.GOALS, budgets: R.BUDGETS, rules: R.RULES };

test('every example in the AI guide is understood by Dwit', () => {
  for (const [, xs] of AI_EXAMPLES) for (const q of xs) {
    const r = ask(q, env);
    assert.ok(!['unknown', 'soon'].includes(r.read.q.intent) && r.answer.kind !== 'unknown', `${q} → ${r.read.q.intent} / ${r.answer.kind}: ${r.answer.text}`);
  }
  assert.match(aiGuide(), /^Kapan & berapa kali: "kapan terakhir beli bakso", /);
  assert.ok(aiGuide().length < 5000);
});

test('what is sent: the sentence, the question before, names only', () => {
  assert.deepEqual(aiPayload('  duit makan  sebulan kemarin abis brp ', 'habis berapa bulan ini', ['Makan & Minum', 'Transportasi', 'Makan & Minum', ''], ['BSB', 'GoPay']),
    { question: 'duit makan sebulan kemarin abis brp', prev: 'habis berapa bulan ini', cats: ['Makan & Minum', 'Transportasi'], wallets: ['BSB', 'GoPay'] });
  // the same question again is not sent twice
  assert.equal(aiPayload('Habis berapa?', 'habis berapa', [], []).prev, '');
  assert.equal(aiPayload('x'.repeat(400), '', [], []).question.length, 300);
});

test('which rewrite Dwit answers', () => {
  const run = (q: string) => ask(q, env).answer;
  assert.deepEqual(aiPick(['blablabla qwerty', 'habis berapa makan bulan lalu', 'pengeluaran makan november', 'habis berapa makan bulan lalu'], run), { best: 'habis berapa makan bulan lalu', others: ['pengeluaran makan november'] });
  assert.deepEqual(aiPick(['zzz qqq', ''], run), { best: null, others: [] });
  // a command rewrite is fine too: it is still a preview to confirm
  assert.equal(aiPick(['catat bakso 15rb pakai bsb'], run).best, 'catat bakso 15rb pakai bsb');
});

test('a sentence remembered from an AI translation is understood without AI', () => {
  const taught: Taught[] = [{ word: 'duit makan sebulan kemarin habis berapa', kind: 'q', to: ['habis berapa makan bulan lalu'], src: 'ai', at: 1 }];
  assert.equal(rememberedQ('Duit makan sebulan kemarin abis brp?', taught), 'habis berapa makan bulan lalu');
  assert.equal(rememberedQ('duit makan', taught), null);
  const a = ask('Duit makan sebulan kemarin abis brp?', { ...env, taught }).answer, b = ask('habis berapa makan bulan lalu', env).answer;
  assert.equal(a.text, b.text);
  assert.equal(a.follow, 'habis berapa makan bulan lalu');
  // and it never gets in the way of other questions (it is not a word inside them)
  assert.equal(ask('habis berapa makan bulan ini', { ...env, taught }).answer.text, ask('habis berapa makan bulan ini', env).answer.text);
});
