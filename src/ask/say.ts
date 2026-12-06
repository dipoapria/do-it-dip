// Dwit's answers: a Query + the counted transactions → a short, casual Indonesian answer with the number, the
// transactions behind it, how it was counted, other readings, and follow-up questions. Pure: no storage or UI.
import type { Tx } from '../model.ts';
import { CATS } from '../model.ts';
import { norm, pick, rs, rx, titleish } from './text.ts';
import { addD, addM, ago, daysFrom, fmtDay, fmtRange, sayDay, type Span } from './when.ts';
import { variants, type Lex, type Unit } from './lexicon.ts';
import type { Query, Read } from './parse.ts';
import { byCat, periodOf, select, total, within, type Hit, type Period } from './run.ts';
import { priceAnswer } from './price.ts';
import { compareAnswer } from './period.ts';
import { shopsAnswer, shopsRank } from './shops.ts';
import { rankAnswer } from './rank.ts';
import { patternAnswer } from './pattern.ts';
import { walletAnswer } from './wallets.ts';
import { investAnswer } from './assets.ts';
import { planAnswer } from './plans.ts';
import { runwayAnswer } from './runway.ts';
import { whyAnswer } from './why.ts';
import { moneyAnswer, type WorthSnap } from './money.ts';
import { whatAnswer } from './whatif.ts';
import { tipsAnswer } from './tips.ts';
import { budgetSugAnswer, stretchAnswer } from './stretch.ts';
import { cmdAnswer } from './command.ts';
import { perTx } from './rank.ts';
import { catOfPhrase, describe, inNotes, type Taught } from './teach.ts';
import type { Asset } from '../invest.ts';
import type { Debt, Goal } from '../plan.ts';
import type { Wallet } from '../model.ts';
import type { Rule } from '../recurring.ts';

export interface Row { id: string; rcpt?: string; date: string; title: string; sub: string; amt: number; type: Tx['type']; book: string; cat?: string }
export interface Answer {
  kind: 'ok' | 'empty' | 'none' | 'chat' | 'unknown' | 'soon';
  /** The answer in one or two casual sentences. **x** marks a number to stress. */
  text: string;
  big?: string; bigSub?: string; tone?: 'out' | 'in' | 'flat' | 'up' | 'down' | 'good' | 'bad';
  /** Two running totals (this period and the one compared), per day or per month; `at` = the same day in both. */
  /** Side by side: one bar per shop / seller (the cheaper one marked). */
  /** Wallets with their balance (coloured rows that open the wallet). */
  wallets?: { id: string; name: string; color: string; group: string; v: number; sub?: string }[];
  /** Investments held: value and gain (rows that open the asset). */
  holdings?: { id: string; name: string; kind: string; color: string; v: number; gain: number; gainPct: number | null; sub?: string }[];
  /** Budgets, goals and debts as progress bars (rows that open them in the app). */
  progress?: { id: string; kind: 'budget' | 'goal' | 'debt'; label: string; sub: string; v: number; max: number; tone: 'ok' | 'warn' | 'over' | 'done'; color?: string }[];
  bars?: { unit: string; title?: string; items: { label: string; v: number; sub?: string; best?: boolean; hot?: boolean }[] };
  chart2?: { a: { label: string; v: number[] }; b: { label: string; v: number[] }; at: number; unit: 'hari' | 'bulan'; from: [string, string] };
  /** Price per unit over time (a line with dots); k marks the two purchases compared. */
  chart?: { unit: string; pts: { d: string; v: number; id: string; k?: 'base' | 'cur' }[] };
  /** The balance day by day from now (pts[0]) to the end of the window, with the bills and income marked. */
  proj?: { pts: number[]; from: string; end: string; endLabel: string; marks: { i: number; label: string; kind: 'in' | 'out' }[] };
  /** Money now, what goes out and comes in, and what is left (a small statement). */
  ledger?: { label: string; sub?: string; v: number; kind: 'start' | 'out' | 'in' | 'end' }[];
  /** Saving tips: one card each, with the saving per month and a what-if to try. */
  tips?: { key: string; cat: string; title: string; text: string; save: number; ask?: string; askLabel?: string; over?: boolean }[];
  /** AI help (stage 8): the question was rewritten by AI; a permission card with exactly what would be sent. */
  ai?: boolean; aiPerm?: { question: string; prev: string; cats: string[]; wallets: string[]; done?: 'sent' | 'no' };
  /** Insights shown when Dwit opens (stage 7). */
  ins?: import('./insight.ts').Insight[];
  /** Suggested budgets per category (with the current one and the 3-month average), to set with one tap. */
  budgetSug?: { book: string; items: { cat: string; now: number; avg: number; sug: number; flag?: 'tight' | 'loose' }[] };
  /** A command for the app: record (the text, parsed and previewed by the app) or open a screen. */
  cmd?: { kind: 'record' | 'open'; text?: string; what?: string; to?: string; id?: string; mk?: string; label?: string };
  /** The preview of what will be recorded (filled in by the app's parser), and whether it was saved. */
  rec?: { k: string; items: { type: string; cat: string | null; sub: string | null; amount: number; wallet: string; to: string | null; note: string; date: string; fee?: number; feeMem?: number | null; split?: unknown }[]; done?: boolean; ids?: string[] };
  /** A plan change to confirm (what will change, as rows), saved by the app after [Simpan]. */
  plan?: { title: string; rows: [string, string][]; warn?: string; payload: { op: string; [k: string]: unknown }; danger?: boolean; open?: { to: string; id: string } };
  /** A category to stop (on: false) or start (on: true) suggesting. */
  noTip?: { cat: string; on: boolean };
  /** A waterfall: the total before → what changed (+ up, − down) → the total now. */
  fall?: { from: { label: string; v: number }; steps: { label: string; v: number }[]; to: { label: string; v: number }; good?: 'up' | 'down' };
  rows?: Row[]; more?: number;
  /** How it was counted. */
  how?: string[];
  /** What Dwit assumed, and other readings (each a question to ask instead). */
  assume?: string;
  alts?: { label: string; ask: string }[];
  next?: { label: string; ask: string }[];
  nick?: string;
  /** A follow-up question, as Dwit completed it ("habis berapa buat bakso bulan lalu"). */
  follow?: string;
  /** Something to save when the person agrees (taught in chat, or a correction to remember), how to ask, and the
   *  word to forget / the list of taught words to show. */
  teach?: Omit<Taught, 'at'>; teachAsk?: 'save' | 'remember'; forget?: string; taughtList?: boolean;
  /** Questions to choose between, each with which meaning of a taught word to use. */
  choose?: { label: string; ask: string; tm: 'use' | 'own' }[];
  /** The question as asked and its subject words (for "Bukan ini maksudku"). */
  asked?: string; said?: string;
  /** A payday the person said (to remember), and the question to ask again once it is known. */
  payDay?: number; payAsk?: string;
}
export interface SayEnv {
  today: string; lex: Lex; nick: string;
  wallet: (id: string) => string;
  book: string; bookName: (id: string) => string;
  /** For wallet questions: the wallets in full, and the balance checks (last per wallet, and the log). */
  walletsFull?: Wallet[];
  recon?: Record<string, { at: number; real: number; gap: number }>;
  reconLog?: { at: number; wallet: string; app: number; real: number; gap: number; kind: string }[];
  /** For investment and net worth questions. */
  assets?: Asset[]; debts?: Debt[];
  /** For budget and goal questions: the book's monthly limits per category, and the savings goals. */
  budgets?: Record<string, number>; goals?: Goal[];
  /** Words taught to Dwit. */
  taught?: Taught[];
  /** For runway questions: the recurring schedules, and the payday the person said (0 = none). */
  rules?: Rule[]; payDay?: number;
  /** Saved monthly net worth records, by month. */
  snaps?: Record<string, WorthSnap>;
  /** Saving tips: categories not to suggest, and tips marked "Sudah tahu" (key → day). */
  noTip?: string[]; tipSeen?: Record<string, string>;
}

