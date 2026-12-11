// Data model, default categories and default wallets for Do it Dip.

export type TxType = 'in' | 'out' | 'tf';
/** 'Sekuritas' = cash kept at a securities company (RDN): investment money, shown under Investasi, not in daily totals. */
export type WalletGroup = 'Bank' | 'E-wallet' | 'Tunai' | 'Sekuritas';

export interface Tx {
  id: string;
  date: string;            // YYYY-MM-DD (local date)
  type: TxType;
  cat: string | null;      // null for transfers
  sub: string | null;
  amount: number;          // always positive, whole rupiah
  wallet: string;          // source wallet (or receiving wallet for income)
  to: string | null;       // destination wallet for transfers
  note: string;
  book: string;            // 'pribadi' now; 'freelance' / 'usaha' / 'keluarga' later
  /** Id of the recurring rule that created it, if any. */
  rec?: string;
  /** A fixed expense (rent, instalment): paid no matter what, so left out of "most spent" views. */
  fixed?: boolean;
  /** Debt (utang/piutang) this transaction belongs to; debtInit marks the opening loan itself. */
  debt?: string;
  debtInit?: boolean;
  /** Investment asset this transaction belongs to, with the units bought/sold and the price per unit. */
  inv?: string;
  units?: number;
  unitPrice?: number;
  /** Interest / coupon: the scheduled payment date it stands for; est = recorded automatically from the estimate. */
  due?: string;
  est?: boolean;
  /** Products read from a receipt photo (name, line price, quantity). */
  items?: { name: string; amount: number; qty?: number; unit?: string }[];
  /** This expense is the admin fee of that transfer (shown together with it, edited and deleted with it). */
  feeOf?: string;
  /** A balance adjustment from the balance check ("Selisih saldo"): counted in totals, left out of "most spent" views. */
  adj?: boolean;
  /** Shared bill: this is my part of `total`, paid by `n` people. */
  split?: { total: number; n: number };
  /** Sent by my partner from their shared bill (their name). */
  from?: string;
  /** Part of a receipt split by category: the parts share this id (shown together as one receipt). */
  rcpt?: string;
  /** The receipt's title, shown on its one row ("Belanja Indomaret · 5 produk"). */
  rcptName?: string;
  createdAt: number;
  updatedAt: number;
}

export interface Wallet {
  id: string;
  name: string;
  short: string;           // 2–3 letters shown on the card
  group: WalletGroup;
  color: string;
  no?: string;             // last 4 digits (banks)
  init: number;            // opening balance
  order: number;
  aliases: string[];       // words the sentence parser recognises for this wallet
  book: string;
}

