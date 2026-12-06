// Dwit's commands (stage 6a-1): record transactions ("catat bakso 15rb pakai gopay", several at once), ask first for a
// sentence with an amount and no question ("bakso 15rb" → "Mau kucatat?"), ask only for what is missing ("catat
// bakso" → the usual price), and open screens (tabs, a wallet or asset, budgets / goals / debts, forms and
// settings). The recording itself is parsed and saved by the app (the same parser as the quick-record box) after a
// preview; this only reads what is asked. Pure.
import { norm, parseMoney, rs, STOP } from './text.ts';
import { readTime } from './when.ts';
import type { Lex } from './lexicon.ts';
import type { Asset } from '../invest.ts';
import type { Debt, Goal } from '../plan.ts';
import type { Answer } from './say.ts';
import type { Query, Read } from './parse.ts';
import { assetsIn } from './assets.ts';
import { planCmdAnswer, readPlanCmd } from './plancmd.ts';
import { editCmdAnswer, readEditCmd } from './editcmd.ts';
import type { RunwayKit } from './runway.ts';
import type { Wallet } from '../model.ts';

export type Cmd = NonNullable<Query['cmd']>;
const QW = /\b(berapa|brp|kapan|kpn|apa|apakah|mana|siapa|kenapa|mengapa|gimana|bagaimana|cari|tampilkan|lihat|liat|kalau|kalo|klo|andai|seandainya|misal|jika|aman|cukup|bisa|boleh|total|rata-rata|habis|terakhir|pertama|vs|atau|banding|dibanding|lebih|paling|sisa|saldo)\b/;
const FILTER = /\b(di atas|diatas|di bawah|dibawah|lebih dari|kurang dari|antara|maksimal|minimal|min|max)\b/;

/** "catat …" / "bakso 15rb" / "buka …" → a command, or null. Uses the sentence as typed (lowercased) and normalised. */
export function readCommand(raw: string, n: string, debts: { name: string; kind: string }[] = []): Cmd | null {
  const low = raw.trim().replace(/\s+/g, ' ');
  // plans first: "sisihkan 500rb ke dana darurat", "ubah anggaran makan jadi 1jt", "bayar cicilan motor 500rb" (stage 6a-2)
  const plan = readPlanCmd(n, debts);
  if (plan) return { kind: 'plan', plan };
  // edit or delete a transaction: "hapus yang barusan", "ubah bakso tadi jadi 20rb" (stage 6a-3)
  const edit = readEditCmd(n);
  if (edit) return { kind: 'edit', edit };
  // record: "catat bakso 15rb", "tolong catat gaji masuk 8jt", "tambahin es teh 5rb"
  const rec = low.match(/^(?:tolong |coba |dwit,? |dong )?(?:catat|catet|catatkan|catetin|catatin|tambah|tambahin|tambahkan|input|masukin|masukkan|masukan|simpan|rekam)(?:kan)?\s*(?:transaksi|pengeluaran|pemasukan)?\s*:?\s+(.+)$/i);
  // (goals, budgets and debts are the plan commands of a later stage, not transactions)
  if (rec && !/^(target|anggaran|budget|bujet|utang|hutang|cicilan|tabungan|ajaran|kata)\b/i.test(rec[1])) return { kind: 'record', text: rec[1].replace(/\s+(ya|dong|tolong|please)$/i, '').trim() };
  // a plan command that is not complete yet ("tambah target liburan", "ubah anggaran makan"): how to say it
  if ((rec && /^(target|anggaran|budget|bujet|utang|hutang|cicilan|tabungan)\b/i.test(rec[1])) || /^(?:tolong |coba )?(buat|bikin|ubah|ganti|atur|set|hapus|sisihkan|kusisihkan)\s+(target|anggaran|budget|bujet|tabungan)\b/.test(n)) return { kind: 'later', text: low };
  // open a screen: "buka anggaran", "buka dompet gopay", "lihat target liburan", "ke rekap bulan lalu"
  const op = n.match(/^(?:tolong |coba |dwit )?(buka|bukain|bukakan|lihat|liat|tampilkan|pergi ke|ke|masuk ke|pindah ke)\s+(?:halaman |menu |layar |tab |bagian )?(.+?)(?:\s+(?:dong|ya|aja|saja|sekarang|deh))*$/);
  if (op) return { kind: 'open', what: op[2], soft: !/^(buka|bukain|bukakan|pergi ke|masuk ke|pindah ke)$/.test(op[1]) };
  // a sentence with an amount and no question: ask first ("bakso 15rb", "transfer 200rb bsb ke gopay")
  const words = n.split(' ').filter(Boolean);
  // a year or a date is not an amount ("pengeluaran oktober 2026", "pemasukan tahun 2026")
  const noTime = n.replace(/\b(?:januari|februari|maret|april|mei|juni|juli|agustus|september|oktober|november|desember|jan|feb|mar|apr|jun|jul|agu|agt|ags|sep|sept|okt|nov|des|tahun|thn)\s+(?:19|20)\d{2}\b/g, ' ').replace(/\b\d{1,2}[/-]\d{1,2}(?:[/-]\d{2,4})?\b/g, ' ');
  if (!/\?\s*$/.test(raw) && words.length <= 10 && !QW.test(n) && !FILTER.test(n) && /\d/.test(noTime) && !/\b(target|anggaran|budget|bujet|utang|hutang|cicilan|tabungan)\b/.test(n)) {
    const m = noTime.match(/(?:rp\.?\s*)?\d+(?:[.,]\d+)*\s*(ribu|rb|rbu|k|juta|jt)?(?![a-z0-9])/);
    const amountish = m && (m[1] || /\d{4,}|\d{1,3}[.,]\d{3}/.test(m[0]) || /^rp/.test(m[0]));
    if (amountish && words.some((w) => /^[a-z]{3,}$/.test(w) && !STOP.has(w))) return { kind: 'ask', text: low };
  }
  return null;
}

