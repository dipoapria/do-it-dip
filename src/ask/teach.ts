// Teaching Dwit (stage 4b): what a word means to this person — another word for something in the notes ("kopken
// artinya kopi kenangan"), a category ("warung bu sri itu makan"), or a group ("minimarket = indomaret, alfamart").
// Taught words are read into the question before anything else; a taught word that also means something in the
// notes is asked about every time. Corrections ("Bukan ini maksudku" → Ingat) are saved the same way. Pure.
import { CATS } from '../model.ts';
import { norm, STOP } from './text.ts';
import { catTarget, type Lex, type Unit } from './lexicon.ts';

export interface Taught {
  /** The word or phrase as the person says it (normalised). */
  word: string;
  kind: 'alias' | 'cat' | 'group' | 'q';
  /** alias: the phrase it stands for; group: its members; q: the question a whole sentence stands for (from AI). */
  to: string[];
  cat?: string; sub?: string;
  /** Taught in chat, remembered from a correction, or from an AI translation (stage 8). */
  src?: 'ajar' | 'koreksi' | 'ai';
  /** A category guess for recording was added for it (removed again when it is forgotten). */
  learned?: boolean;
  at: number;
}

const QWORD = /\b(berapa|kapan|apa saja|habis|total|kenapa|gimana|bagaimana|dimana|di mana|siapa)\b/;
/**
 * A teaching sentence → what is taught, or null. "kopken artinya kopi kenangan", "pb = pak budi", "kalau aku bilang
 * kopken maksudnya kopi kenangan", "warung bu sri itu makan", "servis hp itu kategori belanja", "minimarket = indomaret,
 * alfamart". Uses the text as typed (commas split a group).
 */
