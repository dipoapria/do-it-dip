// Dwit's plan commands (stage 6a-2): set aside / take back goal money ("sisihkan 500rb ke dana darurat"), a new goal
// ("buat target liburan 5jt sampai juni 2027"), change or clear a budget ("ubah anggaran makan jadi 1jt", "hapus
// anggaran hiburan"), pay a debt ("bayar cicilan motor 500rb pakai bsb", "lunasi utang budi"), a loan paid back to
// you ("budi bayar 200rb"), and a new debt or money lent ("pinjam 1jt dari budi masuk bsb", "budi pinjam 500rb dari
// aku"). Each one becomes a preview with what will change; the app saves it after [Simpan], with Urungkan. Pure.
import type { Tx, Wallet } from '../model.ts';
import { CATS } from '../model.ts';
import { allocated, debtLeft, goalLeft, goalSaved, type Debt, type Goal } from '../plan.ts';
import { stats } from '../stats.ts';
import { norm, parseMoney, rs } from './text.ts';
import { addD, addM, BULAN, fmtDay } from './when.ts';
import { catTarget, type Lex } from './lexicon.ts';
import { readUntil } from './whatread.ts';
import { balanceAt } from './wallets.ts';
import { spareAfter, type RunwayKit } from './runway.ts';
import type { Answer } from './say.ts';
import type { Query, Read } from './parse.ts';

export type PlanCmd = NonNullable<NonNullable<Query['cmd']>['plan']>;
const M = String.raw`((?:rp\.?\s*)?\d+(?:[.,]\d+)*\s*(?:ribu|rb|rbu|k|juta|jt)?)`;
const PRE = String.raw`^(?:tolong |coba |dwit |aku mau |saya mau |mau |aku |saya |gue )?`;
const re = (s: string) => new RegExp(PRE + s + String.raw`(?:\s+(?:ya|dong|aja|saja|deh))*$`);
const money = (s?: string) => (s ? parseMoney(s)?.value || 0 : 0);
const clean = (s?: string) => (s || '').replace(/\s+/g, ' ').trim();

/**
 * A plan command → what to do, or null. `debts` lets "bayar cicilan motor" (a debt) be told apart from "bayar listrik"
 * (a purchase) and "budi bayar 200rb" (money lent coming back).
 */