const EMO: [RegExp, string][] = [
  [/\b(bakso|mie|mi ayam|mie ayam|soto|ramen|seblak)\b/, '🍜'], [/\b(kopi|ngopi|coffee|latte|cappuccino|americano|espresso)\b/, '☕'], [/\b(teh|boba|es teh|jus)\b/, '🧋'],
  [/\b(nasi|ayam|sate|warteg|padang|geprek|makan)\b/, '🍛'], [/\b(bensin|pertalite|pertamax|bbm)\b/, '⛽'], [/\b(gojek|grab|ojol|ojek|maxim)\b/, '🛵'],
  [/\b(parkir)\b/, '🅿️'], [/\b(indomaret|alfamart|belanja|supermarket)\b/, '🛒'], [/\b(listrik|pln|token)\b/, '⚡'], [/\b(pulsa|kuota|internet|wifi)\b/, '📶'],
  [/\b(obat|apotek|dokter)\b/, '💊'], [/\b(nonton|bioskop|netflix|spotify)\b/, '🎬'], [/\b(gaji|gajian|bonus|thr)\b/, '💰'], [/\b(martabak|roti|kue|donat)\b/, '🍰'],
];
const CAT_EMO: Record<string, string> = { makan: '🍽️', transport: '🛵', belanja: '🛒', tagihan: '🧾', hiburan: '🎬', kesehatan: '💊', pendidikan: '📚', sosial: '🤲', gaji: '💰', bonus: '🎁' };
function emoji(q: Query): string {
  const text = q.units.map((u) => (u.k === 'cat' ? '' : u.label + ' ' + ('any' in u ? u.any.join(' ') : ''))).join(' ').toLowerCase();
  for (const [re, e] of EMO) if (re.test(text)) return ' ' + e;
  const c = q.units.find((u) => u.k !== 'w') as Exclude<Unit, { k: 'w' }> | undefined;
  return c && CAT_EMO[c.cat] ? ' ' + CAT_EMO[c.cat] : '';
}
/** "bakso pak budi" → "bakso Pak Budi"; categories keep their own name. */
const unitLabel = (u: Unit) => (u.k === 'w' ? titleish(u.label).replace(/^./, (c) => c.toLowerCase()) : u.label);
export const subjOf = (q: Query) => q.units.map(unitLabel).join(' + ');
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const HARI_W = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const plural = (n: number) => `${n}x`;

function row(h: Hit, env: SayEnv): Row {
  const t = h.t;
  const title = h.items.length ? h.items.map((it) => it.name + (it.qty && it.qty > 1 ? ` ×${it.qty}` : '')).join(', ') : h.rcpt && t.rcptName ? t.rcptName : t.note || (CATS[t.cat || '']?.n ?? 'Transaksi');
  const bits = [sayDayShort(t.date, env.today), CATS[t.cat || '']?.n || (t.type === 'tf' ? 'Transfer' : ''), env.wallet(t.wallet)];
  if (t.split) bits.push(`bagianmu dari ${rs(t.split.total)}`);
  if (h.items.length && t.rcptName) bits.push(`dari struk ${t.rcptName}`);
  return { id: t.id, rcpt: h.rcpt, date: t.date, title, sub: bits.filter(Boolean).join(' · '), amt: h.amt, type: t.type, book: t.book || 'pribadi', cat: t.cat || undefined };
}
const sayDayShort = (d: string, today: string) => (d === today ? 'Hari ini' : d === addD(today, -1) ? 'Kemarin' : fmtDay(d, today));
const rows = (hs: Hit[], env: SayEnv, n = 5) => ({ rows: hs.slice(0, n).map((h) => row(h, env)), more: Math.max(0, hs.length - n) });
/** How the note of a hit is quoted in a sentence: “Bakso pak Budi”. */
const quote = (h: Hit) => `“${h.items.length ? h.items[0].name : h.rcpt && h.t.rcptName ? h.t.rcptName : h.t.note}”`;

