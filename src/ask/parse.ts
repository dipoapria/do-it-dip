// Dwit's understanding of a question: a cleaned sentence → a Query (what is asked, about what, over which period,
// with which filters), how sure Dwit is, and other readings to offer. Pure: no storage or UI.
import { norm, parseMoney, STOP, VERBS } from './text.ts';
import { readTime, type Span, type TimeCtx } from './when.ts';
import { catTarget, resolve, type Lex, type Unit } from './lexicon.ts';
import { readSides } from './shops.ts';
import { applyTaught, asksTaughtList, readForget, readTeach, type Taught } from './teach.ts';
import { readRunway } from './runread.ts';
import { readWhatIf } from './whatread.ts';
import { readCommand } from './command.ts';
import { CATS } from '../model.ts';

export type Intent =
  | 'last' | 'first' | 'sum' | 'count' | 'avg' | 'list' | 'dates' | 'profile' | 'price' | 'compare' | 'shops' | 'rank' | 'pattern' | 'wallet' | 'invest' | 'plan' | 'runway' | 'why' | 'whatif' | 'tip' | 'tipcfg' | 'budsug' | 'cmd' | 'teach' | 'forget' | 'taught'
  | 'hello' | 'thanks' | 'help' | 'who' | 'nick' | 'soon' | 'unknown';
export type Flow = 'out' | 'in';

export interface Query {
  intent: Intent;
  /** Subject: every unit must hold (AND). Empty = everything. */
  units: Unit[];
  /** Periods in the order said; the first one filters. */
  spans: Span[];
  flow?: Flow;
  wallets: string[];
  min?: number; max?: number;
  /** Book id, or 'all'. */
  book: string;
  /** For averages: per day / week / month / transaction. */
  per?: 'day' | 'week' | 'month' | 'tx';
  /** The verb the person used ("makan", "beli", "isi"), echoed in the answer. */
  verb?: string;
  /** The nickname, for "panggil aku …". */
  nick?: string;
  /** What 'soon' stands for (a kind of question coming in a later stage). */
  soon?: string;
  /** Price questions: the price now (or in a period), up or down, cheapest / dearest, the average, what went up. */
  price?: 'now' | 'compare' | 'cheap' | 'dear' | 'avg' | 'risers';
  /** Shops, sellers or services compared ("indomaret atau alfamart"), and a destination said once ("ke kantor"). */
  sides?: { label: string; units: Unit[] }[];
  dest?: string;
  /** Rankings: most spent (by category), biggest transactions, most often; smallest first; how many. */
  rank?: 'cat' | 'tx' | 'freq'; rankAsc?: boolean; rankN?: number;
  /** Patterns: weekday, time of day, part of the month, around payday. */
  pattern?: 'weekday' | 'tod' | 'month' | 'payday';
  /** Wallets: balance (now or on a past day), one wallet's money in and out, spending per wallet, admin fees,
   *  transfers between own wallets, the balance check; wlast = "kapan terakhir …". */
  wmode?: 'balance' | 'flow' | 'rank' | 'fees' | 'transfers' | 'recon'; wlast?: boolean;
  /** Investments: value, gain, income, maturity, last buys/sells, buy-or-sell (information only), net worth. */
  imode?: 'value' | 'gain' | 'income' | 'maturity' | 'trades' | 'advice' | 'networth';
  /** Budgets (one category or all), savings goals, debts and money lent, the instalment ratio. */
  pmode?: 'budget' | 'budgets' | 'goal' | 'debt' | 'dsr';
  /** Teaching: what is taught ("kopken artinya kopi kenangan"), or the word to forget. */
  teach?: Omit<Taught, 'at'>; forget?: string;
  /** Runway: enough until payday / a date, how many days the money lasts, safe per day, a purchase, a new instalment,
   *  when payday is, a payday said; the end said (end of the month or a day), the price, what it is, the months. */
  rmode?: 'payday' | 'until' | 'days' | 'perday' | 'afford' | 'credit' | 'when' | 'setpay' | 'stretch';
  until?: 'eom' | number; cost?: number; costWhat?: string; tenor?: number; payDay?: number;
  /** "Kenapa": spending up or down (overall, one category, one thing), or a budget; which way was asked. */
  why?: 'spend' | 'budget' | 'where' | 'balance' | 'income' | 'worth' | 'invest'; whyDir?: 'up' | 'down';
  /** What-if: cut a habit (to so many times, stop, a part, a cheaper one, cooking instead), a price or income change. */
  wi?: { kind: 'cut' | 'stop' | 'part' | 'swap' | 'cook' | 'price' | 'income' | 'save' | 'debt'; freq?: { n: number; per: 'day' | 'week' | 'month' }; minus?: boolean; frac?: number; price?: number; pct?: number; abs?: number; by?: number; drop?: string; months?: number; cook?: number;
    /** Saving and debts: per month (or added to the pace), a lump sum now ('all' = pay it off), reached / paid off by (YYYY-MM), a horizon in months, interest per year. */
    amount?: number; add?: boolean; lump?: number | 'all'; until?: string; horizon?: number; rate?: number };
  /** A command: record (the text to parse), ask whether to record, open a screen (what was said; where it goes). */
  cmd?: { kind: 'record' | 'ask' | 'open' | 'later' | 'plan' | 'edit'; edit?: { op: 'del' | 'edit'; target: string; id?: string; field?: string; value?: string; all?: boolean }; plan?: { op: 'goalIn' | 'goalOut' | 'goalNew' | 'budgetSet' | 'budgetDel' | 'debtPay' | 'debtIn' | 'debtNew'; amount?: number; name?: string; rest?: string; wallet?: string; all?: boolean; kind?: string }; text?: string; what?: string; soft?: boolean; to?: string; id?: string; mk?: string; label?: string };
  /** "jangan sarankan kesehatan" (off) / "boleh sarankan sewa lagi" (on). */
  tipCfg?: { cat: string; on: boolean };
}
export interface Read {
  q: Query;
  /** 0..1: how sure Dwit is about this reading. */
  conf: number;
  unknown: string[];
  notes: string[];
  alts: { label: string; units: Unit[] }[];
  norm: string;
  /** For follow-up questions: the sentence without its time phrases (and book), the subject words as said, and
   *  whether the kind of question was said ("berapa kali") rather than guessed from what was left. */
  noTime?: string; subj?: string[]; cued?: boolean;
  /** The question as typed; a taught word that also means something in the notes (Dwit asks which). */
  raw?: string; clash?: Taught;
}
export interface Env extends TimeCtx {
  lex: Lex; book: string; books: string[]; assetCodes?: string[]; goalNames?: string[];
  /** Debts and money lent by name (for "bayar cicilan motor", "budi bayar 200rb"). */
  debtNames?: { name: string; kind: string }[];
  /** Words taught to Dwit, and which meaning to use for one that clashes with the notes. */
  taught?: Taught[]; taughtMode?: 'use' | 'own';
}