export function readPlanCmd(n: string, debts: { name: string; kind: string }[] = []): PlanCmd | null {
  // a question is never a command ("bayar cicilan motor 1jt/bulan kapan lunas?" is a what-if)
  if (/\b(kapan|berapa|brp|gimana|bagaimana|kalau|kalo|klo|andai|seandainya|apakah|aman|cukup|bisa|boleh|kenapa)\b/.test(n)) return null;
  const known = (who: string, kind?: string) => debts.some((d) => (!kind || d.kind === kind) && norm(d.name).split(' ').filter((w) => w.length >= 3 && !/^(utang|hutang|kredit|pinjam|pinjaman|cicilan)$/.test(w)).some((w) => (' ' + who + ' ').includes(' ' + w + ' ')));
  let m = n.match(re(String.raw`(?:sisihkan|sisihin|kusisihkan|sisihkan uang|nabung|menabung|tabung|tabungkan|setor|setorkan)\s+${M}\s+(?:ke dalam|ke|untuk|buat|di)\s+(?:target |tabungan )?(.+?)`));
  if (m) return { op: 'goalIn', amount: money(m[1]), name: clean(m[2]) };
  m = n.match(re(String.raw`(?:ambil|tarik|kuambil|keluarkan|pakai)\s+${M}\s+dari\s+(?:target |tabungan )?(.+?)`));
  if (m && !/^(dompet|rekening|saldo)\b/.test(m[2])) return { op: 'goalOut', amount: money(m[1]), name: clean(m[2]) };
  m = n.match(re(String.raw`(?:catat |tambah |tambahkan |buat |bikin |buatin |bikinin )(?:target|tabungan)(?: baru)?\s+(.+?)\s+${M}(?:\s+(.+?))?`));
  if (m) return { op: 'goalNew', name: clean(m[1]), amount: money(m[2]), rest: clean(m[3]) };
  m = n.match(re(String.raw`(?:ubah|ganti|atur|set|naikkan|naikin|turunkan|turunin|jadikan|pasang)\s+(?:anggaran|budget|bujet)\s+(.+?)\s+(?:jadi|menjadi|ke|=)?\s*${M}`)) || n.match(re(String.raw`(?:anggaran|budget|bujet)\s+(.+?)\s+(?:jadi|menjadi|jadiin)\s+${M}`));
  if (m) return { op: 'budgetSet', name: clean(m[1]), amount: money(m[2]) };
  m = n.match(re(String.raw`(?:hapus|kosongkan|hilangkan|matikan|batalkan)\s+(?:anggaran|budget|bujet)\s+(.+?)`));
  if (m) return { op: 'budgetDel', name: clean(m[1]) };
  // a new debt: "pinjam 1jt dari budi masuk bsb", "utang ke budi 1jt", "catat utang ke budi 1jt"
  m = n.match(re(String.raw`(?:catat |tambah |buat )?(?:utang|hutang|pinjaman)\s+(?:ke|dari|sama|kepada)\s+(.+?)\s+${M}(?:\s+(.+?))?`)) ;
  if (m) return { op: 'debtNew', kind: 'utang', name: clean(m[1]), amount: money(m[2]), rest: clean(m[3]) };
  m = n.match(re(String.raw`(?:aku |saya )?(?:pinjam|minjem|ngutang)\s+${M}\s+(?:dari|ke|sama)\s+(.+?)(?:\s+(masuk .+|ke .+|tanpa uang masuk|nggak ada uang masuk))?`));
  if (m && !/^(aku|saya|gue|gw)$/.test(m[2])) return { op: 'debtNew', kind: 'utang', name: clean(m[2]), amount: money(m[1]), rest: clean(m[3]) };
  // money lent: "budi pinjam 500rb dari aku", "kasih pinjam budi 500rb", "piutang ke budi 500rb"
  m = n.match(re(String.raw`(.+?)\s+(?:pinjam|minjem|ngutang)\s+${M}\s+(?:dari|ke|sama)\s+(?:aku|saya|gue|gw)(?:\s+(.+?))?`));
  if (m) return { op: 'debtNew', kind: 'piutang', name: clean(m[1]), amount: money(m[2]), rest: clean(m[3]) };
  m = n.match(re(String.raw`(?:kasih pinjam|kasih pinjaman|pinjamkan|pinjamin|minjemin|meminjamkan|catat piutang|piutang)\s+(?:ke |kepada )?(.+?)\s+${M}(?:\s+(.+?))?`));
  if (m) return { op: 'debtNew', kind: 'piutang', name: clean(m[1]), amount: money(m[2]), rest: clean(m[3]) };
  // paying a debt: "bayar cicilan motor 500rb pakai bsb", "lunasi utang budi"
  m = n.match(re(String.raw`(bayar|lunasi|cicil|nyicil|bayarin|melunasi)\s+(?:cicilan |utang |hutang |angsuran )?(?:ke |kepada )?(.+?)(?:\s+${M})?(?:\s+(?:pakai|pake|dari|lewat|via)\s+(.+?))?`));
  if (m && known(m[2], 'utang')) return { op: 'debtPay', name: clean(m[2]), amount: money(m[3]), wallet: clean(m[4]), all: /lunasi|melunasi/.test(m[1]) };
  // a loan coming back: "budi bayar 200rb", "budi balikin 200rb ke bsb", "terima 200rb dari budi"
  m = n.match(re(String.raw`(.+?)\s+(?:bayar|balikin|kembalikan|mengembalikan|nyicil|transfer|nyetor)\s+${M}(?:\s+(?:ke|masuk|pakai|lewat)\s+(.+?))?`));
  if (m && known(m[1], 'piutang')) return { op: 'debtIn', name: clean(m[1]), amount: money(m[2]), wallet: clean(m[3]) };
  m = n.match(re(String.raw`(?:terima|dapat|dapet)\s+${M}\s+dari\s+(.+?)(?:\s+(?:ke|masuk)\s+(.+?))?`));
  if (m && known(m[2], 'piutang')) return { op: 'debtIn', name: clean(m[2]), amount: money(m[1]), wallet: clean(m[3]) };
  return null;
}