/** Where the subject was looked for, for "cara hitung". */
function lookedIn(q: Query): string {
  if (!q.units.length) return '';
  const parts = q.units.map((u) => (u.k === 'cat' ? `kategori ${u.label}` : u.k === 'sub' ? `subkategori ${u.sub}${u.any.length ? ` atau catatan berisi “${u.any.join('”/“')}”` : ''}` : `catatan, nama struk, atau isi struk berisi “${u.any.join('”/“')}”`));
  return `Yang dicari: ${parts.join(' dan ')}.`;
}
function scope(q: Query, env: SayEnv): string {
  return q.book === 'all' ? 'Semua buku ikut dihitung.' : q.book !== 'pribadi' || env.book !== 'pribadi' ? `Hanya buku ${env.bookName(q.book)}.` : '';
}
function filters(q: Query, env: SayEnv, p: Period, withTod = true): string {
  const f: string[] = [];
  if (q.wallets.length) f.push(`pakai ${q.wallets.map(env.wallet).join(' / ')}`);
  if (q.min !== undefined && q.max !== undefined) f.push(`antara ${rs(q.min)} dan ${rs(q.max)}`);
  else if (q.min !== undefined) f.push(`di atas ${rs(q.min)}`);
  else if (q.max !== undefined) f.push(`di bawah ${rs(q.max)}`);
  if (p.wd !== undefined) f.push(`hari ${['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'][p.wd]}`);
  if (p.tod && withTod) f.push(`${p.tod} hari (dari jam dicatat)`);
  return f.join(', ');
}
const rangeTxt = (s: Span | null, env: SayEnv) => (!s ? 'selama ini' : s.unit === 'all' ? 'selama ini' : `${s.label}${s.unit === 'day' || /\d/.test(s.label) ? '' : ` (${fmtRange(s.from, s.to < env.today ? s.to : env.today, env.today)})`}`);
const thisMonth = (env: SayEnv): Span => ({ from: env.today.slice(0, 8) + '01', to: addD(addM(env.today.slice(0, 8) + '01', 1), -1), label: 'bulan ini', unit: 'month', anchor: env.today });

/** Other readings of a vague word ("bakso" → "Hanya Pak Budi", "Hanya Solo"). */
function narrow(q: Query, r: Read, hs: Hit[], lex: Lex, text: (units: string) => string): Answer['alts'] {
  const out: { label: string; ask: string }[] = [];
  for (const a of r.alts.slice(0, 2)) out.push({ label: a.label, ask: text(a.units.map(unitLabel).join(' ')) });
  const w = q.units.length === 1 && q.units[0].k === 'w' && q.units[0].any.length === 1 && !q.units[0].any[0].includes(' ') ? q.units[0].any[0] : '';
  if (w && hs.length >= 2) {
    const ids = new Set(hs.map((h) => h.t.id));
    const vs = variants(w, lex.docs.filter((d) => ids.has(d.t.id)), lex).filter((v) => v.n < hs.length);
    if (vs.length >= 2) for (const v of vs.slice(0, 3)) out.push({ label: v.name ? `Hanya ${titleish(v.phrase)}` : `Hanya ${w} ${v.phrase}`, ask: text(`${w} ${v.phrase}`) });
  }
  return out.length ? out.slice(0, 4) : undefined;
}