export interface Settings {
  name: string;
  onboarded: boolean;
  theme: 'system' | 'light' | 'dark';
  lpLearned: boolean;
  /** PIN lock: only a salted PBKDF2 hash is stored, never the PIN itself. */
  pinHash: string;
  pinSalt: string;
  pinLen: number;
  /** WebAuthn credential id (base64) for Face ID / Touch ID unlock on this device, or ''. */
  bioId: string;
  /** Lock again after the app was in the background this many seconds. */
  lockAfter: number;
  /** Online backup: signed-in email ('' = not connected), server time of the last copy this device has, unsent changes. */
  cloudEmail: string;
  cloudLastSync: string;
  cloudDirty: boolean;
  /** Monthly spending limit per expense category (rupiah); missing or 0 = no limit. */
  budgets: Record<string, number>;
  /** Budgets of the other books, by book id. */
  bookBudgets: Record<string, Record<string, number>>;
  /** Books in use (pribadi always), and the one shown on this device. */
  books: string[];
  curBook: string;
  /** How receipt photos are read on this device: Gemini via the cloud, or on-device OCR. */
  receiptMode: 'ai' | 'ocr';
  /** Show the daily bar chart in Rekap (the calendar is shown either way). */
  showBars: boolean;
  /** Note phrases remembered as fixed expenses ("sewa kos"): new expenses matching one are marked fixed. */
  fixedKeys: string[];
  /** Investment types shown in the portfolio (others are hidden, not deleted). */
  investTypes: string[];
  /** The user's changes to categories and subcategories (see applyCatEdits). */
  catEdits: Record<string, CatEdit>;
  /** Where a removed, renamed or moved subcategory went ("makan|Makan siang" → "makan|Makan"); built-in words follow it. */
  subMap: Record<string, string>;
  /** Built-in words the user took out of a subcategory. */
  kwOff: string[];
  /** Transactions saved from this moment on teach the category guess (older ones were guessed by the word list). */
  histFrom: number;
  /** Admin fee remembered per transfer route ("bsb>spay" → 2500), filled in by itself next time. */
  feeRoutes: Record<string, number>;
  /** Balance check: the last check per wallet, every check made, the week skipped, the last full check, finished weeks. */
  recon: Record<string, { at: number; real: number; gap: number }>;
  reconLog: { at: number; wallet: string; app: number; real: number; gap: number; kind: 'same' | 'adj' | 'found' | 'fix' }[];
  /** Deleted wallets whose transactions were kept: id → its name and colour. */
  goneWallets: Record<string, { name: string; color: string }>;
  reconSkip: string;
  reconAll: number;
  reconWeeks: string[];
  /** The linked partner account (from the cloud), parts of shared bills waiting to be sent, inbox items handled here. */
  partner: { id: string; name: string; email: string; link: string } | null;
  outbox: { id: string; to: string; payload: unknown }[];
  inboxDone: string[];
  /** The wallet-card "pull down to peek" tip was used once (then it is no longer shown). */
  peekLearned: boolean;
  /** AI share analyses by ticker (synced, so the laptop can read them too) and the plain-language switch (this device). */
  stockAI: Record<string, unknown>;
  anlSimple: boolean;
  /** Dwit, the assistant: what it calls the person (synced), compact answers, where its button sits, and whether it
   *  already asked for a nickname (these three stay on this device). */
  dwNick: string;
  /** What the person taught Dwit (synced): another word, a category, or a group; corrections are saved here too. */
  /** Net worth saved each month (synced; overwritten each time the app opens, so the last one ≈ month end), by month. */
  nwSnap: Record<string, { d: string; cash: number; rdn: number; inv: number; recv: number; owed: number; a: Record<string, number> }>;
  /** Categories Dwit must not suggest cutting (synced), and tips marked "Sudah tahu" by key → day (this device). */
  dwNoTip: string[];
  dwTipSeen: Record<string, string>;
  /** The payday the person told Dwit (synced): 1–31, 31 = the end of the month; 0 = not said. */
  dwPayday: number;
  dwTaught: { word: string; kind: 'alias' | 'cat' | 'group' | 'q'; to: string[]; cat?: string; sub?: string; src?: 'ajar' | 'koreksi' | 'ai'; learned?: boolean; at: number }[];
  dwCompact: boolean;
  dwPos: { s: 'l' | 'r'; y: number } | null;
  /** Dwit on the laptop (this device): the face's place, the panel's width and whether it was left open. */
  dwDeskPos: { s: 'l' | 'r'; y: number } | null; dwDeskW: number; dwDeskOpen: boolean;
  /** Insights when Dwit opens: switched off (synced); hidden with "Sudah tahu" and already shown, by key → signature (this device). */
  dwInsOff: boolean; dwInsNo: Record<string, string>; dwInsShown: Record<string, string>;
  dwAsked: boolean;
}