const BOOK_NAMES: Record<string, string> = { pribadi: 'pribadi', freelance: 'freelance', usaha: 'usaha', bisnis: 'usaha', keluarga: 'keluarga' };
/** Words that only say "money out / money in". */
const OUT_W = /\b(pengeluaran|keluar|habis|spend|boros|ngeluarin|dikeluarkan|terpakai|kepakai)\b/;
const IN_W = /\b(pemasukan|pendapatan|penghasilan|masuk|diterima|terima|nerima|dapat|dapet|didapat|cuan)\b/;

/** Cut what matched out of the text (keeps the rest for the subject). */
const cut = (t: string, m: RegExpMatchArray | null) => (m && m.index !== undefined ? t.slice(0, m.index) + ' ' + t.slice(m.index + m[0].length) : t);

export function readQuestion(text: string, env: Env): Read {
  const n = norm(text);
  const q: Query = { intent: 'unknown', units: [], spans: [], wallets: [], book: env.book };
  const r: Read = { q, conf: 0, unknown: [], notes: [], alts: [], norm: n, raw: text };
  if (!n) return r;

  // ---- conversation: nickname, greetings, thanks, who / what can you do
  const nk = n.match(/\b(?:panggil|sebut|manggil)(?:\s+saja)?\s+(?:saya|gue)\s+(?:dengan\s+)?(?:nama\s+)?(.+)$/) || n.match(/\bnama panggilan\s+(?:saya\s+)?(?:itu\s+|adalah\s+)?(.+)$/) || n.match(/\bsaya\s+(?:mau\s+|ingin\s+|pengen\s+)?dipanggil\s+(.+)$/);
  if (nk) {
    const nick = nk[1].replace(/\b(saja|ya|dong|deh|aja|yah|nih|sih|please|tolong|mulai sekarang|sekarang|seterusnya|terus)\b/g, ' ').replace(/[^a-z0-9 -]/g, ' ').replace(/\s+/g, ' ').trim();
    if (nick && nick.length <= 24) { q.intent = 'nick'; q.nick = nick.split(' ').map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' '); r.conf = 1; return r; }
  }
  // ---- teaching: "kopken artinya kopi kenangan", "lupakan kopken", "apa saja yang sudah kuajarkan"
  const tch = readTeach(text);
  if (tch) { q.intent = 'teach'; q.teach = tch; r.conf = 1; return r; }
  const fg = readForget(text);
  if (fg) { q.intent = 'forget'; q.forget = fg; r.conf = 1; return r; }
  if (asksTaughtList(text)) { q.intent = 'taught'; r.conf = 1; return r; }
  // which categories Dwit may suggest cutting: "jangan sarankan kesehatan", "boleh sarankan sewa lagi"
  const tc = n.match(/^(?:tolong |please )?(jangan|nggak usah|ga usah|gak usah|tidak usah|boleh|silakan|bisa)\s+(?:sarankan|saranin|nyaranin|menyarankan|suruh)\s+(?:kurangi |ngurangin |potong |motong |hemat )?(?:kategori |di |soal |untuk |buat )?(.+?)(?:\s+(?:lagi|ya|dong|aja|saja))*$/);
  if (tc) { const c = catTarget(tc[2]); if (c) { q.intent = 'tipcfg'; q.tipCfg = { cat: c.cat, on: !/^(jangan|nggak usah|ga usah|gak usah|tidak usah)$/.test(tc[1]) }; r.conf = 1; return r; } }
  // commands: "catat bakso 15rb", "bakso 15rb" (ask first), "buka anggaran" ("lihat …" / "ke …" only for a screen or wallet)
  const cmd = readCommand(text, n, env.debtNames || []);
  const SCREEN = /^(beranda|home|halaman utama|utama|rekap|ringkasan|laporan|statistik|lainnya|pengaturan|setelan|setting|settings|anggaran|budget|bujet|target|tabungan|utang|hutang|pinjaman|piutang|dompet|wallet|rekening|investasi|aset|portofolio|form|catat|manual|scan|struk|foto struk|impor|import|cocokkan saldo)\b/;
  if (cmd && (cmd.kind !== 'open' || !cmd.soft || SCREEN.test(cmd.what || '') || env.lex.wallets.some((w) => w.re.test(' ' + (cmd.what || '') + ' ') && (cmd.what || '').split(' ').length <= 3))) { q.intent = 'cmd'; q.cmd = cmd; r.conf = 1; return r; }
  if (/^(hai|hay|halo|hallo|helo|hello|hi|hey|hei|pagi|siang|sore|malam|selamat (pagi|siang|sore|malam)|assalamualaikum|assalamu alaikum|permisi|woi|oi|p|tes|test|dwit)( dwit)?$/.test(n)) { q.intent = 'hello'; r.conf = 1; return r; }
  if (/^(makasih|makasi|terima kasih|trims|thanks|thank you|thx|tq|ty|mantap|mantab|sip|siap|oke|ok|okay|okey|nice|keren|good|bagus|wow|wah|oh gitu|oh begitu|paham|noted)( banget| ya| dwit| sekali| deh)*$/.test(n)) { q.intent = 'thanks'; r.conf = 1; return r; }
  if (/\b(kamu bisa apa|bisa apa saja|bisa ngapain|bisa bantu apa|cara pakai|cara pakainya|bantuan|help|contoh pertanyaan|contoh soal|bisa ditanya apa|tanya apa saja)\b/.test(n)) { q.intent = 'help'; r.conf = 1; return r; }
  if (/^(siapa kamu|kamu siapa|kamu itu apa|kamu apa|siapa dwit|dwit itu apa|kenalan)\b/.test(n)) { q.intent = 'who'; r.conf = 1; return r; }

  let t = ' ' + n + ' ';
  // ---- book: "di buku usaha", "semua buku"
  const bm = t.match(/\b(?:di |dalam |pada )?buku (pribadi|freelance|usaha|bisnis|keluarga)\b/);
  if (bm) { const b = BOOK_NAMES[bm[1]]; q.book = env.books.includes(b) ? b : b; t = cut(t, bm); }
  const ba = t.match(/\b(?:di |dari )?(?:semua|seluruh) buku\b/);
  if (ba) { q.book = 'all'; t = cut(t, ba); }

  // ---- runway: "cukup nggak sampai gajian?", "kalau beli sepatu 500rb masih aman?", "kapan gajian?", "gajianku tanggal 28"
  const rw = readRunway(n);
  if (rw) { q.intent = 'runway'; Object.assign(q, rw); r.conf = 0.9; r.cued = true; return r; }
  // ---- what-if: "kalau ngopi cuma 2x seminggu", "kalau harga bensin naik 20%", "kalau gaji naik 10%" (the subject is read below)
  const wiQ = readWhatIf(n, env.today);

  // ---- periods
  const tm = readTime(t.trim(), env);
  r.noTime = tm.rest.replace(/\s+/g, ' ').trim();
  q.spans = tm.spans;
  t = ' ' + tm.rest + ' ';

  // ---- amount filters: "di atas 500rb", "kurang dari 50 ribu", "antara 100rb dan 200rb"
  const between = t.match(/\bantara\s+((?:rp\s*)?[\d.,]+\s*(?:ribu|juta|k)?)\s+(?:dan|sampai|-)\s+((?:rp\s*)?[\d.,]+\s*(?:ribu|juta|k)?)/);
  if (between) {
    const a = parseMoney(between[1]), b = parseMoney(between[2]);
    if (a && b) { q.min = Math.min(a.value, b.value); q.max = Math.max(a.value, b.value); t = cut(t, between); }
  }
  const lo = t.match(/\b(?:di atas|diatas|lebih dari|lebih besar dari|melebihi|minimal|minimum|min|paling sedikit|sedikitnya|>=?|mulai dari)\s+((?:rp\s*)?[\d.,]+(?:\s*(?:ribu|juta|k|miliar))?|[a-z]+(?: [a-z]+){0,4})/);
  if (lo) { const v = parseMoney(lo[1]); if (v) { q.min = v.value; t = cut(t, lo); } }
  const hi = t.match(/\b(?:di bawah|dibawah|kurang dari|lebih kecil dari|maksimal|maksimum|max|paling banyak|tidak lebih dari|<=?)\s+((?:rp\s*)?[\d.,]+(?:\s*(?:ribu|juta|k|miliar))?|[a-z]+(?: [a-z]+){0,4})/);
  if (hi) { const v = parseMoney(hi[1]); if (v) { q.max = v.value; t = cut(t, hi); } }

  // ---- wallets ("pakai gopay", "dari BSB")
  for (const w of env.lex.wallets) {
    const m = t.match(w.re);
    if (m) { q.wallets.push(w.id); t = cut(t, m); }
  }

  // ---- what is asked
  const s = t;
  const has = (re: RegExp) => re.test(s) || re.test(' ' + n + ' ');
  const ride = /\b(naik|turun) (gojek|grab|ojol|ojek|taksi|taxi|kereta|krl|mrt|lrt|bus|busway|transjakarta|pesawat|kapal|angkot|motor|mobil|maxim|gocar|goride|grabcar|grabbike|bentor|becak|travel|damri)\b/.test(s);
  const priceW = /\bharga(nya)?\b/.test(s);
  const upDown = !ride && /\b(naik|turun|naiknya|turunnya|kenaikan|penurunan)\b/.test(s);
  const cmpW = /\b(selisih|beda|dibanding|dibandingkan|bandingkan|banding|vs|versus|lebih mahal|lebih murah|lebih boros|lebih hemat)\b/.test(s);
  const spendW = /\b(boros|hemat|pengeluaran|pemasukan|pendapatan|penghasilan|habis|spend|keluar|gaji|gajian|saldo|tabungan)\b/.test(s);
  // "bulan ini lebih boros dari bulan lalu?": spending against spending (2b); "telur di indomaret atau alfamart?" (2c)
  const adviceW = /\b(cara|tips|saran|gimana biar|bagaimana biar|bagaimana supaya|biar|supaya|agar)\b/.test(s);
  const borosW = /\b(boros|hemat)\b/.test(s);
  const twoSpans = q.spans.filter((x) => x.unit !== 'wd' && x.unit !== 'all' && x.unit !== 'now').length >= 2;
  // wallets: "saldo gopay", "masuk keluar BSB", "dompet mana paling banyak keluar", "biaya admin", "top up", "cocokkan saldo"
  const walletW = /\b(dompet|rekening|e-?wallet|ewallet|bank)\b/.test(n);
  const runwayW = /\b(cukup|bertahan|tahan)\b/.test(n) && /\b(uang|saldo|duit|gajian|akhir bulan)\b/.test(n);
  const moneyNow = /\b(saldo|sisa uang|total uang|isi dompet|punya uang)\b/.test(n)
    || (/\b(uang|duit)\b/.test(n) && /\b(berapa|ada|tinggal|sisa|sekarang)\b/.test(n) && !/\b(habis|keluar|pengeluaran|masuk|pemasukan|buat|untuk|beli|bayar)\b/.test(n));
  let wm: Query['wmode'];
  if (/\b(cocok(kan|in)?|samakan|sesuaikan|rekonsiliasi) saldo\b|\bselisih saldo\b/.test(n)) wm = 'recon';
  else if (/\b(biaya admin|admin transfer|biaya transfer|biaya top ?up|potongan admin|fee transfer|kena admin)\b/.test(n) || (/\badmin\b/.test(n) && /\b(berapa|total|habis|paling|mana)\b/.test(n))) wm = 'fees';
  else if (/\b(masuk ?-? ?keluar|keluar ?-? ?masuk|arus|mutasi)\b/.test(n) && (q.wallets.length > 0 || walletW)) wm = 'flow';
  else if (/\b(top ?up|topup|isi saldo|pindah(in)? (uang|saldo)|transfer antar ?dompet)\b/.test(n) || (/\b(transfer|tf)\b/.test(n) && q.wallets.length > 0)) wm = 'transfers';
  else if (/\bdompet (mana|apa)\b|\b(dari|pakai|pake) (dompet|rekening|e-?wallet|bank) (mana|apa)\b|\b(dompet|rekening) (yang )?paling\b/.test(n)) wm = 'rank';
  else if (moneyNow && !runwayW) wm = 'balance';
  // plans: "sisa anggaran makan", "aman nggak bulan ini", "dana darurat kapan tercapai", "utang ke budi", "cicilanku aman"
  const goalHit = (env.goalNames || []).some((g) => { const ws = norm(g).split(' ').filter((w) => w.length >= 4); return ws.length > 0 && ws.some((w) => n.includes(w)); })
    && /\b(target|terkumpul|tercapai|kekumpul|persen|kurang|nabung|sisihkan|disisihkan)\b/.test(n);
  const payQ = /\b(kapan|terakhir|berapa kali)\b/.test(n) && /\bbayar\b/.test(n);
  let pm: Query['pmode'];
  if (/\b(rasio cicilan|dsr)\b/.test(n) || (/\bcicilan\b/.test(n) && /\b(aman|berat|persen|rasio|kebanyakan|kebesaran)\b/.test(n))) pm = 'dsr';
  else if (/\b(anggaran|budget|bujet|over budget|lewat batas|kebablasan|jebol)\b/.test(n) || /^(apakah )?(masih )?aman( tidak| kah)?( bulan ini)?$/.test(n) || /\baman (tidak|kah) bulan ini\b/.test(n)) pm = 'budget';
  else if ((/\b(target|nabung|menabung|celengan|dana darurat|sisihkan|disisihkan)\b/.test(n) || (/\btabungan\b/.test(n) && !q.wallets.length) || goalHit) && !payQ) pm = 'goal';
  else if (/\b(utang|hutang|piutang|pinjaman|pinjam|ngutang|minjem|cicilan|kredit|paylater|lunas|melunasi)\b/.test(n) && !payQ) pm = 'debt';
  // investments: "nilai investasiku", "BBCA untung berapa", "dividen tahun ini", "deposito jatuh tempo", "kekayaan bersih"
  const codeW = (env.assetCodes || []).some((c) => !!c && new RegExp(`\\b${c.toLowerCase().replace(/[^a-z0-9]/g, '')}\\b`).test(n));
  const invW = codeW || /\b(investasi|portofolio|portfolio|porto|saham|reksadana|reksa dana|emas|logam mulia|obligasi|sbn|ori|sbr|sukuk|deposito|kripto|crypto|bitcoin|btc|ethereum|dividen|kupon)\b/.test(n);
  let im: Query['imode'];
  if (/\b(kekayaan( bersih)?|net ?worth|harta( bersih)?|total aset|aset bersih)\b/.test(n)) im = 'networth';
  else if (invW) {
    const when = /\b(kapan|terakhir|berapa kali)\b/.test(n);
    if (/\b(bagus|layak|rekomendasi|saran|sebaiknya|mending|harus|perlu|prospek|worth)\b/.test(n) || (/\b(di)?(beli|jual|tambah|lepas|hold|tahan)\b.*\b(tidak|kah|sekarang|lagi|aja|saja)\b/.test(n) && !when)) im = 'advice';
    else if (when && /\b(di)?(beli|jual)\b/.test(n)) im = 'trades';
    else if (/\b(dividen|kupon|bunga|imbal hasil)\b/.test(n)) im = 'income';
    else if (/\b(jatuh tempo|cair|tenor|berakhir)\b/.test(n)) im = 'maturity';
    else if (/\b(untung|rugi|cuan|profit|loss|return|naik|turun)\b/.test(n)) im = 'gain';
    else im = 'value';
  }
  // "hari apa paling boros?", "jam berapa paling sering jajan?", "awal atau akhir bulan?", "habis gajian langsung boros?"
  const patW = /\b(hari apa|jam berapa|tanggal berapa|pola|kebiasaan|kebiasaanku)\b/.test(n)
    || /\b(awal|tengah|pertengahan|akhir) (bulan )?(atau|vs|apa|dan|sama) (awal|tengah|pertengahan|akhir)\b/.test(n)
    || (/\b(habis|abis|setelah|sesudah|sebelum) gajian\b/.test(n) && /\b(boros|hemat|langsung|biasanya|pola|kebiasaan|lebih)\b/.test(n))
    || /\b(pagi|siang|sore|malam) (atau|vs) (pagi|siang|sore|malam)\b/.test(n)
    || (/\b(weekend|akhir pekan|hari kerja|weekday)\b/.test(n) && /\b(boros|hemat|lebih|sering)\b/.test(n));
  // "paling boros buat apa?", "transaksi paling besar", "paling sering beli apa", "top 10"
  const rankW = /\b(paling (boros|banyak|besar|sering|jarang|sedikit|kecil)|terboros|terbesar|terbanyak|tersering|terkecil|top \d+|top|ranking|peringkat|urutan)\b/.test(s);
  // "gojek atau grab ke kantor": two named things side by side, even without "lebih murah"
  const bare = !/\b(kapan|berapa|total|habis|cari|tampilkan|terakhir|pertama|rata-rata|kali|apa saja|daftar)\b/.test(s);
  // "kenapa bulan ini boros?", "kok jajan banyak banget?", "kenapa anggaran makan jebol?" (money in, balance, net worth
  // and prices are other questions)
  const whyW = /\b(kenapa|mengapa|knp|napa|kok|penyebab(nya)?|sebab(nya)?|gara-gara apa|alasannya)\b|\bapa (yang )?(bikin|membuat|menyebabkan)\b/.test(n);
  const whyNot = /\b(saldo|ke ?mana|pemasukan|pendapatan|penghasilan|gaji|gajian|kekayaan|aset|investasi|portofolio|harga|harganya|biar|supaya|agar|gimana|bagaimana|cara|tips|saran)\b/.test(n);
  const whyBudget = /\b(anggaran|budget|bujet)\b/.test(n);
  const whySpend = /\b(boros|naik|banyak|besar|gede|bengkak|membengkak|mahal|tinggi|jebol|habis|abis|over|lewat|meningkat|bertambah|turun|hemat|irit|berkurang|sedikit|kecil|keluar|pengeluaran|pengeluaranku)\b/.test(n);
  // money: "uangku habis ke mana?", "kenapa saldoku tinggal segini?", "kenapa pemasukan turun?", "kenapa kekayaanku turun?",
  // "kenapa investasiku rugi?"
  // (on the sentence with and without its time words: "uang bulan lalu ke mana aja")
  const whereRe = (x: string) => /\b(uang|duit|gaji|gajian|gajiku|saldo)(ku| saya| aku)?( (habis|abis|larinya|lari|pergi|kepake|kepakai|dipakai|terpakai|keluar))? ke ?mana( aja| saja)?\b/.test(x)
    || /\bke ?mana (aja |saja )?(uang|duit|gaji)(ku| saya)?\b/.test(x) || /\b(gaji|gajiku|uangku|duitku|uang|duit)( saya)? (habis |abis )?(buat|untuk) apa (aja|saja)\b/.test(x);
  const whereQ = whereRe(n) || whereRe(s.replace(/\s+/g, ' ').trim());
  let mw: Query['why'];
  if (whereQ) mw = 'where';
  else if (whyW && /\b(kekayaan|kekayaanku|net ?worth|harta|aset bersih)\b/.test(n)) mw = 'worth';
  else if (whyW && invW && /\b(turun|rugi|minus|merah|anjlok|jeblok|jatuh|naik|untung|hijau|nyangkut)\b/.test(n)) mw = 'invest';
  else if (whyW && /\b(pemasukan|pemasukanku|pendapatan|pendapatanku|penghasilan|penghasilanku|gaji|gajiku)\b/.test(n) && /\b(turun|berkurang|sedikit|kecil|naik|bertambah|banyak|besar)\b/.test(n)) mw = 'income';
  else if (whyW && /\b(saldo|saldoku|uang|uangku|duit|duitku)\b/.test(n) && /\b(tinggal|sisa|segini|segitu|sedikit|dikit|tipis|menipis|kurang|kecil|turun|berkurang|habis|abis|minus)\b/.test(n)) mw = 'balance';
  // saving tips: "gimana biar hemat?", "tips ngurangin ngopi", "saran hemat dong" (payday and budgets come in 5d-2)
  const tipQ = /\b(gimana|bagaimana|cara|tips|tip|saran|sarannya|ide|kasih ide|bantu)\b/.test(n) && /\b(hemat|irit|berhemat|ngurangin|mengurangi|kurangi|nggak boros|tidak boros|ga boros|gak boros|engga boros)\b/.test(n) && !/\b(gajian|akhir bulan|anggaran|budget|bujet)\b/.test(n);
  // suggested budgets: "buatin saran anggaran", "anggaran makan sebaiknya berapa"
  const budSug = /\b(anggaran|budget|bujet)\b/.test(n) && /\b(saran|sarankan|sarannya|buatin|buatkan|bikin|bikinin|rekomendasi|ideal|idealnya|sebaiknya|seharusnya|harusnya|cocoknya|pantasnya|enaknya|wajarnya)\b/.test(n) && !/\b(kenapa|mengapa|kok|sisa|jebol|lewat)\b/.test(n);
  if (wiQ) { q.intent = 'whatif'; q.wi = wiQ; }
  else if (budSug) q.intent = 'budsug';
  else if (tipQ) q.intent = 'tip';
  else if (mw) { q.intent = 'why'; q.why = mw; q.whyDir = /\b(naik|bertambah|banyak|besar|untung|hijau)\b/.test(n) && !/\b(turun|berkurang|rugi|minus)\b/.test(n) ? 'up' : 'down'; }
  else if (whyW && !whyNot && (whySpend || whyBudget)) { q.intent = 'why'; q.why = whyBudget ? 'budget' : 'spend'; q.whyDir = /\b(turun|hemat|irit|berkurang|sedikit|kecil)\b/.test(n) && !/\b(boros|naik|banyak|bengkak|jebol)\b/.test(n) ? 'down' : 'up'; }
  else if (wm) { q.intent = 'wallet'; q.wmode = wm; q.wlast = /\b(kapan|terakhir)\b/.test(n); }
  else if (im) { q.intent = 'invest'; q.imode = im; }
  else if (pm) { q.intent = 'plan'; q.pmode = pm; }
  else if (runwayW) { q.intent = 'runway'; q.rmode = 'payday'; }
  else if (patW && !/\b(tren|trend|grafik|perkembangan)\b/.test(n)) {
    q.intent = 'pattern';
    q.pattern = /\bgajian\b/.test(n) ? 'payday' : /\b(jam berapa|jam|pagi|siang|sore|malam)\b/.test(n) && !/\bhari apa\b/.test(n) ? 'tod' : /\b(tanggal berapa|awal|tengah|pertengahan|akhir) ?(bulan)?\b/.test(n) && !/\b(hari apa|akhir pekan)\b/.test(n) ? 'month' : 'weekday';
  }
  else if (rankW) {
    q.intent = 'rank';
    q.rank = /\b(sering|tersering|jarang)\b/.test(s) ? 'freq' : /\b(transaksi|pembelian|belanjaan)\b/.test(s) ? 'tx' : 'cat';
    q.rankAsc = /\b(jarang|sedikit|kecil|terkecil)\b/.test(s);
    const tn = s.match(/\btop (\d+)\b/);
    q.rankN = tn ? Math.min(50, Number(tn[1])) : /\b(semua|seluruh|semuanya)\b/.test(n) ? 50 : 5;
  }
  else if (!q.spans.length && (/\b(vs|versus)\b/.test(s) || (/\batau\b/.test(s) && (upDown || cmpW || borosW || /\b(mana|lebih)\b/.test(s) || bare)))) q.intent = 'shops';
  else if (!priceW && !adviceW && (((upDown || cmpW) && (spendW || twoSpans)) || borosW)) q.intent = 'compare';
  else if (upDown || cmpW) { q.intent = 'price'; q.price = 'compare'; }
  else if (/^(kenapa|mengapa|kok|kok bisa|kenapa ya|kenapa bisa|kok gitu|penyebabnya apa|apa penyebabnya)( (ya|sih|tuh|bisa|gitu|begitu))*$/.test(n)) { q.intent = 'soon'; q.soon = 'whybare'; }
  else if (/\b(kenapa|mengapa|kok bisa|penyebab|sebabnya|gimana biar|bagaimana biar|bagaimana supaya|cara hemat|tips|saran|hemat)\b/.test(s)) { q.intent = 'soon'; q.soon = 'why'; }
  else if (/\b(paling murah|paling mahal|termurah|termahal)\b/.test(s)) { q.intent = 'price'; q.price = /murah/.test(s) ? 'cheap' : 'dear'; }
  else if (/\b(paling (besar|banyak|boros|sering|mahal|murah|kecil|jarang)|terbesar|terbanyak|termahal|termurah|tersering|top \d|top|ranking|peringkat|urutan)\b/.test(s)) { q.intent = 'soon'; q.soon = 'rank'; }
  else if (/\b(anggaran|budget|target|tabungan|utang|hutang|piutang|pinjaman|cicilan saya)\b/.test(s) && !/\b(beli|bayar)\b/.test(s)) { q.intent = 'soon'; q.soon = 'money'; }
  else if (/\b(hari apa|jam berapa|pola|kebiasaan|tren|trend|grafik|perkembangan)\b/.test(s)) { q.intent = 'soon'; q.soon = 'pattern'; }
  else if (/\b(berapa kali|berapa sering|seberapa sering|seberapa banyak kali|frekuensi|jumlah transaksi|berapa transaksi|banyaknya transaksi|sering tidak|sering nggak)\b/.test(s)) q.intent = 'count';
  else if (/\brata-rata\b/.test(s) && priceW) { q.intent = 'price'; q.price = 'avg'; }
  else if (/\b(rata-rata|biasanya (habis|keluar|berapa|segini))\b/.test(s)) q.intent = 'avg';
  else if (priceW) { q.intent = 'price'; q.price = 'now'; }
  else if (/\b(kapan saja|tanggal berapa saja|hari apa saja|kapan aja)\b/.test(s)) q.intent = 'dates';
  else if (/\b(pertama kali|pertama|paling awal|awal mula|sejak kapan|mulai kapan)\b/.test(s)) q.intent = 'first';
  else if (/\b(terakhir|terbaru|paling baru|paling akhir)\b/.test(s) || /\bkapan\b/.test(s)) q.intent = 'last';
  else if (/\b(beli|bayar|makan|minum|belanja|jajan|pesan|order) apa\b|\bapa (saja|aja) yang\b|\bngapain (saja|aja)\b/.test(s)) q.intent = 'list';
  else if (/\b(berapa|total|jumlah|habis|keluar|pengeluaran|pemasukan|pendapatan|penghasilan|spend|ngeluarin|nyampe|sampai berapa)\b/.test(s)) q.intent = 'sum';
  else if (/\b(cari|tampilkan|tunjukkan|lihat|daftar|list|rincian|riwayat|history|histori|apa saja|mana saja|transaksi|catatan)\b/.test(s)) q.intent = 'list';
  else if (/\bharga\b/.test(s)) q.intent = 'list';
  void has;

  // ---- money in / out
  if (IN_W.test(s)) q.flow = 'in';
  else if (OUT_W.test(s)) q.flow = 'out';

  // ---- averages: per day / week / month
  if (q.intent === 'avg' || q.intent === 'sum') {
    const pm = s.match(/\b(?:per|tiap|setiap|se)\s?(hari|minggu|bulan|transaksi|kali)\b|\b(sehari|seminggu|sebulan|harian|mingguan|bulanan)\b/);
    if (pm) {
      t = cut(t, pm);
      const w = pm[1] || pm[2];
      q.per = /hari|harian/.test(w) ? 'day' : /minggu/.test(w) ? 'week' : /bulan/.test(w) ? 'month' : 'tx';
      if (q.intent === 'sum') q.intent = 'avg';
    }
  }

  // ---- subject: what is left after question words, fillers, flows, periods and filters
  const raw = t;
  if (q.intent === 'whatif') {
    // a cheaper one: the habit is what comes before "ganti", else the first word after it ("ganti kopi sachet 5rb" → kopi)
    if (q.wi?.kind === 'swap') t = /\S/.test(t.split(/\b(?:ganti|diganti|pindah)\b/)[0].replace(/\b(kalau|kalo|klo|kl|andai|andaikan|seandainya|misal|misalnya|jika|umpama|gimana|bagaimana)\b/g, '')) ? t.split(/\b(?:ganti|diganti|pindah)\b/)[0] : t.replace(/^.*?\b(?:ganti|diganti|pindah)\s+(?:ke |jadi |dengan )?(\S+).*$/, ' $1 ');
    t = t.replace(/\b(?:untuk|buat|ke) (?:target|tabungan)\b.*$/, ' ').replace(/%/g, ' ').replace(/\b[\d.,]+\s*(?:x|kali|persen|rb|ribu|k|jt|juta)?\b/g, ' ').replace(/\b(kalau|kalo|klo|kl|andai|andaikan|seandainya|misal|misalnya|jika|umpama|gimana|bagaimana|cuma|hanya|cukup|maksimal|maks|berhenti|stop|setop|nggak|gak|ga|tidak|tak|enggak|tanpa|libur|puasa|kurangi|kurangin|dikurangi|ngurangin|mengurangi|ganti|diganti|pindah|jadi|menjadi|dengan|sekali|kali|seminggu|sebulan|sehari|setahun|per|tiap|setiap|minggu|bulan|hari|tahun|harga|harganya|naik|turun|mahal|murah|persen|hemat|berapa|dapat|dapet|masak|sendiri|biaya|daripada|setengah|separuh|separo|sepertiga|seperempat|satu|dua|tiga|empat|lima|enam|tujuh|lagi|aja|saja|sih|ya|dong|untuk|target|uangku|aku|saya|ku)\b/g, ' ');
  }
  if (q.intent === 'budsug') t = t.replace(/\b(anggaran|budget|bujet|saran|sarankan|sarannya|buatin|buatkan|bikin|bikinin|rekomendasi|ideal|idealnya|sebaiknya|seharusnya|harusnya|cocoknya|pantasnya|enaknya|wajarnya|berapa|bulanan|tiap|setiap|per|bulan|dong|ya|aku|saya|ku|yang|untuk|buat)\b/g, ' ');
  if (q.intent === 'tip') t = t.replace(/\b(gimana|bagaimana|cara|tips|tip|saran|sarannya|ide|kasih|bantu|biar|supaya|agar|hemat|irit|berhemat|ngurangin|mengurangi|kurangi|nggak|tidak|ga|gak|engga|boros|dong|sih|ya|nih|aku|saya|dwit|buat|untuk|yang|lebih|bisa|mau)\b/g, ' ');
  if (q.intent === 'why') t = t.replace(/\b(kenapa|mengapa|knp|napa|kok|penyebab|penyebabnya|sebab|sebabnya|gara-gara|alasannya|bikin|membuat|menyebabkan|boros|naik|banyak|besar|gede|bengkak|membengkak|mahal|tinggi|jebol|habis|abis|over|lewat|meningkat|bertambah|turun|hemat|irit|berkurang|sedikit|kecil|cepat|banget|sekali|bgt|lebih|anggaran|budget|bujet|dari|dibanding|dibandingkan|daripada|biasanya|segini|gini|begini|terus|sih|ya|nih|tuh|aku|saya|ku|bisa)\b/g, ' ');
  if (q.intent === 'plan') t = t.replace(/\b(anggaran|budget|bujet|sisa|aman|tidak|masih|lewat|batas|kebablasan|jebol|over|target|tabungan|nabung|menabung|celengan|dana|darurat|sisihkan|disisihkan|utang|hutang|piutang|pinjaman|pinjam|ngutang|cicilan|kredit|paylater|lunas|melunasi|rasio|tercapai|terkumpul|persen|kurang|habis|kah)\b/g, ' ');
  if (q.intent === 'rank' || q.intent === 'pattern') t = t.replace(/\b(paling|boros|banyak|besar|sering|jarang|sedikit|kecil|terboros|terbesar|terbanyak|tersering|terkecil|top|ranking|peringkat|urutan|buat|untuk|hari|jam|tanggal|pola|kebiasaan|kebiasaanku|awal|tengah|pertengahan|akhir|bulan|gajian|habis|abis|setelah|sesudah|sebelum|langsung|pagi|siang|sore|malam|weekend|pekan|kerja|weekday|transaksi|pembelian|belanjaan|semua|seluruh|semuanya|lebih|hemat|dari|mana|kategori|kategorinya|subkategori)\b/g, ' ');
  if (q.intent === 'price' || q.intent === 'compare' || q.intent === 'shops') t = t.replace(/\b(boros|hemat|daripada|naik|turun|naiknya|turunnya|kenaikan|penurunan|selisih|beda|dibanding|dibandingkan|bandingkan|banding|vs|versus|mahal|murah|termahal|termurah|persen|berubah|perubahan|harga|harganya|lebih|jadi|berubahnya)\b/g, ' ');
  const words = t.replace(/\b(sehari|seminggu|sebulan|harian|mingguan|bulanan|per|kali|biasanya|paling|apa|saja|kapan)\b/g, ' ')
    .split(' ').filter((w) => w && !STOP.has(w) && !OUT_W.test(w) && !IN_W.test(w) && !/^[\d.,]+$/.test(w) && !/^(dan|atau|vs)$/.test(w));
  const verbs = words.filter((w) => VERBS.has(w));
  const content = words.filter((w) => !VERBS.has(w));
  q.verb = verbs[0];
  let subj = content;
  // only a verb left: the verb is the subject when it names one ("jajan", "belanja", "makan", "nonton", "ngopi")
  if (!subj.length && verbs.length) { subj = verbs.filter((v) => /^(jajan|belanja|makan|nonton|ngopi|langganan|minum|servis)$/.test(v)); if (subj.length) q.verb = undefined; }
  // "berapa kali ke indomaret": a place you go to
  if (!q.verb && subj.length && new RegExp(`\\bke ${subj[0]}\\b`).test(n)) q.verb = 'ke';
  r.subj = subj.slice();
  // taught words first ("kopken" → kopi kenangan, "minimarket" → indomaret or alfamart)
  let taughtUnits: Unit[] = [];
  if (subj.length && env.taught?.length) {
    const at = applyTaught(subj, env.taught, env.lex, env.taughtMode);
    taughtUnits = at.units; subj = at.rest; if (at.clash) r.clash = at.clash;
  }
  if (subj.length) {
    const res = resolve(subj, env.lex);
    q.units = res.units; r.unknown = res.unknown; r.notes.push(...res.notes); r.alts = res.alts;
  }
  if (taughtUnits.length) q.units = [...taughtUnits, ...q.units];
  const u0 = q.units[0];
  if (q.verb && q.units.length === 1 && u0.k === 'w' && u0.any.length === 1) {
    const ph = q.verb + ' ' + u0.any[0], dfp = env.lex.df.get(ph) || 0, dfw = env.lex.df.get(u0.any[0]) || 0;
    if (dfp >= 1 && dfp >= 0.8 * dfw) { q.units = [{ k: 'w', any: [ph], label: ph }]; q.verb = undefined; }
  }
  // prices without a product: what went up ("harga apa saja yang naik?"); the rest waits for later stages
  if (q.intent === 'price') {
    q.verb = undefined;
    if (!q.units.length) {
      if (q.price === 'compare') q.price = 'risers';
      else if (q.price === 'cheap' || q.price === 'dear') { q.intent = 'rank'; q.rank = 'tx'; q.rankAsc = q.price === 'cheap'; q.rankN = 5; q.price = undefined; }
      else { q.intent = 'list'; q.price = undefined; }
    }
  }
  // "kapan terakhir gajian": gajian names income; money words do not flip it
  if (q.units.some((u) => u.k === 'cat' && (u.cat === 'gaji' || u.cat === 'bonus'))) q.flow = 'in';

  // ---- fall-backs
  r.cued = q.intent !== 'unknown';
  if (q.intent === 'unknown') {
    if (q.units.length) q.intent = 'profile';
    else if (q.spans.length || q.flow || q.wallets.length || q.min || q.max) q.intent = q.min || q.max ? 'list' : 'sum';
  }
  if ((q.min || q.max) && (q.intent === 'sum' || q.intent === 'profile') && !/\b(berapa|total|jumlah)\b/.test(s)) q.intent = 'list';

  // wallet questions name wallets, not things bought
  if (q.intent === 'wallet' || q.intent === 'invest') { q.units = []; r.unknown = []; r.alts = []; r.notes = []; }
  // what-if: an income change has no subject; a goal named ("untuk target liburan") is picked by name later
  if (q.intent === 'whatif') { if (q.wi && ['income', 'save', 'debt'].includes(q.wi.kind)) { q.units = []; r.unknown = []; } r.unknown = r.unknown.filter((w) => !(env.goalNames || []).some((g) => norm(g).includes(w))); r.alts = []; }
  // money questions are about the wallets, not things bought (income keeps a source: "kenapa gaji turun")
  if (q.intent === 'why' && q.why && !['spend', 'budget'].includes(q.why)) {
    q.units = q.why === 'income' ? q.units.filter((u) => u.k !== 'w' && !!CATS[u.cat]?.inc) : [];
    r.unknown = []; r.alts = []; r.notes = [];
  }
  // suggested budgets: categories only
  if (q.intent === 'budsug') { q.units = q.units.filter((u) => u.k !== 'w'); r.unknown = []; r.alts = []; r.notes = []; }
  // "kenapa anggaran …": a category (or the worst budget)
  if (q.intent === 'why' && q.why === 'budget') { q.units = q.units.filter((u) => u.k !== 'w'); r.unknown = []; r.alts = []; r.notes = []; }
  // a budget is about a category (or all of them); goals and debts are picked by their names later
  if (q.intent === 'plan') {
    q.units = q.pmode === 'budget' ? q.units.filter((u) => u.k !== 'w') : [];
    if (q.pmode === 'budget' && !q.units.length) q.pmode = 'budgets';
    r.unknown = []; r.alts = []; r.notes = [];
  }
  // ---- shops, sellers or services side by side
  if (q.intent === 'shops') readSides(q, r, raw, env.lex);

  // ---- how sure
  let c = q.intent === 'unknown' ? 0.1 : 0.6;
  if (q.units.length) c += 0.25;
  if (q.spans.length || q.flow || q.wallets.length) c += 0.1;
  c -= 0.3 * r.unknown.length;
  if (r.unknown.length && !q.units.length) c = Math.min(c, 0.25);
  r.conf = Math.max(0, Math.min(1, c));
  return r;
}