/** Build the answer. `text` rewrites the question for another subject (used by the "maksud lain" chips). */
export function say(r: Read, env: SayEnv): Answer {
  const q = r.q, seed = r.norm, nick = env.nick;
  const hey = nick && pick(seed + 'n', [true, false, false]) ? `${nick}, ` : '';
  const Hey = (s: string) => (hey ? hey + s : cap(s));
  const em = emoji(q);
  const verb = q.verb && q.units.length && !/^(pakai|pake|kirim|transfer|tf|dapat|dapet|terima|nerima)$/.test(q.verb) ? q.verb : '';
  const subj = subjOf(q);
  const vs = verb ? `${verb} ${subj}` : subj;
  const p = periodOf(q);
  const notes = r.notes.length ? r.notes.join(' ') : undefined;

  switch (q.intent) {
    case 'nick': return { kind: 'chat', text: pick(seed, [`Siap, mulai sekarang aku panggil ${q.nick} ya!`, `Oke ${q.nick}, noted! 😄`, `Sip, ${q.nick} it is.`]), nick: q.nick };
    case 'hello': return { kind: 'chat', text: pick(seed + nick, [`Halo${nick ? ' ' + nick : ''}! Mau tanya apa soal catatanmu?`, `Hai${nick ? ' ' + nick : ''} 👋 Ada yang mau dicek?`, `Yo${nick ? ' ' + nick : ''}! Tanya aja, aku cariin.`]), next: starters(env) };
    case 'thanks': return { kind: 'chat', text: pick(seed + nick, [`Sama-sama${nick ? ' ' + nick : ''}!`, `Siap, kapan aja 😄`, `Sip! Kalau ada lagi, tanya aja.`]) };
    case 'who': return { kind: 'chat', text: `Aku Dwit, asisten catatan keuanganmu di Do it Dip. Aku baca catatan di HP ini, terus angkanya aku hitung sendiri — nggak ditebak.`, next: starters(env) };
    case 'help': return { kind: 'chat', text: `Aku bisa jawab soal catatanmu: kapan terakhir beli sesuatu, habis berapa, berapa kali, rata-rata, sampai cari transaksi. Coba salah satu ini:`, next: starters(env, 6) };
    case 'soon': return soon(q, env);
    case 'teach': {
      const t = q.teach!, notes = t.kind === 'alias' ? inNotes(t.to[0], env.lex) : t.kind === 'group' ? t.to.reduce((s, x) => s + inNotes(x, env.lex), 0) : 0;
      const guess = t.kind === 'cat' ? { cat: t.cat!, sub: t.sub } : t.kind === 'alias' && !inNotes(t.word, env.lex) ? catOfPhrase(t.to[0], env.lex) : null;
      const missing = t.kind === 'alias' && !notes ? ` “${t.to[0]}” belum ada di catatanmu, tapi tetap bisa disimpan.` : t.kind === 'group' ? t.to.filter((x) => !inNotes(x, env.lex)).map((x) => ` “${x}” belum ada di catatanmu.`).join('') : '';
      const rec = guess ? ` Waktu mencatat “${t.word}”, kategorinya ikut ditebak ${CATS[guess.cat]?.n || guess.cat}${guess.sub ? ` · ${guess.sub}` : ''}.` : '';
      const old = (env.taught || []).find((x) => x.word === t.word), same = old && describe(old) === describe(t);
      return { kind: 'chat', text: `Oke, ${describe(t)}${notes ? ` (ada di ${notes} catatan)` : ''}.${missing}${rec}${same ? ' Ini sudah kuingat sebelumnya.' : old ? ` Ini menggantikan ajaran lama ${describe(old)}.` : ''} Simpan?`, teach: t, teachAsk: 'save' };
    }
    case 'forget': {
      const old = (env.taught || []).find((x) => x.word === q.forget || x.word === norm(q.forget || ''));
      return old ? { kind: 'chat', text: `Oke, ajaran ${describe(old)} sudah kuhapus.`, forget: old.word } : { kind: 'chat', text: `Aku nggak punya ajaran “${q.forget}”. Ketik “apa saja yang sudah kuajarkan” buat lihat daftarnya.` };
    }
    case 'cmd': return cmdAnswer(r, env.lex, { Hey, today: env.today, assets: env.assets || [], goals: env.goals || [], debts: env.debts || [], wallets: env.walletsFull || [], budgets: env.budgets || {},
      runway: { Hey, today: env.today, howBase: [], wallets: env.walletsFull || [], rules: env.rules || [], debts: env.debts || [], goals: env.goals || [], assets: env.assets || [], budgets: env.budgets || {}, payDay: env.payDay || 0 } });
    case 'tipcfg': {
      const c = q.tipCfg!, name = CATS[c.cat]?.n || c.cat, has = (env.noTip || []).includes(c.cat);
      return c.on
        ? { kind: 'chat', text: has ? `Oke, ${name} boleh kusarankan lagi.` : `${name} memang boleh kusarankan kok.`, noTip: c }
        : { kind: 'chat', text: has ? `${name} memang sudah nggak kusarankan.` : `Oke, ${name} nggak akan kusarankan lagi. Ketik “boleh sarankan ${name.toLowerCase()} lagi” kalau berubah pikiran.`, noTip: c };
    }
    case 'taught': {
      const list = env.taught || [];
      return list.length
        ? { kind: 'chat', text: `Kamu sudah mengajariku ${list.length} kata. Ketuk Hapus untuk melupakan; ajari lagi dengan kata yang sama untuk mengubahnya.`, taughtList: true }
        : { kind: 'chat', text: 'Belum ada yang kamu ajarkan. Coba ketik misalnya “kopken artinya kopi kenangan”, “warung bu sri itu makan”, atau “minimarket = indomaret, alfamart”.' };
    }
  }
  if (q.intent === 'tip') return tipsAnswer(r, env.lex, perTx(q, env.lex, false), { Hey, today: env.today, howBase: [scope(q, env)].filter(Boolean), what: vs || subj, rules: env.rules || [], noTip: env.noTip || [], seen: env.tipSeen || {} });
  if (q.intent === 'whatif') return whatAnswer(r, env.lex, perTx(q, env.lex, false), { Hey, today: env.today, howBase: [scope(q, env)].filter(Boolean), what: [q.verb, ...(r.subj || [])].filter(Boolean).join(' ') || vs || subj, goals: env.goals || [], debts: env.debts || [], rows: (hs, n) => rows(hs, env, n),
    runway: { Hey, today: env.today, howBase: [], wallets: env.walletsFull || [], rules: env.rules || [], debts: env.debts || [], goals: env.goals || [], assets: env.assets || [], budgets: env.budgets || {}, payDay: env.payDay || 0 } });
  if (q.intent === 'why' && q.why && !['spend', 'budget'].includes(q.why)) return moneyAnswer(r, env.lex, { Hey, today: env.today, howBase: [scope(q, env)].filter(Boolean), wallets: env.walletsFull || [], assets: env.assets || [], debts: env.debts || [], goals: env.goals || [], snaps: env.snaps || {}, rows: (hs, n) => rows(hs, env, n) });
  if (q.intent === 'runway' && q.rmode === 'stretch') return stretchAnswer(r, env.lex, { Hey, today: env.today, howBase: [scope(q, env)].filter(Boolean), wallets: env.walletsFull || [], rules: env.rules || [], debts: env.debts || [], goals: env.goals || [], assets: env.assets || [], budgets: env.budgets || {}, payDay: env.payDay || 0, noTip: env.noTip || [] });
  if (q.intent === 'runway') return runwayAnswer(r, env.lex, { Hey, today: env.today, howBase: [scope(q, env)].filter(Boolean), wallets: env.walletsFull || [], rules: env.rules || [], debts: env.debts || [], goals: env.goals || [], assets: env.assets || [], budgets: env.budgets || {}, payDay: env.payDay || 0 });
  if (q.intent === 'budsug') return budgetSugAnswer(r, env.lex, { Hey, today: env.today, howBase: [scope(q, env)].filter(Boolean), budgets: env.budgets || {} });
  if (q.intent === 'plan') return planAnswer(r, env.lex, { Hey, today: env.today, howBase: [scope(q, env)].filter(Boolean), budgets: env.budgets || {}, goals: env.goals || [], debts: env.debts || [] });
  if (q.intent === 'invest') return investAnswer(r, env.lex, { Hey, today: env.today, howBase: [scope(q, env)].filter(Boolean), assets: env.assets || [], debts: env.debts || [], wallets: env.walletsFull || [] });
  if (q.intent === 'wallet') return walletAnswer(r, env.lex, { Hey, today: env.today, howBase: [scope(q, env)].filter(Boolean), wallets: env.walletsFull || [], book: q.book, recon: env.recon || {}, reconLog: env.reconLog || [] });
  if (q.intent === 'shops') return shopsAnswer(r, env.lex, { Hey, em, today: env.today, howBase: [scope(q, env), notes || ''].filter(Boolean) });
  // a taught word that also means something in the notes: ask which, every time
  if (r.clash) {
    const t = r.clash, again = r.raw || r.norm;
    return { kind: 'chat', text: `“${t.word}” ada di catatanmu, tapi kamu juga mengajariku ${describe(t)}. Maksudmu yang mana?`, choose: [{ label: `Pakai ajaranku`, ask: again, tm: 'use' }, { label: `Semua “${t.word}” di catatan`, ask: again, tm: 'own' }] };
  }
  if (q.intent === 'unknown' || (r.conf < 0.3 && !q.units.length)) return unknown(r, env);
  const all = select(q, env.lex);
  if (q.units.length && !all.length) return none(q, r, env);
  if (q.intent === 'why') return whyAnswer(r, env.lex, { Hey, em, today: env.today, howBase: [lookedIn(q), scope(q, env), notes || ''].filter(Boolean), subj, budgets: env.budgets || {}, rows: (hs, n) => rows(hs, env, n) });
  if (q.intent === 'rank') {
    const isIn = q.flow === 'in' || q.units.some((u) => u.k !== 'w' && !!CATS[u.cat]?.inc);
    return rankAnswer(r, env.lex, all, { Hey, em, today: env.today, howBase: [lookedIn(q), scope(q, env), notes || ''].filter(Boolean), subj: subj || (isIn ? 'pemasukan' : 'pengeluaran'), isIn, rows: (hs, n) => rows(hs, env, n) });
  }
  if (q.intent === 'pattern') return patternAnswer(r, env.lex, { Hey, em, today: env.today, howBase: [lookedIn(q), scope(q, env), notes || ''].filter(Boolean), subj: subj || 'pengeluaran' });
  if (q.intent === 'compare') {
    const isIn = q.flow === 'in' || q.units.some((u) => u.k !== 'w' && !!CATS[u.cat]?.inc);
    return compareAnswer(r, all, { Hey, em, subj: subj || (isIn ? 'pemasukan' : 'pengeluaran'), howBase: [lookedIn(q), scope(q, env), notes || ''].filter(Boolean), today: env.today, isIn, rows: (hs, n) => rows(hs, env, n) });
  }
  if (q.intent === 'price') {
    // a price is about one product: "harga sate" with no sate in the notes is not the price of the whole subcategory
    const guess = q.units.some((u) => u.k === 'sub' && u.any.length > 0 && !u.any.some((w) => env.lex.df.get(w) || norm(u.sub) === w));
    if (guess) { const said = q.units.map((u) => (u.k !== 'cat' && u.any.length ? u.any[0] : u.label)).join(' '); return none({ ...q, units: [{ k: 'w', any: [said], label: said }] }, r, env); }
    // "telur paling murah di mana?": shops, when the notes say where
    if ((q.price === 'cheap' || q.price === 'dear') && /\b(di ?mana|toko mana|tempat mana|di toko apa|warung mana)\b/.test(r.norm)) {
      const byShop = shopsRank(r, all, { Hey, em, today: env.today, howBase: [lookedIn(q), scope(q, env)].filter(Boolean) }, q.price === 'cheap');
      if (byShop) return byShop;
    }
    return priceAnswer(r, all, { Hey, em, subj: subj || 'barang', howBase: [lookedIn(q), scope(q, env), notes || ''].filter(Boolean), today: env.today });
  }

  const ask = (units: string) => reask(q, units);
  const alts = narrow(q, r, all, env.lex, ask);
  const assume = q.units.length === 1 && alts?.some((a) => a.label.startsWith('Hanya ') && !a.label.startsWith('Hanya sub')) ? `Aku hitung semua ${subj}.` : undefined;
  const howBase = [lookedIn(q), filters(q, env, p) ? `Saringan: ${filters(q, env, p)}.` : '', scope(q, env), notes || ''].filter(Boolean);

  // ---- when: last / first
  if (q.intent === 'last' || q.intent === 'first') {
    const inP = within(all, p);
    const list = q.intent === 'first' ? inP.slice().reverse() : inP;
    if (!list.length) {
      const h = all[0];
      return { kind: 'empty', text: `${Hey(`${p.span ? p.span.label : ''} belum ada ${vs || 'transaksi'}`.trim())}. Terakhir ada ${sayDay(h.t.date, env.today)} — ${quote(h)} ${rs(h.amt)}.`, ...rows(all, env, 3), how: howBase, alts, next: follow(q, env) };
    }
    const h = list[0], prev = list[1];
    const when = sayDay(h.t.date, env.today), rel = daysFrom(h.t.date, env.today) >= 7 ? ` (${ago(h.t.date, env.today)})` : '';
    const subjL = subjOf(q).toLowerCase().replace(/\s+/g, ' ').trim();
    const echo = (x: Hit) => !!subjL && quote(x).slice(1, -1).toLowerCase().replace(/\s+/g, ' ').trim() === subjL;
    const what = `${echo(h) ? '' : quote(h) + ' '}${rs(h.amt)}${h.t.split ? ` (bagianmu)` : ''}`;
    const first = q.intent === 'first';
    const head = first
      ? pick(seed, [`Pertama kali ${vs || 'ada transaksi'} ${p.span ? `${p.span.label}: ` : ''}${when}${rel}${em}`, `Paling awal ${vs || 'transaksi'} tercatat ${when}${rel}${em}`])
      : verb ? pick(seed, [`Terakhir ${vs} ${when}${rel}${em}`, `Terakhir kamu ${vs} ${when}${rel}${em}`]) : pick(seed, [`Terakhir ${vs || 'transaksi'} ${when}${rel}${em}`, `${cap(vs || 'transaksi')} terakhir: ${when}${rel}${em}`]);
    const tail = prev && !first ? ` Sebelumnya ${echo(prev) ? '' : quote(prev) + ' '}${fmtDay(prev.t.date, env.today)} (${rs(prev.amt)}).` : first && list.length > 1 ? ` Sejak itu ada ${list.length - 1} lagi.` : '';
    return {
      kind: 'ok', text: `${hey ? hey + head.charAt(0).toLowerCase() + head.slice(1) : head}${echo(h) ? ',' : ' —'} ${what}.${tail}`, big: ago(h.t.date, env.today).replace(/^./, (c) => c.toUpperCase()), bigSub: `${fmtDay(h.t.date, env.today)} · ${rs(h.amt)}`, tone: 'flat',
      ...rows(first ? list : inP, env), how: [...howBase, `Ketemu ${list.length} transaksi${p.span ? ` ${rangeTxt(p.span, env)}` : ''}; dipakai yang paling ${first ? 'awal' : 'baru'}.`], assume, alts, next: follow(q, env),
    };
  }

  // ---- list / dates / prices
  if (q.intent === 'list' || q.intent === 'dates') {
    const inP = within(all, p);
    const f = filters(q, env, p, false), span = p.span ? ` ${p.span.label}` : '';
    if (!inP.length) return { kind: 'empty', text: `${Hey(`nggak ada transaksi${q.units.length ? ` ${subj}` : ''}${f ? ` ${f}` : ''}${span}`)}.${all.length && p.span ? ` Terakhir ada ${fmtDay(all[0].t.date, env.today)} (${rs(all[0].amt)}).` : ''}`, how: howBase, alts, next: follow(q, env) };
    const price = /\bharga\b/.test(r.norm);
    if (q.intent === 'dates') {
      const days = [...new Set(inP.map((h) => h.t.date))].sort();
      return { kind: 'ok', text: `${Hey(`${p.span ? p.span.label + ' ' : ''}${vs || 'transaksi'} ada ${plural(inP.length)}`)}${em}: ${days.slice(-10).map((d) => fmtDay(d, env.today)).join(', ')}${days.length > 10 ? ', …' : ''}.`, big: plural(inP.length), bigSub: `total ${rs(total(inP))}`, tone: 'flat', ...rows(inP, env, 8), how: howBase, assume, alts, next: follow(q, env) };
    }
    if (price) {
      const names = new Set(inP.map((h) => quote(h).toLowerCase()));
      const shown = inP.slice(0, 4).map((h) => `${names.size > 1 ? quote(h) + ' ' : ''}${rs(h.amt)}${h.items[0]?.qty && h.items[0].qty > 1 ? ` (${h.items[0].qty} pcs)` : ''} (${fmtDay(h.t.date, env.today)})`);
      return { kind: 'ok', text: `${Hey(`harga ${subj}${span}`)}${em}: ${shown.join(', ')}${inP.length > 4 ? `, dan ${inP.length - 4} lagi` : ''}.`, big: rs(inP[0].amt), bigSub: `yang terakhir, ${fmtDay(inP[0].t.date, env.today)}`, tone: 'flat', ...rows(inP, env, 8), how: [...howBase, 'Ini harga per pembelian. Bandingin per kg / per porsi bakal bisa di update berikutnya.'], assume, alts, next: follow(q, env) };
    }
    const sum = total(inP);
    const named = inP.length <= 3 ? `: ${inP.map((h) => `${quote(h)} ${rs(h.amt)}`).join(', ').replace(/, ([^,]*)$/, ' dan $1')}` : `, totalnya ${rs(sum)}`;
    const lead = inP.length <= 3 && !q.units.length && !f ? `${p.span ? p.span.label : 'Terakhir'} kamu catat ${inP.length} transaksi` : `ada ${inP.length} transaksi${q.units.length ? ` ${subj}` : ''}${f ? ` ${f}` : ''}${span}`;
    return { kind: 'ok', text: `${Hey(lead)}${named}${em}.`, big: String(inP.length), bigSub: `transaksi · ${rs(sum)}`, tone: 'flat', ...rows(inP, env, 8), how: howBase, assume, alts, next: follow(q, env) };
  }

  // ---- sum / count / avg / profile
  const given = !!p.span;
  const main: Period = given ? p : { ...p, span: thisMonth(env) };
  const inP = within(all, main);
  const flowOf = (hs: Hit[]) => ({ out: hs.filter((h) => h.t.type === 'out'), inc: hs.filter((h) => h.t.type === 'in'), tf: hs.filter((h) => h.t.type === 'tf') });
  const fl = flowOf(inP);
  const isIn = q.flow === 'in' || (!q.flow && fl.inc.length > 0 && !fl.out.length) || (!inP.length && (q.units.some((u) => u.k !== 'w' && CATS[u.cat]?.inc) || (all.length > 0 && all.every((h) => h.t.type === 'in'))));
  const use = q.flow === 'in' ? fl.inc : q.flow === 'out' ? fl.out : isIn ? fl.inc : fl.out.length ? fl.out : inP;
  const sum = total(use), n = use.length;
  const spanLbl = (main.wd !== undefined ? `tiap ${HARI_W[main.wd]} ` : '') + main.span!.label;
  const allTime = !given && q.units.length ? within(all, { span: null }) : null;
  const allUse = allTime ? (isIn ? allTime.filter((h) => h.t.type === 'in') : allTime.filter((h) => h.t.type !== 'in')) : null;
  const tail = allUse && allUse.length > n ? ` Selama ini ${rs(total(allUse))} (${plural(allUse.length)}).` : '';
  const how = [...howBase, `${n} transaksi ${rangeTxt(main.span, env)}, total persis ${rx(sum)}.`];
  if (!q.units.length && !isIn) how.push('Sama dengan angka pengeluaran di Rekap: transfer antardompet, investasi, dan pinjaman nggak dihitung sebagai pengeluaran.');
  if (use.some((h) => h.items.length)) how.push('Dari struk, yang dihitung harga produknya saja, bukan total struknya.');
  if (use.some((h) => h.t.split)) how.push('Bayar bersama dihitung bagianmu saja.');

  if (q.intent === 'avg') return avg(q, r, env, all, p, howBase, alts, assume);

  if (!n && allUse && allUse.length) {
    const last = allUse[0], N = allUse.length, S = total(allUse);
    const lead = q.intent === 'count' ? `${vs} ${plural(N)} selama ini` : `${subj} selama ini ${rs(S)} (${plural(N)})`;
    return {
      kind: 'ok', text: `${Hey(lead)}${em}, terakhir ${sayDay(last.t.date, env.today)} — ${quote(last)} ${rs(last.amt)}. Bulan ini belum ada.`,
      big: q.intent === 'count' ? plural(N) : rs(S), bigSub: `selama ini · terakhir ${fmtDay(last.t.date, env.today)}`, tone: q.intent === 'count' ? 'flat' : isIn ? 'in' : 'out',
      ...rows(allUse, env), how: [...howBase, `${N} transaksi selama ini, total persis ${rx(S)}.`], assume, alts, next: follow(q, env),
    };
  }
  if (!n) {
    const last = all.find((h) => (isIn ? h.t.type === 'in' : h.t.type !== 'in'));
    const what = q.units.length ? vs : isIn ? 'pemasukan' : 'pengeluaran';
    return { kind: 'empty', text: `${Hey(`${spanLbl} belum ada ${what}`)}.${last ? ` Terakhir ${fmtDay(last.t.date, env.today)} (${rs(last.amt)}).` : ''}${tail}`, how: howBase, alts, next: follow(q, env) };
  }

  if (q.intent === 'count') {
    // with quantities ("es teh 3x5rb"): how many times AND how many pieces ("5x (12 gelas)")
    const pcs = (h: Hit) => (h.items.length ? h.items.reduce((s, it) => s + (it.qty || 1), 0) : h.t.items?.length === 1 ? h.t.items[0].qty || 1 : 1);
    const P = use.reduce((s, h) => s + pcs(h), 0), units = [...new Set(use.flatMap((h) => (h.items.length ? h.items : h.t.items?.length === 1 ? h.t.items : [])).map((it) => (it as { unit?: string }).unit || '').filter(Boolean))];
    const pcsTxt = q.units.length && P > n ? ` (${String(Math.round(P * 10) / 10).replace('.', ',')} ${units.length === 1 ? units[0] : 'buah'})` : '';
    return {
      kind: 'ok', text: q.units.length ? `${Hey(`${spanLbl} ${vs} ${plural(n)}${pcsTxt}`)}${em}, totalnya ${rs(sum)}.${tail}` : `${Hey(`${spanLbl} ada ${n} transaksi ${isIn ? 'pemasukan' : 'pengeluaran'}`)}, totalnya ${rs(sum)}.`, big: plural(n), bigSub: `${spanLbl} · total ${rs(sum)}`, tone: 'flat',
      ...rows(use, env), how, assume, alts, next: follow(q, env),
    };
  }
  if (q.intent === 'profile' && q.units.length) {
    const last = all[0];
    const avgOne = allUse && allUse.length ? total(allUse) / allUse.length : sum / n;
    return {
      kind: 'ok', text: `${cap(subj)}${em}: terakhir ${sayDay(last.t.date, env.today)}, ${rs(last.amt)}. ${cap(spanLbl)} ${plural(n)} = ${rs(sum)}.${allUse && allUse.length > n ? ` Selama ini ${plural(allUse.length)} = ${rs(total(allUse))}, rata-rata ${rs(avgOne)} sekali.` : ''}`,
      big: rs(sum), bigSub: `${spanLbl} · ${plural(n)}`, tone: isIn ? 'in' : 'out', ...rows(all, env), how, assume, alts, next: follow(q, env),
    };
  }
  // sum
  let text: string;
  if (q.units.length) text = isIn ? `${Hey(`${subj} ${spanLbl}`)}${em}: ${rs(sum)} (${plural(n)}).${tail}` : pick(seed, [`${Hey(`${spanLbl} habis ${rs(sum)} buat ${subj}`)} (${plural(n)})${em}.${tail}`, `${Hey(`${subj} ${spanLbl}`)}: ${rs(sum)} dari ${plural(n)}${em}.${tail}`]);
  else if (isIn) text = `${Hey(`pemasukan ${spanLbl}`)}: ${rs(sum)} dari ${n} transaksi.`;
  else {
    const top = byCat(use).slice(0, 3).map((c) => `${CATS[c.cat]?.n || c.cat} ${rs(c.amt)}`);
    text = `${Hey(`pengeluaran ${spanLbl}`)}: ${rs(sum)} dari ${n} transaksi.${top.length > 1 ? ` Paling banyak: ${top.join(', ')}.` : ''}`;
  }
  return { kind: 'ok', text, big: rs(sum), bigSub: `${spanLbl} · ${n} transaksi${n > 1 ? ` · rata-rata ${rs(sum / n)}` : ''}`, tone: isIn ? 'in' : 'out', ...rows(use, env), how, assume, alts, next: follow(q, env) };
}