export interface PlanKit {
  Hey: (s: string) => string; today: string; book: string;
  wallets: Wallet[]; goals: Goal[]; debts: Debt[]; budgets: Record<string, number>;
  runway?: RunwayKit;
}
const GOAL_ICON: [RegExp, string][] = [[/darurat/, 'shield-check'], [/liburan|travel|jalan|bali|mudik|umroh|haji/, 'plane'], [/rumah|kos|kontrakan|dp/, 'house'], [/mobil/, 'car'], [/motor|sepeda/, 'bike'], [/kuliah|sekolah|pendidikan|kursus/, 'graduation-cap'], [/nikah|menikah|pernikahan|lamaran/, 'heart'], [/hadiah|kado|ulang tahun/, 'gift'], [/laptop|hp|handphone|gadget|komputer|kamera/, 'laptop'], [/anak|bayi|lahiran|persalinan/, 'baby'], [/emas|perhiasan|cincin/, 'gem']];
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const nameWords = (s: string) => norm(s).split(' ').filter((w) => w.length >= 3 && !/^(dana|target|tabungan|utang|hutang|kredit|pinjam|pinjaman|cicilan|bayar|untuk|dan)$/.test(w));
const hits = (said: string, name: string) => { const ws = nameWords(name), all = norm(name).split(' ').filter((w) => w.length >= 3); return (ws.length ? ws : all).some((w) => (' ' + norm(said) + ' ').includes(' ' + w + ' ')); };
type Plan = NonNullable<Answer['plan']>;

