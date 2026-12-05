// Dwit's follow-up questions (stage 4a): "kalau bulan lalu?", "kalau kopi?", "yang pakai gopay aja", "di buku usaha?",
// "berapa kali?", "rinciannya?", "yang paling mahal?", "itu naik nggak?". An incomplete question borrows what it
// lacks from the one before and becomes a full question again (shown as "Aku anggap: …"), so every engine answers
// it the usual way. A question that is complete on its own starts a new topic. Pure.
import type { Lex } from './lexicon.ts';
import type { Read } from './parse.ts';

/** Words that only mark a follow-up ("kalau …", "terus …", "yang …") or soften it ("… dong", "… gimana"). */
const LEAD = /^(?:(?:gimana|bagaimana) (?:kalau|kalo|dengan|sama)|kalau yang|kalo yang|kalau|kalo|klo|terus|trus|nah|dan|oh|oke|ok|sekarang|coba|cuma|hanya|yang|untuk|buat|kalau buat)\s+/;
const SOFT = new Set(['gimana', 'bagaimana', 'dong', 'deh', 'sih', 'ya', 'aja', 'saja', 'nih', 'juga', 'kah', 'tidak', 'apa', 'berapa', 'nya']);
const BOOK = /\b(?:(?:di|dalam|pada) )?buku (?:pribadi|freelance|usaha|bisnis|keluarga)\b|\b(?:(?:di|dari) )?(?:semua|seluruh) buku\b/g;
const words = (s: string) => s.split(' ').filter(Boolean);
const tidy = (s: string) => s.replace(/\s+/g, ' ').trim();

/** The question without its follow-up markers and soft endings: "kalau bulan lalu gimana" → "bulan lalu". */
export function core(n: string): string {
  let s = tidy(n);
  for (let i = 0; i < 3 && LEAD.test(s); i++) s = s.replace(LEAD, '');
  const ws = words(s);
  while (ws.length > 1 && SOFT.has(ws[ws.length - 1])) ws.pop();
  return ws.join(' ');
}
/** The words of a sentence that are not in another (in order): the time phrase of "berapa bakso bulan ini". */
function minus(a: string, b: string): string {
  const left = new Map<string, number>();
  for (const w of words(b)) left.set(w, (left.get(w) || 0) + 1);
  const out: string[] = [];
  for (const w of words(a)) { const k = left.get(w) || 0; if (k) left.set(w, k - 1); else out.push(w); }
  return out.join(' ');
}
const timeOf = (r: Read) => minus(r.norm, r.noTime || r.norm).replace(BOOK, ' ');
const bookOf = (r: Read) => (r.norm.match(BOOK) || []).join(' ');
/** Only soft words besides the time, wallet and book: "bulan lalu berapa?" still only changes the period. */
function onlySoft(r: Read): boolean {
  const rest = words(core(r.noTime || r.norm).replace(BOOK, ' '));
  return rest.every((w) => SOFT.has(w));
}
/** Replace the subject words of the earlier question with new ones (or add them when it had none). */
export function swapSubject(base: string, oldSubj: string[], fresh: string[]): string {
  const ws = words(base), old = new Set(oldSubj);
  const at = ws.findIndex((w) => old.has(w));
  if (at < 0) return tidy(base + ' ' + fresh.join(' '));
  const out: string[] = [];
  ws.forEach((w, i) => { if (i === at) out.push(...fresh); else if (!old.has(w)) out.push(w); });
  return out.join(' ');
}

/**
 * The full question an incomplete one stands for, or null when it stands on its own (or there is nothing before it).
 * `raw` is the text as typed (for "harganya", "?"), `r` its reading, `prev` the reading of the question before.
 */