function avg(q: Query, r: Read, env: SayEnv, all: Hit[], p: Period, howBase: string[], alts: Answer['alts'], assume?: string): Answer {
  const per = q.per || (q.units.length ? 'tx' : 'day');
  let span = p.span;
  if (!span) {
    if (per === 'month') { const end = addD(env.today.slice(0, 8) + '01', -1), from = addM(env.today.slice(0, 8) + '01', -6); span = { from, to: end, label: '6 bulan terakhir', unit: 'range', anchor: end }; }
    else span = { from: addD(addM(env.today, -3), 1), to: env.today, label: '3 bulan terakhir', unit: 'range', anchor: env.today };
  }
  const inP = within(all, { ...p, span });
  const use = q.flow === 'in' ? inP.filter((h) => h.t.type === 'in') : inP.filter((h) => h.t.type !== 'in');
  const subj = subjOf(q) || (q.flow === 'in' ? 'pemasukan' : 'pengeluaran');
  if (!use.length) return { kind: 'empty', text: `Belum ada ${subj} ${span.label}, jadi rata-ratanya belum bisa dihitung.`, how: howBase, alts, next: follow(q, env) };
  const sum = total(use);
  // count days only from the first record on (a new user should not get a tiny average)
  const firstRec = env.lex.docs.reduce((m, d) => (d.t.date < m ? d.t.date : m), env.today);
  const from = span.from && span.from > firstRec ? span.from : firstRec, to = span.to < env.today ? span.to : env.today;
  const days = Math.max(1, daysFrom(from, to) + 1);
  let v: number, unit: string;
  if (per === 'tx') { v = sum / use.length; unit = 'sekali'; }
  else if (per === 'day') { v = sum / days; unit = 'sehari'; }
  else if (per === 'week') { v = sum / Math.max(1, days / 7); unit = 'seminggu'; }
  else { const months = new Set(use.map((h) => h.t.date.slice(0, 7))); const mm = Math.max(1, Math.round(days / 30.44)); v = sum / Math.max(mm, 1); unit = 'sebulan'; void months; }
  const how = [...howBase, `${use.length} transaksi ${fmtRange(from, to, env.today)} = ${rx(sum)}${per === 'tx' ? `, dibagi ${use.length} transaksi` : per === 'day' ? `, dibagi ${days} hari` : per === 'week' ? `, dibagi ${(days / 7).toFixed(1).replace('.', ',')} minggu` : `, dibagi ${Math.max(1, Math.round(days / 30.44))} bulan`}.`];
  return { kind: 'ok', text: `Rata-rata ${subj} ${rs(v)} ${unit} (${span.label}).`, big: rs(v), bigSub: `${unit} · ${span.label}`, tone: q.flow === 'in' ? 'in' : 'out', ...rows(use, env), how, assume, alts, next: follow(q, env) };
}