/** The answer to a plan command: a preview to confirm, or a question for what is missing. */
export function planCmdAnswer(r: Read, lex: Lex, kit: PlanKit): Answer {
  const p = r.q.cmd!.plan!, today = kit.today, all = lex.docs.map((d) => d.t);
  const ws = kit.wallets.filter((w) => !w.book || w.book === 'pribadi' || w.book === kit.book), day = ws.filter((w) => w.group !== 'Sekuritas');
  const walletOf = (said?: string) => (said ? day.find((w) => lex.wallets.find((x) => x.id === w.id)?.re.test(' ' + norm(said) + ' ')) : undefined);
  const preview = (title: string, rows: [string, string][], payload: Plan['payload'], warn?: string): Answer => ({ kind: 'chat', text: `${title} — cek dulu ya:`, plan: { title, rows, payload, warn } });
  const goalList = () => kit.goals.filter((g) => !g.done).map((g) => g.name).join(', ');

  /* ---- goals: set aside, take back, new */
  if (p.op === 'goalIn' || p.op === 'goalOut') {
    const g = kit.goals.find((x) => !x.done && hits(p.name || '', x.name)) || kit.goals.find((x) => hits(p.name || '', x.name));
    if (!g) return { kind: 'chat', text: `Aku belum nemu target “${p.name}”.${kit.goals.length ? ` Target yang ada: ${goalList() || kit.goals.map((x) => x.name).join(', ')}.` : ''}`, next: kit.goals.filter((x) => !x.done).slice(0, 2).map((x) => ({ label: `Ke ${x.name}`, ask: `${p.op === 'goalIn' ? 'sisihkan' : 'ambil'} ${p.amount} ${p.op === 'goalIn' ? 'ke' : 'dari'} ${x.name.toLowerCase()}` })).concat(p.op === 'goalIn' ? [{ label: `Buat target ${p.name}`, ask: `buat target ${p.name} ${p.amount}` }] : []) };
    const saved = goalSaved(g);
    if (p.op === 'goalOut') {
      const amt = Math.min(p.amount || 0, saved);
      if (!amt) return { kind: 'chat', text: `${g.name} belum ada isinya, jadi belum ada yang bisa diambil.` };
      return preview(`Ambil ${rs(amt)} dari ${g.name}`, [['Target', g.name], ['Diambil', rs(amt)], ['Jadi terkumpul', `${rs(saved - amt)} dari ${rs(g.target)}`]], { op: 'goalOut', goalId: g.id, amount: amt }, amt < (p.amount || 0) ? `Terkumpul cuma ${rs(saved)}, jadi yang diambil ${rs(amt)}.` : undefined);
    }
    // never more than what is still missing
    const amt = Math.min(p.amount || 0, Math.max(0, goalLeft(g))), cash = day.reduce((s, w) => s + balanceAt(all, w), 0), free = cash - (kit.book === 'pribadi' ? allocated(kit.goals) : 0);
    if (!amt) return { kind: 'chat', text: `${g.name} sudah tercapai 🎉 — nggak perlu disisihkan lagi.` };
    let warn: string | undefined = amt < (p.amount || 0) ? `Kurangnya cuma ${rs(goalLeft(g))}, jadi yang disisihkan ${rs(amt)}.` : undefined;
    if (amt > free) {
      const sp = kit.runway ? spareAfter(kit.runway, lex, kit.book, amt) : null;
      warn = `${warn ? warn + ' ' : ''}Uang bebas (yang belum disisihkan) sekarang cuma ±${rs(Math.max(0, free))}.${sp ? (sp.after >= 0 ? ` Kalau tetap disisihkan, pas gajian masih sisa ±${rs(sp.after)}.` : ` Kalau tetap disisihkan, sampai gajian kurang ±${rs(-sp.after)}.`) : ''} Tetap bisa disimpan.`;
    }
    const after = saved + amt, reached = goalLeft(g) > 0 && after >= g.target;
    return preview(`Sisihkan ${rs(amt)} ke ${g.name}`, [['Target', g.name], ['Disisihkan', rs(amt)], ['Jadi terkumpul', `${rs(after)} dari ${rs(g.target)}${reached ? ' — tercapai 🎉' : ` (${Math.round((after / g.target) * 100)}%)`}`]], { op: 'goalIn', goalId: g.id, amount: amt }, warn);
  }
  if (p.op === 'goalNew') {
    const name = cap((p.name || '').replace(/^(baru|untuk|buat)\s+/, ''));
    if (!name || !p.amount) return { kind: 'chat', text: 'Target apa dan berapa jumlahnya? Misalnya “buat target liburan 5jt sampai juni 2027”.' };
    const ym = p.rest ? readUntil(p.rest, today) : null, deadline = ym ? addD(addM(ym + '-01', 1), -1) : '';
    const icon = GOAL_ICON.find(([x]) => x.test(norm(name)))?.[1] || 'piggy-bank';
    const months = deadline ? Math.max(1, (Number(ym!.slice(0, 4)) - Number(today.slice(0, 4))) * 12 + Number(ym!.slice(5, 7)) - Number(today.slice(5, 7))) : 0;
    const dup = kit.goals.find((g) => norm(g.name) === norm(name));
    return preview(`Target baru ${name}`, [['Nama', name], ['Jumlah target', rs(p.amount)], ['Tenggat', deadline ? `${BULAN[Number(ym!.slice(5, 7)) - 1]} ${ym!.slice(0, 4)}` : 'tanpa tenggat'], ...(months ? [['Perlu disisihkan', `±${rs(Math.ceil(p.amount / months / 1000) * 1000)}/bulan`] as [string, string]] : [])],
      { op: 'goalNew', name, amount: p.amount, deadline, icon }, dup ? `Sudah ada target bernama ${dup.name}; yang ini akan jadi target terpisah.` : undefined);
  }

  /* ---- budgets */
  if (p.op === 'budgetSet' || p.op === 'budgetDel') {
    const c = catTarget(p.name || '');
    if (!c) return { kind: 'chat', text: `Kategori “${p.name}” belum kukenal. Coba pakai nama kategori, misalnya “ubah anggaran makan jadi 1jt”.` };
    const name = CATS[c.cat]?.n || c.cat, now = kit.budgets[c.cat] || 0, spent = stats(all.filter((t: Tx) => (t.book || 'pribadi') === kit.book), today.slice(0, 7)).byCat[c.cat] || 0;
    if (p.op === 'budgetDel') {
      if (!now) return { kind: 'chat', text: `Anggaran ${name} memang belum ada.` };
      return preview(`Kosongkan anggaran ${name}`, [['Kategori', name], ['Sekarang', `${rs(now)} sebulan`], ['Jadi', 'tanpa batas']], { op: 'budget', cat: c.cat, amount: 0, book: kit.book });
    }
    const amt = p.amount || 0;
    return preview(`Anggaran ${name} jadi ${rs(amt)}`, [['Kategori', name], ['Sekarang', now ? `${rs(now)} sebulan` : 'belum ada'], ['Jadi', `${rs(amt)} sebulan`], ['Terpakai bulan ini', rs(spent)]], { op: 'budget', cat: c.cat, amount: amt, book: kit.book }, spent > amt ? `Bulan ini sudah terpakai ${rs(spent)} — langsung lewat ${rs(spent - amt)}.` : c.sub ? `${c.sub} ikut anggaran ${name}.` : undefined);
  }

  /* ---- debts: pay, paid back to you, new */
  if (p.op === 'debtPay' || p.op === 'debtIn') {
    const kind = p.op === 'debtPay' ? 'utang' : 'piutang';
    const d = kit.debts.find((x) => x.kind === kind && debtLeft(x, all) > 0 && hits(p.name || '', x.name)) || kit.debts.find((x) => x.kind === kind && hits(p.name || '', x.name));
    if (!d) return { kind: 'chat', text: `Aku belum nemu ${kind} “${p.name}”.` };
    const left = debtLeft(d, all);
    if (!left) return { kind: 'chat', text: kind === 'utang' ? `Utang ke ${d.name} sudah lunas 🎉` : `${d.name} sudah mengembalikan semuanya 🎉` };
    const want = p.all ? left : p.amount || (d.monthly && kind === 'utang' ? d.monthly : 0);
    if (!want) return { kind: 'chat', text: `Berapa ${kind === 'utang' ? 'yang dibayar' : 'yang dikembalikan'}? Sisa ${d.name} ${rs(left)}.`, next: [{ label: `Semua (${rs(left)})`, ask: kind === 'utang' ? `lunasi utang ${d.name.toLowerCase()}` : `${d.name.toLowerCase()} bayar ${left}` }] };
    const amt = Math.min(want, left);
    // the wallet said, else the one last used for this debt, else the main bank
    const last = all.filter((t) => t.debt === d.id && !t.debtInit).sort((a, b) => (a.date < b.date ? 1 : -1))[0];
    const lastW = last ? (kind === 'utang' ? (last.type === 'tf' ? last.wallet : last.wallet) : last.type === 'tf' ? last.to : last.wallet) : '';
    const w = walletOf(p.wallet) || day.find((x) => x.id === lastW) || day.find((x) => x.group === 'Bank') || day[0];
    if (!w) return { kind: 'chat', text: 'Belum ada dompet untuk mencatatnya.' };
    const t = kind === 'utang' ? `Bayar ${d.name} ${rs(amt)}` : `${d.name} mengembalikan ${rs(amt)}`;
    return preview(t, [[kind === 'utang' ? 'Utang' : 'Piutang', d.name], [kind === 'utang' ? 'Bayar' : 'Diterima', rs(amt)], [kind === 'utang' ? 'Dari dompet' : 'Masuk ke', `${w.name}${!p.wallet ? (last && w.id === lastW ? ' (seperti biasa)' : ' (dompet utama)') : ''}`], ['Sisa setelah ini', left - amt ? rs(left - amt) : 'lunas 🎉'], ['Tanggal', fmtDay(today, today)]],
      { op: 'debtPay', debtId: d.id, amount: amt, wallet: w.id }, amt < want ? `Sisanya cuma ${rs(left)}, jadi yang dicatat ${rs(amt)}.` : undefined);
  }
  if (p.op === 'debtNew') {
    const kind = p.kind === 'piutang' ? 'piutang' : 'utang', name = cap(p.name || '');
    if (!name || !p.amount) return { kind: 'chat', text: kind === 'utang' ? 'Utang ke siapa dan berapa? Misalnya “pinjam 1jt dari budi masuk bsb”.' : 'Siapa yang pinjam dan berapa? Misalnya “budi pinjam 500rb dari aku”.' };
    const rest = norm(p.rest || ''), noCash = /\b(tanpa uang|nggak ada uang|tidak ada uang|bukan uang|barang)\b/.test(rest);
    const w = noCash ? null : walletOf(rest.replace(/^(masuk|ke|di|dari|pakai|pake)\s+/, ''));
    if (!noCash && !w) {
      const said = (r.raw || r.norm).replace(/\s+(ya|dong)$/i, '');
      return { kind: 'chat', text: kind === 'utang' ? `Uang ${rs(p.amount)} dari ${name} masuk ke dompet mana?` : `Uang ${rs(p.amount)} untuk ${name} keluar dari dompet mana?`, next: [...day.slice(0, 4).map((x) => ({ label: x.name, ask: `${said} ${kind === 'utang' ? 'masuk' : 'dari'} ${x.name.toLowerCase()}` })), { label: kind === 'utang' ? 'Tidak ada uang masuk' : 'Tidak ada uang keluar', ask: `${said} tanpa uang masuk` }] };
    }
    const dup = kit.debts.find((d) => d.kind === kind && norm(d.name) === norm(name) && debtLeft(d, all) > 0);
    return preview(kind === 'utang' ? `Utang baru ke ${name}` : `Piutang baru: ${name}`, [['Jenis', kind === 'utang' ? 'Aku berutang' : 'Orang berutang ke aku'], [kind === 'utang' ? 'Ke' : 'Siapa', name], ['Jumlah', rs(p.amount)], [kind === 'utang' ? 'Uang masuk ke' : 'Uang keluar dari', w ? w.name : 'tidak ada uang yang pindah']],
      { op: 'debtNew', kind, name, amount: p.amount, wallet: w ? w.id : '' }, dup ? `Masih ada ${kind} ke ${dup.name} yang belum lunas (${rs(debtLeft(dup, all))}); yang ini akan jadi catatan terpisah.` : undefined);
  }
  return { kind: 'chat', text: 'Aku belum paham perintah itu.' };
}