interface CmdKit { Hey: (s: string) => string; today: string; assets: Asset[]; goals: Goal[]; debts: Debt[]; wallets?: Wallet[]; budgets?: Record<string, number>; runway?: RunwayKit }
const nameWords = (s: string) => norm(s).split(' ').filter((w) => w.length >= 3 && !/^(dana|target|tabungan|utang|hutang|kredit|pinjam|pinjaman|cicilan|bayar|untuk|dan)$/.test(w));
const hits = (what: string, name: string) => { const ws = nameWords(name); return ws.length > 0 && ws.some((w) => (' ' + what + ' ').includes(' ' + w + ' ')); };
const OPENABLE = 'beranda, rekap (atau rekap bulan lalu), dompet, dompet tertentu (mis. dompet gopay), anggaran, target, utang, investasi, form catat, scan struk, cocokkan saldo, pengaturan';

/** The answer to a command. Recording is finished by the app (preview → Simpan); opening is done by the app too. */
export function cmdAnswer(r: Read, lex: Lex, kit: CmdKit): Answer {
  const c = r.q.cmd!, ct = c.text || '', cw = c.what || '';
  if (c.kind === 'later') return { kind: 'chat', text: 'Kurang lengkap nih. Coba misalnya “buat target liburan 5jt sampai juni 2027”, “ubah anggaran makan jadi 1jt”, “sisihkan 500rb ke dana darurat”, atau “bayar cicilan motor 500rb”.' };
  if (c.kind === 'edit') return editCmdAnswer(r, lex, { today: kit.today, book: r.q.book, wallets: kit.wallets || [], debts: kit.debts, assets: kit.assets });
  if (c.kind === 'plan') return planCmdAnswer(r, lex, { Hey: kit.Hey, today: kit.today, book: r.q.book === 'all' ? 'pribadi' : r.q.book, wallets: kit.wallets || [], goals: kit.goals, debts: kit.debts, budgets: kit.budgets || {}, runway: kit.runway });
  if (c.kind === 'ask') {
    const plain = norm(ct).replace(/(?:rp\.?\s*)?\d+(?:[.,]\d+)*\s*(ribu|rb|rbu|k|juta|jt)?(?![a-z0-9])/g, ' ').replace(/\s+/g, ' ').trim();
    return { kind: 'chat', text: `Mau kucatat “${ct}”?`, next: [{ label: 'Catat', ask: `catat ${ct}` }, { label: 'Bukan, cari di catatan', ask: `cari ${plain || ct}` }] };
  }
  if (c.kind === 'record') {
    // something missing: no amount → the usual price of that thing, from the records
    if (!parseMoney(norm(ct)) || !/\d|sejuta|setengah juta|ceban|goceng|gocap|cepek/.test(norm(ct))) {
      const words = norm(ct).split(' ').filter((w) => w.length >= 3 && !STOP.has(w) && !/^(pakai|pake|dari|lewat|via|kemarin|hari|ini|tadi)$/.test(w));
      const phrase = words.slice(0, 3).join(' ');
      const last = lex.docs.filter((d) => d.t.type === 'out' && phrase && d.text.includes(' ' + phrase + ' ')).sort((a, b) => (a.t.date < b.t.date ? 1 : -1))[0];
      const said = last ? (last.t.amount % 1000 === 0 ? `${last.t.amount / 1000}rb` : String(last.t.amount)) : '';
      const next = last ? [{ label: `${rs(last.t.amount)} seperti biasa`, ask: `catat ${ct} ${said}` }] : [];
      return { kind: 'chat', text: `Berapa harganya “${phrase || ct}”?${last ? ` Terakhir ${rs(last.t.amount)}.` : ''} Ketik misalnya “catat ${ct} 15rb”.`, next };
    }
    return { kind: 'chat', text: 'Ini yang akan kucatat — cek dulu ya:', cmd: { kind: 'record', text: ct } };
  }
  // open a screen
  const w = norm(cw), to = (k: string, label: string, id?: string, mk?: string): Answer => ({ kind: 'chat', text: `Oke, kubuka ${label}.`, cmd: { kind: 'open', what: cw, to: k, id, mk, label } });
  if (/^(beranda|home|halaman utama|utama|depan|awal)$/.test(w)) return to('tab', 'Beranda', '0');
  const tid = w.match(/^tx-([0-9a-z][0-9a-z-]*)$/); // "Buka transaksinya" (from an edit)
  if (tid) return to('tx', 'transaksinya', tid[1]);
  if (/^(rekap|ringkasan|laporan|statistik|grafik)\b/.test(w)) {
    const sp = readTime(w.replace(/^(rekap|ringkasan|laporan|statistik|grafik)\s*/, ''), { today: kit.today }).spans[0];
    const mk = sp && (sp.unit === 'month') ? sp.from.slice(0, 7) : undefined;
    return to('rekap', mk ? `Rekap ${sp!.label.replace(/ \(.*\)$/, '')}` : 'Rekap', '1', mk);
  }
  if (/^(lainnya|pengaturan|setelan|setting|settings|profil|akun|menu lain)$/.test(w)) return to('tab', 'Lainnya (pengaturan)', '3');
  if (/^(anggaran|budget|bujet)( bulan ini)?$/.test(w)) return to('budget', 'Anggaran');
  if (/^(form |halaman )?(catat|catat cepat|tambah transaksi|catat transaksi|input)$/.test(w)) return to('form', 'form catat');
  if (/^(form |catat )?manual$/.test(w)) return to('manual', 'catat manual');
  if (/^(scan|foto|pindai)( struk)?$|^struk$/.test(w)) return to('scan', 'foto struk');
  if (/^(impor|import)( mutasi)?$/.test(w)) return to('import', 'impor mutasi');
  const wal = lex.wallets.find((x) => x.re.test(' ' + w.replace(/^(dompet|rekening|saldo)\s+/, '') + ' ') || x.re.test(' ' + w + ' '));
  if (/^cocok(kan|in)? saldo/.test(w)) return to('recon', wal ? `cocokkan saldo ${wal.name}` : 'cocokkan saldo', wal?.id);
  if (wal && !/^(target|utang|hutang)/.test(w)) return to('wallet', `dompet ${wal.name}`, wal.id);
  if (/^(dompet|wallet|rekening|investasi|aset|portofolio|kekayaan)$/.test(w)) return to('tab', w === 'dompet' || w === 'wallet' || w === 'rekening' ? 'Dompet' : 'Dompet (investasi)', '2');
  if (/^(target|tabungan|celengan)\b/.test(w)) {
    const g = kit.goals.find((x) => hits(w, x.name));
    return g ? to('goal', `target ${g.name}`, g.id) : to('tab', 'Dompet (target tabungan)', '2');
  }
  if (/^(utang|hutang|pinjaman|piutang|cicilan)\b/.test(w)) {
    const d = kit.debts.find((x) => hits(w, x.name));
    return d ? to('debt', `${d.kind === 'utang' ? 'utang' : 'piutang'} ${d.name}`, d.id) : to('tab', 'Dompet (utang & piutang)', '2');
  }
  const g = kit.goals.find((x) => hits(w, x.name)); if (g) return to('goal', `target ${g.name}`, g.id);
  const d = kit.debts.find((x) => hits(w, x.name)); if (d) return to('debt', `${d.kind === 'utang' ? 'utang' : 'piutang'} ${d.name}`, d.id);
  const a = assetsIn(w, kit.assets); if (a.named && a.list.length === 1) return to('asset', a.list[0].name, a.list[0].id);
  return { kind: 'chat', text: `Aku belum tahu layar “${cw}”. Yang bisa kubuka: ${OPENABLE}.`, next: [{ label: 'Buka anggaran', ask: 'buka anggaran' }, { label: 'Buka rekap', ask: 'buka rekap' }] };
}