export function followUp(raw: string, r: Read, prev: Read | null, lex: Lex): string | null {
  if (!prev || ['hello', 'thanks', 'help', 'who', 'nick', 'unknown', 'soon'].includes(prev.q.intent)) return null;
  if (['hello', 'thanks', 'help', 'who', 'nick'].includes(r.q.intent)) return null;
  const n = r.norm, all = words(n);
  if (!all.length || all.length > 7) return null;
  // after a money question: "kalau sampai akhir bulan?", "kalau tanggal 20?", "kalau beli tas 300rb?", "kalau 2jt?"
  if (prev.q.intent === 'runway' && r.q.intent !== 'runway') {
    const tgt = n.match(/\b(akhir bulan|gajian|(?:tanggal|tgl) ?\d{1,2})\b/);
    if (tgt && all.length <= 5 && prev.q.rmode !== 'afford' && prev.q.rmode !== 'credit') return `${prev.q.rmode === 'perday' ? 'sehari boleh habis berapa' : 'cukup nggak'} sampai ${tgt[1]}`;
    if (prev.q.rmode === 'afford' && /\b(beli|ambil|bayar|checkout|order|pesan)\b/.test(n) && /\d/.test(n)) return `${core(n)} masih aman nggak`;
    if ((prev.q.rmode === 'afford' || prev.q.rmode === 'credit') && /^(kalau |kalo |klo |gimana kalau |bagaimana kalau )?(rp ?)?[\d.,]+ ?(rb|ribu|k|jt|juta)?( aja| saja)?$/.test(n)) {
      const m = prev.norm.match(/(?:rp\.?\s*)?\d+(?:[.,]\d+)*\s*(?:ribu|rb|k|juta|jt)?(?![a-z0-9])/);
      if (m) return prev.norm.replace(m[0], n.replace(/^(kalau |kalo |klo |gimana kalau |bagaimana kalau )/, '').replace(/( aja| saja)$/, ''));
    }
  }
  const q = r.q, marker = LEAD.test(n), asked = /\?\s*$/.test(raw);
  const strong = !!r.cued && !onlySoft(r);
  const subj = prev.subj || [];
  const prevTime = timeOf(prev);
  // the wallet and book of the question before, carried into a new kind of answer
  const prevWallet = prev.q.wallets.map((id) => { const w = lex.wallets.find((x) => x.id === id); const m = w ? prev.norm.match(w.re) : null; return m ? m[0].trim() : ''; }).filter(Boolean).join(' ');
  const carry = tidy(`${prevWallet} ${bookOf(prev)}`);
  // the earlier question without its wallet (when a new one is named) and book (when a new one is named)
  const prevBase = (s: string) => {
    let b = s;
    // only the wallet's name goes ("saldo gopay" → "saldo" + the new one)
    // (the whole "pakai gopay" goes when the new one comes with its own "pakai")
    const withPrep = /^(pakai|pake|pakek|dari|lewat|via|dengan|ke|di)\b/.test(core(n));
    if (q.wallets.length) for (const id of prev.q.wallets) { const w = lex.wallets.find((x) => x.id === id); if (w) b = b.replace(w.re, (m: string, name: string) => (withPrep && !/saldo/.test(m) ? ' ' : m.replace(name, ' '))); }
    if (bookOf(r)) b = b.replace(BOOK, ' ');
    return tidy(b);
  };

  // after a what-if: "kalau sekali seminggu?", "kalau berhenti?" keep the habit talked about
  // (only habits: a saving or debt what-if stands on its own)
  const habit = (k?: string) => !!k && ['cut', 'stop', 'part', 'swap', 'price'].includes(k);
  if (prev.q.intent === 'whatif' && r.q.intent === 'whatif' && !r.q.units.length && subj.length && habit(prev.q.wi?.kind) && habit(r.q.wi?.kind)) {
    return tidy(/^(kalau|kalo|klo|andai|seandainya|misal|misalnya|jika)\b/.test(n) ? n.replace(/^(\S+)/, `$1 ${subj.join(' ')}`) : `kalau ${subj.join(' ')} ${n}`);
  }
  // "kenapa?", "kok bisa?" after a comparison, a total or a budget: why that changed
  if (/^(kenapa|mengapa|kok|kok bisa|kenapa ya|kenapa gitu|kok gitu|kok bisa gitu|kok bisa begitu|kenapa bisa|kok banyak|kok gede|penyebabnya apa|apa penyebabnya)( (ya|sih|tuh|bisa|gitu|begitu))*$/.test(n)) {
    if (prev.q.intent === 'plan' && (prev.q.pmode === 'budget' || prev.q.pmode === 'budgets')) return tidy(`kenapa anggaran ${subj.join(' ')} jebol`);
    if (['compare', 'sum', 'avg', 'count', 'rank'].includes(prev.q.intent) && prev.q.flow !== 'in') {
      // two periods said ("bulan ini vs bulan lalu"): the first against the second
      const sp = prev.q.spans.filter((x) => x.unit !== 'wd' && x.unit !== 'all' && x.unit !== 'now').map((x) => x.label.replace(/ \(.*\)$/, ''));
      return tidy(sp.length >= 2 ? `kenapa ${subj.join(' ') || 'pengeluaran'} ${sp[0]} ${carry} naik dibanding ${sp[1]}` : `kenapa ${subj.join(' ') || 'pengeluaran'} ${prevTime} ${carry} naik`);
    }
  }
  // "kalau bulan lalu?", "tahun ini gimana?", "di buku usaha?", "yang pakai gopay aja": a new period, wallet or book
  if (!q.units.length && !strong && (q.spans.length || q.wallets.length || bookOf(r))) {
    const base = q.spans.length ? tidy((prev.noTime || prev.norm) + ' ' + (bookOf(r) ? '' : bookOf(prev))) : prev.norm;
    return tidy(prevBase(base) + ' ' + core(n));
  }
  // "kalau kopi?", "kalau bensin bulan lalu?": a new subject (said with "kalau …" or as a short question)
  if (q.units.length && !strong && (marker || (asked && all.length <= 3))) {
    const base = q.spans.length ? prev.noTime || prev.norm : prev.norm;
    const fresh = r.subj && r.subj.length ? r.subj : words(core(r.noTime || n));
    return tidy(swapSubject(prevBase(base), subj, fresh) + ' ' + (q.spans.length ? timeOf(r) : ''));
  }
  // "itu naik nggak?", "yang tadi berapa kali?", "harganya naik?": the thing talked about
  const pron = /\b(itu|tadi|tersebut|dia)\b/.test(n) || /\b(harga|total|rincian|jumlah|rata-rata|rata2)nya\b/i.test(raw);
  if (!q.units.length && pron && subj.length) {
    const s = tidy(core(n).replace(/\b(yang tadi|yang itu|itu|tadi|tersebut|dia)\b/g, ' '));
    return tidy(`${s} ${subj.join(' ')} ${q.spans.length ? '' : prevTime} ${carry}`);
  }
  // "berapa kali?", "kapan terakhir?", "rinciannya?", "rata-ratanya?", "yang paling mahal?": another kind of answer
  // (with no subject before, the period and wallet still carry over: "pengeluaran bulan lalu" → "yang paling mahal?")
  if (strong && !q.units.length && !q.spans.length && !q.wallets.length && all.length <= 5 && (subj.length || prevTime) && ['last', 'first', 'count', 'avg', 'list', 'dates', 'price', 'sum', 'rank', 'pattern'].includes(q.intent)) {
    if (q.intent === 'rank' && q.rank === 'tx') return tidy(`transaksi paling ${q.rankAsc ? 'kecil' : 'besar'} ${subj.join(' ')} ${prevTime} ${carry}`);
    return tidy(`${core(n)} ${subj.join(' ')} ${q.intent === 'last' || q.intent === 'first' || q.intent === 'pattern' ? '' : prevTime} ${carry}`);
  }
  return null;
}