export const DEFAULT_SETTINGS: Settings = { name: '', onboarded: false, theme: 'system', lpLearned: false, pinHash: '', pinSalt: '', pinLen: 4, bioId: '', lockAfter: 60, cloudEmail: '', cloudLastSync: '', cloudDirty: false, budgets: {}, bookBudgets: {}, books: ['pribadi'], curBook: 'pribadi', receiptMode: 'ai', investTypes: ['saham', 'reksadana', 'obligasi', 'emas', 'deposito', 'kripto'], catEdits: {}, showBars: false, fixedKeys: [], subMap: {}, kwOff: [], histFrom: 0, feeRoutes: {}, recon: {}, reconLog: [], reconSkip: '', reconAll: 0, reconWeeks: [], partner: null, outbox: [], inboxDone: [], peekLearned: false, stockAI: {}, anlSimple: false, dwNick: '', dwTaught: [], dwPayday: 0, nwSnap: {}, dwNoTip: [], dwTipSeen: {}, dwCompact: false, dwPos: null, dwDeskPos: null, dwDeskW: 0, dwDeskOpen: false, goneWallets: {}, dwInsOff: false, dwInsNo: {}, dwInsShown: {}, dwAsked: false };

import { DICT, DICT_INCOME } from './dict.ts';

export interface Category { n: string; c: string; i: string; subs: string[]; inc?: boolean; /** only offered in this book */ book?: string; /** not offered in pickers (old transactions keep showing it) */ hidden?: boolean; /** made by the user */ custom?: boolean; /** used by the app itself (balance check), never offered in pickers or the category list */ system?: boolean }
/** A user's change to a built-in category, or a whole category of their own (custom: true). */
export interface CatEdit { n?: string; c?: string; i?: string; subs?: string[]; hidden?: boolean; inc?: boolean; custom?: boolean }

export const CATS: Record<string, Category> = {
  makan: { n: 'Makan & Minum', c: '#FF7A45', i: 'utensils', subs: ['Makan', 'Kopi & minuman', 'Pesan antar', 'Jajan'] },
  transport: { n: 'Transportasi', c: '#3D8BFF', i: 'fuel', subs: ['Bensin', 'Parkir', 'Ojek online', 'Tol & tiket', 'Servis'] },
  belanja: { n: 'Belanja', c: '#E04BB5', i: 'shopping-bag', subs: ['Kebutuhan harian', 'Belanja online', 'Pakaian', 'Perawatan diri'] },
  rumah: { n: 'Tempat tinggal', c: '#0EA5A4', i: 'house', subs: ['Sewa & kos', 'Cicilan rumah', 'Perabot', 'Perbaikan rumah', 'Iuran lingkungan'] },
  tagihan: { n: 'Tagihan', c: '#F0A010', i: 'zap', subs: ['Listrik', 'Internet & pulsa', 'Air', 'Cicilan & paylater'] },
  hiburan: { n: 'Hiburan', c: '#8B5CF6', i: 'clapperboard', subs: ['Nonton', 'Langganan', 'Jalan-jalan'] },
  kesehatan: { n: 'Kesehatan', c: '#F43F5E', i: 'heart-pulse', subs: ['Obat', 'Dokter'] },
  pendidikan: { n: 'Pendidikan', c: '#14B8A6', i: 'graduation-cap', subs: ['Buku', 'Kursus'] },
  keluarga: { n: 'Keluarga', c: '#EC4899', i: 'users', subs: ['Orang tua', 'Anak & adik', 'Kebutuhan bayi', 'Lainnya'] },
  asuransi: { n: 'Asuransi & pajak', c: '#6366F1', i: 'shield-check', subs: ['Asuransi', 'BPJS', 'Pajak kendaraan', 'PBB & pajak lain'] },
  sosial: { n: 'Sosial & Ibadah', c: '#22C55E', i: 'hand-heart', subs: ['Infaq & sedekah', 'Arisan', 'Kondangan'] },
  biaya: { n: 'Biaya & admin', c: '#0891B2', i: 'receipt', subs: ['Biaya transfer', 'Biaya top up', 'Tarik tunai', 'Admin bulanan', 'Biaya lain'] },
  lain: { n: 'Lainnya', c: '#94A3B8', i: 'layout-grid', subs: ['Lainnya'] },
  selisih: { n: 'Selisih saldo', c: '#9333EA', i: 'scale', subs: ['Tidak tercatat'], system: true },
  selisih_in: { n: 'Selisih saldo', c: '#9333EA', i: 'scale', subs: ['Tidak tercatat'], inc: true, system: true },
  gaji: { n: 'Gaji', c: '#10B981', i: 'briefcase', subs: ['Gaji bulanan'], inc: true },
  bonus: { n: 'Bonus & Honor', c: '#F59E0B', i: 'gift', subs: ['Honor', 'Bonus'], inc: true },
  masuk_lain: { n: 'Pemasukan lain', c: '#06B6D4', i: 'coins', subs: ['Cashback', 'Bunga', 'Dividen & kupon', 'Lainnya'], inc: true },
  // Freelance book
  proyek: { n: 'Honor proyek', c: '#0EA5E9', i: 'briefcase-business', subs: ['Proyek', 'DP proyek', 'Pelunasan'], inc: true, book: 'freelance' },
  alat: { n: 'Alat & software', c: '#6366F1', i: 'laptop', subs: ['Software & langganan', 'Perangkat', 'Internet kerja', 'Pajak & biaya'], book: 'freelance' },
  // Usaha book
  penjualan: { n: 'Penjualan', c: '#16A34A', i: 'store', subs: ['Penjualan tunai', 'Penjualan online', 'Pesanan'], inc: true, book: 'usaha' },
  modal: { n: 'Bahan & stok', c: '#B45309', i: 'package', subs: ['Bahan baku', 'Stok barang', 'Kemasan'], book: 'usaha' },
  operasional: { n: 'Operasional', c: '#64748B', i: 'wrench', subs: ['Sewa tempat', 'Gaji karyawan', 'Listrik & air', 'Promosi', 'Ongkir'], book: 'usaha' },
};
/** The categories as shipped; CATS is this plus the user's edits (see applyCatEdits). */
export const BASE_CATS: Record<string, Category> = JSON.parse(JSON.stringify(CATS));
/** General categories offered in pickers (hidden ones left out). Kept as the same arrays, refilled on every edit. */
export const OUT_CATS: string[] = [];
export const IN_CATS: string[] = [];
function refill(): void {
  OUT_CATS.length = 0; IN_CATS.length = 0;
  for (const k of Object.keys(CATS)) { const c = CATS[k]; if (c.book || c.hidden || c.system) continue; (c.inc ? IN_CATS : OUT_CATS).push(k); }
}
refill();
/**
 * Rebuild CATS from the built-in set and the user's edits: renamed / recoloured / re-iconed categories, their own
 * subcategory lists, hidden categories, and categories of their own. CATS is changed in place, so every module
 * that imported it sees the result.
 */
