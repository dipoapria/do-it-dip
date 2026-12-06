// Dwit, the assistant: one entry point. A question → the reading and the answer, computed from the records on
// this device. Pure: the caller passes the records in.
import type { Tx, Wallet } from '../model.ts';
import type { Asset } from '../invest.ts';
import type { Debt, Goal } from '../plan.ts';
import type { Rule } from '../recurring.ts';
import type { WorthSnap } from './money.ts';
import { buildLex, type Lex } from './lexicon.ts';
import { rememberedQ } from './aihelp.ts';
import { readQuestion, type Read } from './parse.ts';
import { say, starters, type Answer, type SayEnv } from './say.ts';
import { followUp } from './follow.ts';
import type { Taught } from './teach.ts';

export type { Answer, Row } from './say.ts';
export type { Lex } from './lexicon.ts';
export { rs } from './text.ts';
export { catOfPhrase, describe } from './teach.ts';
export type { Taught } from './teach.ts';
export { swapSubject } from './follow.ts';
export { norm } from './text.ts';
export { worthAt } from './money.ts';
export { periodStarters, rekapTarget } from './deskq.ts';
export { insights } from './insight.ts';
export { aiGuide, aiPayload, aiPick, aiTry, rememberedQ } from './aihelp.ts';
export type { AiPayload } from './aihelp.ts';
export type { Insight } from './insight.ts';
export type { RekapGo, RekapPeriod } from './deskq.ts';

export interface AskEnv {
  today: string; lex: Lex; book: string; books: string[]; nick: string;
  wallet: (id: string) => string; bookName: (id: string) => string;
  walletsFull?: Wallet[];
  recon?: Record<string, { at: number; real: number; gap: number }>;
  reconLog?: { at: number; wallet: string; app: number; real: number; gap: number; kind: string }[];
  assets?: Asset[]; debts?: Debt[]; goals?: Goal[]; budgets?: Record<string, number>;
  taught?: Taught[];
  rules?: Rule[]; payDay?: number; snaps?: Record<string, WorthSnap>;
}

/** The index of the records (rebuild when the records change). */
export const makeLex = (txs: Tx[], wallets: Wallet[]): Lex => buildLex(txs, wallets);

/** Paydays: days with salary income (for "sejak gajian"). */
export function paydays(lex: Lex): string[] {
  const out = new Set<string>();
  for (const d of lex.docs) if (d.t.type === 'in' && (d.t.cat === 'gaji' || /\bgaji/.test(d.text))) out.add(d.t.date);
  return [...out].sort();
}

/** A question → its reading and answer. `prev` is the reading of the question before (for follow-ups like
 *  "kalau bulan lalu?"): an incomplete question is completed from it, and the answer says how (`follow`). */
export function ask(text: string, env: AskEnv, prev?: Read | null, opts: { taughtMode?: 'use' | 'own' } = {}): { read: Read; answer: Answer; follow?: string } {
  // a sentence remembered from an AI translation stands for its question ("Aku anggap: …")
  const mem = rememberedQ(text, env.taught || []);
  if (mem) { const r = ask(mem, { ...env, taught: (env.taught || []).filter((t) => t.kind !== 'q') }, prev, opts); r.answer.follow = mem; return { ...r, follow: mem }; }
  const penv = { today: env.today, paydays: paydays(env.lex), lex: env.lex, book: env.book, books: env.books, assetCodes: (env.assets || []).map((a) => a.code).filter(Boolean), goalNames: (env.goals || []).map((g) => g.name), debtNames: (env.debts || []).map((d) => ({ name: d.name, kind: d.kind })), taught: env.taught || [], taughtMode: opts.taughtMode };
  let read = readQuestion(text, penv);
  const full = followUp(text, read, prev || null, env.lex);
  if (full) read = readQuestion(full, penv);
  const answer = say(read, env as SayEnv);
  if (full) answer.follow = full;
  return { read, answer, follow: full || undefined };
}
export const firstQuestions = (env: AskEnv, n = 4) => starters(env as SayEnv, n);