export function readTeach(raw: string): Omit<Taught, 'at'> | null {
  let s = raw.toLowerCase().replace(/[“”"'?!.]/g, ' ').replace(/\s+/g, ' ').trim();
  s = s.replace(/^(ajari( dwit)?|tolong ingat|ingat ya|ingat|catat ya)\s*:?\s*/, '');
  let m = s.match(/^(?:kalau|kalo) (?:aku|saya|gue|gw) (?:bilang|tulis|sebut|ngomong) (.+?) (?:itu |maksudnya |artinya |berarti )+(.+)$/)
    || s.match(/^(.+?)\s*(?:=|itu artinya|artinya|maksudnya|berarti|singkatan dari|singkatannya|sama dengan|sama aja dengan)\s*(.+)$/);
  let viaItu = false;
  if (!m) { m = s.match(/^(.+?) itu (?:termasuk |masuk |masuknya |kategori |subkategori )?(.+)$/); viaItu = !!m; }
  if (!m) return null;
  const word = norm(m[1]).replace(/^(kata|istilah)\s+/, '').trim(), right = m[2].trim();
  if (!word || word.split(' ').length > 4 || QWORD.test(word) || QWORD.test(right) || word.split(' ').every((w) => STOP.has(w))) return null;
  // a group: several things joined by commas, "dan", "atau"
  const parts = right.split(/\s*(?:,|\bdan\b|\batau\b|&|\/)\s*/).map((p) => norm(p)).filter(Boolean);
  if (parts.length >= 2) return { word, kind: 'group', to: [...new Set(parts)] };
  const c = catTarget(right);
  if (c) return c.sub ? { word, kind: 'cat', to: [], cat: c.cat, sub: c.sub } : { word, kind: 'cat', to: [], cat: c.cat };
  // "X itu Y" teaches only a category ("bakso itu enak" is not teaching)
  if (viaItu && !/^(kategori|subkategori|termasuk|masuk)/.test(m[2])) return null;
  const to = norm(right);
  if (!to || to === word) return null;
  return { word, kind: 'alias', to: [to] };
}
/** "lupakan kopken", "hapus ajaran kopken", "jangan ingat kopken lagi" → the word, or null. */
export function readForget(raw: string): string | null {
  const s = norm(raw).replace(/\s+(lagi|ya|aja|saja)$/, '');
  const m = s.match(/^(?:lupakan|lupain|hapus ajaran|hapus kata|jangan ingat|batalkan ajaran)\s+(.+)$/);
  return m ? m[1].trim() : null;
}
/** "apa saja yang sudah kuajarkan", "daftar ajaran" → true. */
export const asksTaughtList = (raw: string) => /\b(yang (sudah|udah) (ku|aku |saya )?ajar(kan|in|i)|daftar ajaran|kata (yang )?(diajarkan|kuajarkan|ajaran)|ajaranku)\b/.test(norm(raw));

/** In words, for confirming and listing: "kopken = kopi kenangan", "warung bu sri = kategori Makan & Minum". */
export function describe(t: Pick<Taught, 'word' | 'kind' | 'to' | 'cat' | 'sub'>): string {
  if (t.kind === 'cat') return `“${t.word}” = ${t.sub ? `subkategori ${t.sub} (${CATS[t.cat!]?.n || t.cat})` : `kategori ${CATS[t.cat!]?.n || t.cat}`}`;
  if (t.kind === 'group') return `“${t.word}” = ${t.to.map((x) => `“${x}”`).join(', ').replace(/, ([^,]*)$/, ' dan $1')}`;
  return `“${t.word}” = “${t.to[0]}”`;
}
/** How many records a phrase appears in (0 = not in the notes). */
export const inNotes = (phrase: string, lex: Lex) => lex.df.get(norm(phrase)) || 0;
/** The category most notes with this phrase have (for the category guess when recording), or null. */
export function catOfPhrase(phrase: string, lex: Lex): { cat: string; sub: string } | null {
  const p = ' ' + norm(phrase) + ' ', m = new Map<string, number>();
  for (const d of lex.docs) if (d.t.cat && d.t.sub && d.t.type === 'out' && (d.text.includes(p) || d.items.some((i) => i.includes(p)))) { const k = d.t.cat + '|' + d.t.sub; m.set(k, (m.get(k) || 0) + 1); }
  const top = [...m.entries()].sort((a, b) => b[1] - a[1])[0];
  if (!top) return null;
  const [cat, sub] = top[0].split('|');
  return { cat, sub };
}
const unitOf = (t: Taught): Unit => (t.kind === 'cat'
  ? t.sub ? { k: 'sub', cat: t.cat!, sub: t.sub, any: [], label: t.sub } : { k: 'cat', cat: t.cat!, label: CATS[t.cat!]?.n || t.cat! }
  : t.kind === 'group' ? { k: 'w', any: t.to, label: t.word } : { k: 'w', any: [t.to[0]], label: t.to[0] });

/**
 * Taught words in the subject words of a question → their units, the words left, and the taught words that also
 * mean something in the notes (asked about, unless `mode` already says: use the taught meaning, or the notes').
 */
export function applyTaught(subj: string[], taught: Taught[], lex: Lex, mode?: 'use' | 'own'): { units: Unit[]; rest: string[]; clash: Taught | null } {
  let rest = subj.slice();
  const units: Unit[] = [];
  let clash: Taught | null = null;
  // (a remembered whole sentence is read before parsing, not as a word in it)
  for (const t of taught.filter((x) => x.kind !== 'q').sort((a, b) => b.word.split(' ').length - a.word.split(' ').length)) {
    const ws = t.word.split(' ');
    const at = rest.findIndex((_, i) => ws.every((w, j) => rest[i + j] === w));
    if (at < 0) continue;
    // part of a longer name the notes use ("kopi" in "kopi kenangan"): that name is meant, not the taught word
    const z = at + ws.length;
    if ([[at - 1, z], [at, z + 1], [at - 1, z + 1]].some(([a, b]) => a >= 0 && b <= rest.length && inNotes(rest.slice(a, b).join(' '), lex) > 0)) continue;
    const own = t.kind !== 'group' && inNotes(t.word, lex) > 0 && !(t.kind === 'alias' && norm(t.to[0]) === t.word);
    if (own && mode !== 'use') { if (mode !== 'own') clash = clash || t; continue; }
    units.push(unitOf(t));
    rest = [...rest.slice(0, at), ...rest.slice(at + ws.length)];
  }
  return { units, rest, clash };
}