export function applyCatEdits(edits: Record<string, CatEdit> | undefined | null): void {
  const e = edits || {};
  for (const k of Object.keys(CATS)) delete CATS[k];
  for (const [k, base] of Object.entries(BASE_CATS)) {
    const x = e[k] || {};
    CATS[k] = { ...base, subs: (x.subs && x.subs.length ? x.subs : base.subs).slice(), ...(x.n ? { n: x.n } : {}), ...(x.c ? { c: x.c } : {}), ...(x.i ? { i: x.i } : {}), ...(x.hidden ? { hidden: true } : {}) };
  }
  for (const [k, x] of Object.entries(e)) {
    if (!x.custom || BASE_CATS[k] || !x.n) continue;
    CATS[k] = { n: x.n, c: x.c || '#94A3B8', i: x.i || 'layout-grid', subs: x.subs && x.subs.length ? x.subs.slice() : ['Lainnya'], custom: true, ...(x.inc ? { inc: true } : {}), ...(x.hidden ? { hidden: true } : {}) };
  }
  refill();
}
/** Categories offered in a book: its own first, then the general ones. */
export function catsFor(book: string, inc: boolean): string[] {
  const own = Object.keys(CATS).filter((k) => CATS[k].book === book && !!CATS[k].inc === inc && !CATS[k].hidden);
  return own.concat(inc ? IN_CATS : OUT_CATS);
}