function none(q: Query, r: Read, env: SayEnv): Answer {
  const subj = subjOf(q);
  const near = q.units.flatMap((u) => (u.k === 'w' ? u.any : [])).map((w) => env.lex.uni.find((x) => x !== w && (x.startsWith(w.slice(0, 3)) || w.startsWith(x.slice(0, 3))))).filter(Boolean) as string[];
  return {
    kind: 'none', text: `Aku belum nemu catatan soal “${subj}”${q.book === 'all' ? '' : ` di buku ${env.bookName(q.book)}`}. Mungkin ditulis dengan kata lain?`,
    how: [lookedIn(q), 'Aku cuma tahu yang tercatat di Do it Dip.', ...(r.notes || [])].filter(Boolean),
    alts: near.length ? [...new Set(near)].slice(0, 3).map((w) => ({ label: titleish(w), ask: reask(q, w) })) : undefined,
    next: q.book !== 'all' ? [{ label: 'Cari di semua buku', ask: `${r.norm} di semua buku` }] : undefined,
  };
}
function unknown(r: Read, env: SayEnv): Answer {
  const words = r.unknown.length ? r.unknown : [];
  return {
    kind: 'unknown',
    text: words.length ? `Hmm, aku belum nemu “${words.join(' ')}” di catatanmu 🤔 Coba pakai kata yang biasa kamu tulis di catatan, atau salah satu contoh ini:` : `Hmm, aku belum nangkep maksudnya 🤔 Coba tanya kayak gini:`,
    next: starters(env, 4),
  };
}
const SOON: Record<string, string> = {
  compare: 'membandingkan pengeluaran antarperiode (misal bulan ini vs bulan lalu)', compare2: 'membandingkan harga antartoko atau antarpenjual', why: 'kasih tips dan saran hemat', rank: 'bikin peringkat (paling besar, paling sering)',
  money: 'anggaran, target tabungan, dan utang', runway: 'menghitung cukup nggak uangmu sampai gajian', whatif: 'hitung andai-andai', pattern: 'baca pola dan tren (hari apa, jam berapa)',
};
function soon(q: Query, env: SayEnv): Answer {
  // a bare "kenapa?" with nothing before it to explain
  if (q.soon === 'whybare') return { kind: 'chat', text: 'Kenapa yang mana nih? Coba tanya lebih lengkap, misalnya:', next: [{ label: 'Kenapa bulan ini boros?', ask: 'kenapa bulan ini boros' }, { label: 'Kenapa anggaranku jebol?', ask: 'kenapa anggaranku jebol' }, { label: 'Kenapa jajan banyak?', ask: 'kenapa jajan bulan ini banyak' }] };
  return { kind: 'soon', text: `Aku lagi belajar ${SOON[q.soon || ''] || 'jenis pertanyaan ini'} — bakal bisa di update berikutnya. Sementara ini aku udah bisa yang begini:`, next: starters(env, 4) };
}