export interface Book { n: string; c: string; i: string; d: string }
export const BOOKS: Record<string, Book> = {
  pribadi: { n: 'Pribadi', c: '#13A894', i: 'user', d: 'Gaji dan pengeluaran harian' },
  freelance: { n: 'Freelance', c: '#0EA5E9', i: 'laptop', d: 'Proyek, klien, dan alat kerja' },
  usaha: { n: 'Usaha', c: '#F0A010', i: 'store', d: 'Penjualan, modal, dan operasional' },
};
/** Keyword rules that only apply inside a book (checked before the general ones). */
export const BOOK_KW: Record<string, [RegExp, string, string][]> = {
  freelance: [
    [/\b(dp|uang muka)\b/, 'proyek', 'DP proyek'],
    [/\b(pelunasan|lunas|invoice)\b/, 'proyek', 'Pelunasan'],
    [/\b(proyek|project|klien|client|honor|fee|bayaran)\b/, 'proyek', 'Proyek'],
    [/\b(software|domain|hosting|canva|adobe|figma|lisensi|plugin|template|chatgpt|claude)\b/, 'alat', 'Software & langganan'],
    [/\b(laptop|mouse|keyboard|monitor|kamera|tripod|mic|headset)\b/, 'alat', 'Perangkat'],
    [/\b(pajak|pph|biaya admin)\b/, 'alat', 'Pajak & biaya'],
  ],
  usaha: [
    [/\b(jual|terjual|penjualan|laku|omzet|omset)\b/, 'penjualan', 'Penjualan tunai'],
    [/\b(pesanan|orderan)\b/, 'penjualan', 'Pesanan'],
    [/\b(shopee|tokopedia|tiktok|marketplace)\b.*\b(cair|pencairan|masuk)\b/, 'penjualan', 'Penjualan online'],
    [/\b(bahan|bahan baku|kulakan|belanja bahan)\b/, 'modal', 'Bahan baku'],
    [/\b(stok|restok|restock|grosir)\b/, 'modal', 'Stok barang'],
    [/\b(kemasan|packing|plastik|box|kardus|stiker|label)\b/, 'modal', 'Kemasan'],
    [/\b(sewa|kontrakan|lapak)\b/, 'operasional', 'Sewa tempat'],
    [/\b(karyawan|pegawai|gaji karyawan|upah)\b/, 'operasional', 'Gaji karyawan'],
    [/\b(promosi|iklan|ads|endorse|brosur)\b/, 'operasional', 'Promosi'],
    [/\b(ongkir|kurir|ekspedisi|jne|jnt|sicepat)\b/, 'operasional', 'Ongkir'],
  ],
};

// Keyword → category rules for the sentence parser, built from the word list in dict.ts (see applyDict).
/** Subcategories added to the built-in categories after people may already have edited them (see store migration). */
export const NEW_BASE_SUBS: Record<string, string[]> = { transport: ['Tol & tiket'], belanja: ['Perawatan diri'] };
const wordRe = (words: string[]) => new RegExp('(?<![a-z0-9])(' + words.slice().sort((a, b) => b.length - a.length).map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/ /g, '\\s+')).join('|') + ')(?![a-z0-9])');
/** Expense rules [regex, cat, sub] (refilled by applyDict). */
export const KW: [RegExp, string, string][] = [];
/** Income rules (refilled by applyDict). */
export const KW_IN: [RegExp, string, string][] = [];
/** The word list as it is now: built-in words minus the ones taken out, pointing at where their subcategory went. */
export const DICT_NOW: { cat: string; sub: string; words: string[] }[] = [];
/** Follow subMap redirects ("cat|sub" → "cat|sub"), at most a few hops. */
export function resolveSub(map: Record<string, string> | undefined, cat: string, sub: string): { cat: string; sub: string } {
  let k = cat + '|' + sub;
  for (let n = 0; n < 8 && map && map[k]; n++) k = map[k];
  const p = k.indexOf('|');
  return { cat: k.slice(0, p), sub: k.slice(p + 1) };
}
export function applyDict(subMap?: Record<string, string>, kwOff?: string[]): void {
  const off = new Set(kwOff || []);
  KW.length = 0; KW_IN.length = 0; DICT_NOW.length = 0;
  for (const e of DICT) {
    const words = e.words.filter((w) => !off.has(w));
    if (!words.length) continue;
    const to = resolveSub(subMap, e.cat, e.sub);
    DICT_NOW.push({ ...to, words });
    (DICT_INCOME.has(e.cat) ? KW_IN : KW).push([wordRe(words), to.cat, to.sub]);
  }
}
applyDict();
/**
 * The best rule for a text: the one whose matched word or phrase is longest ("air mineral" over "air",
 * "upah tukang" over "upah"); on a tie the rule listed first. Returns the matched word too.
 */
export function kwBest(text: string, ...lists: [RegExp, string, string][][]): { cat: string; sub: string; word: string; inc: boolean } | null {
  let best: { cat: string; sub: string; word: string; inc: boolean } | null = null;
  lists.forEach((list) => {
    for (const [re, cat, sub] of list) {
      const g = new RegExp(re.source, 'g');
      let m: RegExpExecArray | null, len = 0, word = '';
      while ((m = g.exec(text))) { if (!m[0].length) { g.lastIndex++; continue; } if (m[0].length > len) { len = m[0].length; word = m[0]; } }
      if (len && (!best || len > best.word.length)) best = { cat, sub, word, inc: list === KW_IN };
    }
  });
  return best;
}

/** Key of a transfer route for the remembered admin fee. */
/** Names of deleted wallets that records still point at (settings.goneWallets), for every view that names a wallet. */
let GONE: Record<string, { name: string; color: string }> = {};
export const setGone = (g: Record<string, { name: string; color: string }> | undefined): void => { GONE = g || {}; };
export const goneName = (id: string | null | undefined): string => (id && GONE[id] ? `${GONE[id].name} (dihapus)` : '');
export const goneColor = (id: string): string => GONE[id]?.color || '';
export const routeKey = (from: string, to: string): string => from + '>' + to;
/** Which fee subcategory a transfer's admin fee goes to, by the kind of wallet receiving it. */
export const feeSub = (toGroup: string | undefined): string => (toGroup === 'E-wallet' ? 'Biaya top up' : toGroup === 'Tunai' ? 'Tarik tunai' : 'Biaya transfer');

export const WALLET_COLORS = ['#0F8B8D', '#6D3FD8', '#00A5CF', '#F25A24', '#2F7CF6', '#2E9E58', '#E04BB5', '#C2410C', '#1D1641', '#B45309'];

export const DEFAULT_WALLETS: Omit<Wallet, 'init' | 'book'>[] = [
  { id: 'bsb', name: 'Bank Sumsel Babel', short: 'BSB', group: 'Bank', color: '#0F8B8D', order: 0, aliases: ['bank sumsel babel', 'sumsel babel', 'bank sumsel', 'sumsel', 'bsb'] },
  { id: 'permata', name: 'Bank Permata', short: 'PMT', group: 'Bank', color: '#6D3FD8', order: 1, aliases: ['bank permata', 'permata'] },
  { id: 'gopay', name: 'GoPay', short: 'GP', group: 'E-wallet', color: '#00A5CF', order: 2, aliases: ['gopay', 'go pay'] },
  { id: 'spay', name: 'ShopeePay', short: 'SP', group: 'E-wallet', color: '#F25A24', order: 3, aliases: ['shopeepay', 'shopee pay', 'spay'] },
  { id: 'dana', name: 'DANA', short: 'DN', group: 'E-wallet', color: '#2F7CF6', order: 4, aliases: ['dana'] },
  { id: 'tunai', name: 'Tunai', short: 'Rp', group: 'Tunai', color: '#2E9E58', order: 5, aliases: ['tunai', 'cash', 'kes'] },
];

/**
 * Banks and e-wallets offered when someone starts using the app; they tick the ones they use.
 * Ids of the original defaults are kept (statement import and older data use them).
 */