/** The question again, about another subject: "kapan terakhir makan bakso" → "kapan terakhir makan bakso pak budi". */
function reask(q: Query, units: string): string {
  const per = q.spans.filter((s) => s.unit !== 'wd' && s.unit !== 'now')[0];
  const when = per && per.unit !== 'all' ? ' ' + per.label.replace(/ \(.*\)$/, '') : '';
  const v = q.verb ? q.verb + ' ' : '';
  switch (q.intent) {
    case 'last': return `kapan terakhir ${v}${units}${when}`;
    case 'first': return `kapan pertama kali ${v}${units}`;
    case 'count': return `berapa kali ${v}${units}${when || ' bulan ini'}`;
    case 'avg': return `rata-rata ${units}${when}`;
    case 'list': return `cari ${units}${when}`;
    case 'dates': return `kapan saja ${v}${units}${when}`;
    default: return `berapa habis buat ${units}${when || ' bulan ini'}`;
  }
}
/** Follow-up questions that fit the answer just given. */
function follow(q: Query, env: SayEnv): { label: string; ask: string }[] {
  const s = subjOf(q), v = q.verb ? q.verb + ' ' : '';
  // the follow-ups stay in the period asked about ("bulan lalu" → "Berapa kali bulan lalu?", then "Bulan ini")
  const sp = q.spans.filter((x) => x.unit !== 'wd' && x.unit !== 'now')[0];
  const per = sp && sp.unit !== 'all' && q.intent !== 'last' && q.intent !== 'first' ? sp.label.replace(/ \(.*\)$/, '') : 'bulan ini';
  const other = per === 'bulan lalu' ? 'bulan ini' : 'bulan lalu';
  const out: { label: string; ask: string }[] = [];
  if (s) {
    if (q.intent !== 'count') out.push({ label: `Berapa kali ${per}?`, ask: `berapa kali ${v}${s} ${per}` });
    if (q.intent !== 'sum' && q.intent !== 'profile') out.push({ label: `Total ${per}`, ask: `berapa habis buat ${s} ${per}` });
    if (q.intent !== 'last') out.push({ label: `Kapan terakhir?`, ask: `kapan terakhir ${v}${s}` });
    out.push({ label: cap(other), ask: `berapa habis buat ${s} ${other}` });
    if (q.intent !== 'avg') out.push({ label: 'Rata-rata sekali beli', ask: `rata-rata ${s}` });
  } else {
    out.push({ label: cap(other), ask: q.flow === 'in' ? `pemasukan ${other}` : `pengeluaran ${other}` });
    out.push({ label: 'Minggu ini', ask: q.flow === 'in' ? 'pemasukan minggu ini' : 'habis berapa minggu ini' });
    out.push({ label: 'Rata-rata sehari', ask: 'rata-rata pengeluaran per hari' });
    out.push({ label: 'Di atas 500rb', ask: 'transaksi di atas 500rb bulan ini' });
  }
  void env;
  return out.slice(0, 3);
}
const STARTER_TAIL = new Set(['ke', 'di', 'dari', 'buat', 'untuk', 'utk', 'sama', 'dan', 'yang', 'yg', 'pakai', 'pake', 'via', 'dengan', 'dgn', 'per', 'si', 'the']);
/** Questions to start with, from the person's own most frequent words. */
export function starters(env: SayEnv, n = 4): { label: string; ask: string }[] {
  const recent = env.lex.docs.filter((d) => d.t.type === 'out' && d.t.date >= addM(env.today, -2) && d.text.trim()).map((d) => {
    // the first two words of the note, without a dangling "ke" / "di" ("gojek ke kantor" → "gojek")
    const w = d.text.trim().split(' ').slice(0, 2);
    while (w.length > 1 && STARTER_TAIL.has(w[w.length - 1])) w.pop();
    return w.join(' ');
  });
  const freq = new Map<string, number>();
  for (const w of recent) if (w.length >= 3) freq.set(w, (freq.get(w) || 0) + 1);
  const top = [...freq.entries()].filter(([w]) => !/^\d/.test(w)).sort((a, b) => b[1] - a[1]).map(([w]) => w);
  const out: { label: string; ask: string }[] = [{ label: 'Habis berapa bulan ini?', ask: 'habis berapa bulan ini' }];
  if (top[0]) out.push({ label: `Kapan terakhir ${top[0]}?`, ask: `kapan terakhir ${top[0]}` });
  if (top[1]) out.push({ label: `Berapa kali ${top[1]} bulan ini?`, ask: `berapa kali ${top[1]} bulan ini` });
  out.push({ label: 'Pengeluaran minggu ini', ask: 'pengeluaran minggu ini' });
  out.push({ label: 'Transaksi di atas 500rb', ask: 'transaksi di atas 500rb bulan ini' });
  out.push({ label: 'Rata-rata sehari', ask: 'rata-rata pengeluaran per hari' });
  out.push({ label: 'Pemasukan bulan lalu', ask: 'pemasukan bulan lalu' });
  return out.slice(0, n);
}