export const WALLET_CATALOG: Omit<Wallet, 'init' | 'book' | 'order'>[] = [
  { id: 'bca', name: 'BCA', short: 'BCA', group: 'Bank', color: '#1D4ED8', aliases: ['bca', 'bank bca', 'klikbca', 'mybca'] },
  { id: 'bri', name: 'BRI', short: 'BRI', group: 'Bank', color: '#1E3A8A', aliases: ['bri', 'bank bri', 'brimo'] },
  { id: 'mandiri', name: 'Bank Mandiri', short: 'MDR', group: 'Bank', color: '#0B3B8C', aliases: ['mandiri', 'bank mandiri', 'livin'] },
  { id: 'bni', name: 'BNI', short: 'BNI', group: 'Bank', color: '#F25A24', aliases: ['bni', 'bank bni', 'wondr'] },
  { id: 'bsi', name: 'BSI', short: 'BSI', group: 'Bank', color: '#0F8B8D', aliases: ['bsi', 'bank syariah indonesia'] },
  { id: 'btn', name: 'BTN', short: 'BTN', group: 'Bank', color: '#1D1641', aliases: ['btn', 'bank btn'] },
  { id: 'cimb', name: 'CIMB Niaga', short: 'CIMB', group: 'Bank', color: '#B91C1C', aliases: ['cimb', 'cimb niaga', 'octo'] },
  { id: 'permata', name: 'Bank Permata', short: 'PMT', group: 'Bank', color: '#6D3FD8', aliases: ['bank permata', 'permata'] },
  { id: 'danamon', name: 'Danamon', short: 'DNM', group: 'Bank', color: '#C2410C', aliases: ['danamon', 'bank danamon'] },
  { id: 'ocbc', name: 'OCBC', short: 'OCBC', group: 'Bank', color: '#DC2626', aliases: ['ocbc', 'ocbc nisp'] },
  { id: 'jago', name: 'Bank Jago', short: 'JGO', group: 'Bank', color: '#E0A100', aliases: ['jago', 'bank jago'] },
  { id: 'seabank', name: 'SeaBank', short: 'SEA', group: 'Bank', color: '#F25A24', aliases: ['seabank', 'sea bank'] },
  { id: 'blu', name: 'blu by BCA', short: 'blu', group: 'Bank', color: '#00A5CF', aliases: ['blu', 'blu bca'] },
  { id: 'jenius', name: 'Jenius', short: 'JNS', group: 'Bank', color: '#0EA5E9', aliases: ['jenius'] },
  { id: 'allo', name: 'Allo Bank', short: 'ALO', group: 'Bank', color: '#E04BB5', aliases: ['allo', 'allo bank'] },
  { id: 'bsb', name: 'Bank Sumsel Babel', short: 'BSB', group: 'Bank', color: '#0F8B8D', aliases: ['bank sumsel babel', 'sumsel babel', 'bank sumsel', 'sumsel', 'bsb'] },
  { id: 'gopay', name: 'GoPay', short: 'GP', group: 'E-wallet', color: '#00A5CF', aliases: ['gopay', 'go pay'] },
  { id: 'ovo', name: 'OVO', short: 'OVO', group: 'E-wallet', color: '#6D3FD8', aliases: ['ovo'] },
  { id: 'dana', name: 'DANA', short: 'DN', group: 'E-wallet', color: '#2F7CF6', aliases: ['dana'] },
  { id: 'spay', name: 'ShopeePay', short: 'SP', group: 'E-wallet', color: '#F25A24', aliases: ['shopeepay', 'shopee pay', 'spay'] },
  { id: 'linkaja', name: 'LinkAja', short: 'LA', group: 'E-wallet', color: '#DC2626', aliases: ['linkaja', 'link aja'] },
  { id: 'tunai', name: 'Tunai', short: 'Rp', group: 'Tunai', color: '#2E9E58', aliases: ['tunai', 'cash', 'kes'] },
];

export const WALLET_ICON: Record<WalletGroup, string> = { Bank: 'landmark', 'E-wallet': 'smartphone', Tunai: 'banknote', Sekuritas: 'chart-candlestick' };
