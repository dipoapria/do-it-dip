// Dwit's language layer: cleaning a question (or a note) into plain words, everyday spelling and slang,
// honorifics ("bpk budi" → "pak budi"), typo distance, rupiah amounts in casual speech, and the short rupiah
// format Dwit always answers in ("18rb", "1,25jt"). Pure: no storage or UI.

/** Words written many ways that mean the same word (question and notes alike). */
const SAME: Record<string, string> = {
  // question words and grammar
  brp: 'berapa', brpa: 'berapa', brapa: 'berapa', berapaan: 'berapa', brapaan: 'berapa', bpa: 'berapa',
  kpn: 'kapan', kapn: 'kapan', kpan: 'kapan', kpn2: 'kapan',
  trakhir: 'terakhir', terakir: 'terakhir', trakir: 'terakhir', terahir: 'terakhir', trahir: 'terakhir', terkhir: 'terakhir', akhirnya: 'akhirnya',
  prtama: 'pertama', pertma: 'pertama', pertamakali: 'pertama kali',
  skrg: 'sekarang', skrng: 'sekarang', skr: 'sekarang', skg: 'sekarang', sekarng: 'sekarang',
  kmrn: 'kemarin', kmaren: 'kemarin', kemaren: 'kemarin', kmarin: 'kemarin', kmren: 'kemarin', kemrn: 'kemarin', kmrin: 'kemarin',
  td: 'tadi', tdi: 'tadi',
  bln: 'bulan', bl: 'bulan', blan: 'bulan',
  mgg: 'minggu', mg: 'minggu', mngg: 'minggu', minggon: 'minggu', pekan: 'minggu', sepekan: 'seminggu',
  thn: 'tahun', th: 'tahun', thun: 'tahun', taun: 'tahun', tahon: 'tahun',
  hr: 'hari', hri: 'hari',
  tgl: 'tanggal', tg: 'tanggal', tanggl: 'tanggal',
  sy: 'saya', aku: 'saya', aq: 'saya', ak: 'saya', gw: 'saya', gue: 'saya', gua: 'saya', guwe: 'saya', ane: 'saya', ku: 'saya',
  lbh: 'lebih', lbih: 'lebih', lebi: 'lebih', drpd: 'daripada', dibandingin: 'dibandingkan', bandingin: 'bandingkan', brs: 'boros', borosan: 'boros', hmt: 'hemat',
  yg: 'yang', dgn: 'dengan', dg: 'dengan', utk: 'untuk', ut: 'untuk', dr: 'dari', dri: 'dari', krn: 'karena', karna: 'karena',
  tdk: 'tidak', gak: 'tidak', ga: 'tidak', gk: 'tidak', nggak: 'tidak', ngga: 'tidak', enggak: 'tidak', engga: 'tidak', kagak: 'tidak',
  udh: 'sudah', udah: 'sudah', sdh: 'sudah', dah: 'sudah', blm: 'belum', belom: 'belum', blom: 'belum',
  aja: 'saja', aj: 'saja', doang: 'saja', doank: 'saja',
  gmn: 'bagaimana', gimana: 'bagaimana', gmana: 'bagaimana', bgmn: 'bagaimana', gmna: 'bagaimana',
  knp: 'kenapa', napa: 'kenapa', ngapa: 'kenapa', mengapa: 'kenapa',
  trs: 'terus', trus: 'terus', tros: 'terus', sm: 'sama', ama: 'sama', tp: 'tapi', tpi: 'tapi', lg: 'lagi', jg: 'juga',
  bgt: 'banget', bngt: 'banget', dl: 'dulu', dlu: 'dulu', br: 'baru', sblm: 'sebelum', sblum: 'sebelum', stlh: 'setelah', sjk: 'sejak',
  smp: 'sampai', sampe: 'sampai', ampe: 'sampai', hingga: 'sampai', 's/d': 'sampai',
  tot: 'total', ttl: 'total', jml: 'jumlah', jmlh: 'jumlah', rerata: 'rata-rata', ratarata: 'rata-rata', avg: 'rata-rata', average: 'rata-rata',
  pengeluran: 'pengeluaran', pengluaran: 'pengeluaran', pengeluarn: 'pengeluaran', keluaran: 'pengeluaran', spending: 'pengeluaran',
  pemasukkan: 'pemasukan', pemasukn: 'pemasukan', income: 'pemasukan',
  trx: 'transaksi', trans: 'transaksi', transaksinya: 'transaksi', tx: 'transaksi',
  abis: 'habis', ngabisin: 'habis', ngehabisin: 'habis', ngeluarin: 'keluar', keluarin: 'keluar', spend: 'habis',
  bli: 'beli', ngebeli: 'beli', membeli: 'beli', dibeli: 'beli', beliin: 'beli', pembelian: 'beli',
  byr: 'bayar', bayr: 'bayar', membayar: 'bayar', dibayar: 'bayar', pembayaran: 'bayar',
  mkn: 'makan', makn: 'makan', maem: 'makan', mam: 'makan', nyari: 'cari', carikan: 'cari', cariin: 'cari', liat: 'lihat', liatin: 'lihat', tunjukin: 'tunjukkan',
  x: 'kali', kli: 'kali', klo: 'kalau', kalo: 'kalau', kl: 'kalau',
  // money words
  rbu: 'ribu', rb: 'ribu', ribuan: 'ribu', jeti: 'juta', jt: 'juta', jtan: 'juta',
  // spelling of common things (both questions and notes)
  baso: 'bakso', basok: 'bakso', bakzo: 'bakso', mi: 'mie', nasgor: 'nasi goreng', migor: 'mie goreng', esteh: 'es teh', estea: 'es teh',
  indomart: 'indomaret', indomarett: 'indomaret', alfamaret: 'alfamart', alfa: 'alfamart', kopsu: 'kopi susu', kofi: 'kopi', coffee: 'kopi',
  bensi: 'bensin', bensn: 'bensin',
};
/** Honorifics written many ways ("bpk budi", "bapak budi" → "pak budi"). */
const HON: Record<string, string> = {
  bapak: 'pak', bpk: 'pak', pk: 'pak', pa: 'pak', pak: 'pak',
  ibu: 'bu', ibuk: 'bu', bu: 'bu', buk: 'bu',
  mbak: 'mbak', mba: 'mbak', mbk: 'mbak', mas: 'mas', kak: 'kak', kakak: 'kak', bang: 'bang', abang: 'bang', bg: 'bang',
  om: 'om', tante: 'tante', koh: 'koh', ko: 'koh', cik: 'cik', ci: 'cik', mang: 'mang', teh: 'teh', a: 'a', cak: 'cak', uda: 'uda', uni: 'uni', bli: 'bli', bude: 'bude', pakde: 'pakde', bulek: 'bulek', paklek: 'paklek', mpok: 'mpok', engkong: 'engkong',
};
/** Honorifics that only count as one before a name-like word (so "teh manis" stays tea and "a" stays a letter). */
const HON_WEAK = new Set(['pa', 'pk', 'ko', 'ci', 'teh', 'a', 'bg', 'uni', 'uda']);
export const HONORIFICS = new Set(Object.values(HON));

/** Lower case, no accents, everyday spelling, honorifics, reduplication ("rata2"), stretched letters ("bangeeet"). */
export function norm(s: string): string {
  let t = (s || '').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '');
  t = t.replace(/[’'`]/g, '').replace(/[“”"]/g, ' ');
  t = t.replace(/,-(?=\s|$)/g, '');                     // "Rp15.000,-"
  t = t.replace(/\bs\s*\/\s*d\b/g, ' sampai ');
  // keep digits with their separators, fractions and signs; everything else that is not a letter splits words
  t = t.replace(/[^a-z0-9.,/\-+<>=%&\s]/g, ' ');
  t = t.replace(/&/g, ' dan ');
  t = t.replace(/\b([a-z]{2,})2\b/g, '$1-$1');          // rata2 → rata-rata
  t = t.replace(/([a-z])\1{2,}/g, '$1');                 // bangeeet → banget
  t = t.replace(/(^|\s)[.,/\-]+(?=\s|$)/g, ' ');         // stray punctuation
  t = t.replace(/([a-z])[.,]+(?=\s|$)/g, '$1');          // "bakso." → "bakso"
  t = t.replace(/[.,]+(?=\s|$)/g, '');                   // "15.000." → "15.000"
  t = t.replace(/(\d)\s*(rb|ribu|rbu|k|jt|juta)\b/g, '$1 $2'); // 15rb → 15 rb (then rb → ribu)
  t = t.replace(/\b(\d+)\s*x\b/g, '$1 kali');            // 3x → 3 kali
  t = t.replace(/\bx\s*(\d+)\b/g, 'kali $1');
  const ws = t.split(/\s+/).filter(Boolean);
  const out: string[] = [];
  for (let i = 0; i < ws.length; i++) {
    let w = ws[i];
    if (SAME[w] !== undefined) w = SAME[w];
    // "pengeluaranku", "gajimu", "totalnya": the word without its owner
    const own = w.match(/^([a-z-]{3,}?)(ku|mu|nya)$/);
    if (own && (STOP.has(own[1]) || VERBS.has(own[1]) || OWNED.has(own[1]))) w = own[1];
    const h = HON[w];
    if (h) {
      const next = ws[i + 1];
      const nameLike = !!next && /^[a-z]{2,}$/.test(next) && !STOP.has(next) && !SAME[next];
      if (!HON_WEAK.has(w) || nameLike) w = h;
    }
    out.push(w);
  }
  return out.join(' ').replace(/\s+/g, ' ').trim();
}

export const words = (s: string) => norm(s).split(' ').filter(Boolean);

/** Words that carry no subject of their own in a question. */
export const STOP = new Set([
  'saya', 'kamu', 'dwit', 'kau', 'anda', 'dong', 'deh', 'sih', 'nih', 'ya', 'yah', 'yaa', 'kah', 'lah', 'tuh', 'kok', 'kan', 'loh', 'lho', 'wkwk', 'hehe', 'haha', 'hmm', 'eh', 'oh', 'nah', 'please', 'tolong', 'coba', 'mohon',
  'apa', 'apakah', 'ada', 'berapa', 'kapan', 'mana', 'siapa', 'gimana', 'bagaimana', 'seberapa', 'brp',
  'kalau', 'kalo', 'klo', 'terus', 'trus', 'nah', 'oke', 'ok', 'okay',
  'yang', 'di', 'ke', 'dari', 'dengan', 'sama', 'dan', 'atau', 'ini', 'itu', 'tersebut', 'nya', 'pada', 'dalam', 'selama', 'untuk', 'buat', 'bagi', 'oleh', 'per', 'tiap', 'setiap', 'tentang', 'soal', 'masalah',
  'sudah', 'belum', 'pernah', 'lagi', 'saja', 'semua', 'seluruh', 'semuanya', 'juga', 'masih', 'baru', 'banget', 'sangat', 'paling', 'lebih', 'kurang', 'cuma', 'hanya', 'tidak', 'bukan', 'jadi', 'terus', 'kira', 'kira-kira', 'sekitar', 'kurleb', 'kisaran',
  'kali', 'terakhir', 'pertama', 'total', 'jumlah', 'habis', 'keluar', 'rata-rata', 'biasanya', 'sering', 'frekuensi', 'sekali',
  'transaksi', 'catatan', 'catat', 'dicatat', 'tercatat', 'pengeluaran', 'pemasukan', 'pendapatan', 'penghasilan', 'uang', 'duit', 'rupiah', 'rp', 'nominal', 'harga', 'biayanya', 'harganya', 'totalnya', 'jumlahnya',
  'cari', 'tampilkan', 'tunjukkan', 'lihat', 'daftar', 'list', 'rincian', 'detail', 'riwayat', 'history', 'histori', 'tampilin', 'kasih', 'tahu', 'tau', 'info', 'infoin', 'cek', 'check',
  'ribu', 'juta', 'miliar', 'kemana', 'dimana', 'kenapa', 'mau', 'ingin', 'pengen', 'pingin', 'bisa', 'boleh', 'tolong',
]);
/** Words often said with "-ku" / "-mu" / "-nya" ("gajiku", "saldonya"). */
const OWNED = new Set(['investasi', 'portofolio', 'saham', 'reksadana', 'emas', 'deposito', 'obligasi', 'kripto', 'aset', 'kekayaan', 'harta', 'dividen', 'gaji', 'saldo', 'uang', 'duit', 'dompet', 'tabungan', 'rekening', 'kartu', 'hp', 'motor', 'mobil', 'pengeluaran', 'pemasukan', 'belanjaan', 'jajanan', 'kos', 'cicilan', 'utang', 'hutang', 'tagihan', 'langganan', 'anggaran', 'budget', 'target', 'catatan', 'transaksi']);
/** Verbs that only say how the thing was bought ("makan bakso", "isi bensin"); dropped when a real subject is left. */
export const VERBS = new Set(['makan', 'minum', 'beli', 'bayar', 'pesan', 'order', 'isi', 'ngisi', 'naik', 'nonton', 'jajan', 'belanja', 'ngopi', 'pakai', 'pake', 'kirim', 'transfer', 'tf', 'dapat', 'dapet', 'terima', 'nerima', 'langganan', 'servis', 'berobat', 'top', 'topup']);

/** Damerau–Levenshtein distance (adjacent swaps count as one), giving up above `max`. */
export function dist(a: string, b: string, max = 2): number {
  if (a === b) return 0;
  if (Math.abs(a.length - b.length) > max) return max + 1;
  const n = a.length, m = b.length;
  let pp: number[] = [], p: number[] = Array.from({ length: m + 1 }, (_, j) => j), c: number[] = [];
  for (let i = 1; i <= n; i++) {
    c = [i];
    let rowMin = i;
    for (let j = 1; j <= m; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let v = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, pp[j - 2] + 1);
      c[j] = v; if (v < rowMin) rowMin = v;
    }
    if (rowMin > max) return max + 1;
    pp = p; p = c;
  }
  return p[m];
}
/** How many typos a word of this length may carry and still be recognised. */
export const typoBudget = (w: string) => (w.length >= 8 ? 2 : w.length >= 4 ? 1 : 0);

/* ---------------- rupiah in casual speech ---------------- */
const DIGIT: Record<string, number> = { nol: 0, satu: 1, dua: 2, tiga: 3, empat: 4, lima: 5, enam: 6, tujuh: 7, delapan: 8, sembilan: 9 };
const SLANG_MONEY: Record<string, number> = { seceng: 1000, goceng: 5000, ceban: 10000, goban: 50000, gocap: 50000 };

/** "15rb", "15 ribu", "1,5jt", "50k", "15.000", "Rp 15.000", "lima puluh ribu", "setengah juta", "ceban" → rupiah; null if none. */
export function parseMoney(text: string): { value: number; start: number; end: number } | null {
  const re = /(?:rp\.?\s*)?(\d+(?:[.,]\d+)*)\s*(ribu|rb|rbu|k|juta|jt|jeti|miliar|milyar|m)?(?![a-z0-9])(?!\s*(?:kali|hari|minggu|bulan|tahun|porsi|pcs|kg|gram|gr|ons|liter|orang|bungkus|buah|biji|ikat|lembar|botol|gelas|cup|transaksi)\b)/g;
  const dec = (s: string) => (/^\d+[.,]\d{1,2}$/.test(s) ? parseFloat(s.replace(',', '.')) : parseFloat(s.replace(/[.,]/g, '')));
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    const num = m[1], suf = m[2] || '';
    let v: number;
    if (/^(ribu|rb|rbu|k)$/.test(suf)) v = dec(num) * 1e3;
    else if (/^(juta|jt|jeti)$/.test(suf)) v = dec(num) * 1e6;
    else if (/^(miliar|milyar|m)$/.test(suf)) v = dec(num) * 1e9;
    else {
      v = /[.,]\d{3}$/.test(num) || /^\d+$/.test(num) ? parseFloat(num.replace(/[.,]/g, '')) : dec(num);
      // in money talk a bare small number ("di atas 500") means thousands
      if (!/rp/.test(m[0]) && v < 1000 && !/[.,]/.test(num)) v *= 1000;
    }
    if (Number.isFinite(v) && v > 0) return { value: Math.round(v), start: m.index, end: m.index + m[0].length };
  }
  return wordMoney(text);
}
/** Amounts in words: "lima puluh ribu", "dua ratus lima puluh ribu", "lima belas ribu", "setengah juta", "satu setengah juta", "ceban". */
function wordMoney(t: string): { value: number; start: number; end: number } | null {
  const toks = [...t.matchAll(/[a-z]+/g)];
  for (let i = 0; i < toks.length; i++) {
    const first = toks[i][0];
    if (SLANG_MONEY[first]) return { value: SLANG_MONEY[first], start: toks[i].index as number, end: (toks[i].index as number) + first.length };
    let total = 0, group = 0, pend = 0, half = false, j = i;
    for (; j < toks.length; j++) {
      const w = toks[j][0];
      if (w in DIGIT) { pend = DIGIT[w]; group += pend; continue; }
      if (w === 'sepuluh') group += 10;
      else if (w === 'sebelas') group += 11;
      else if (w === 'seratus') group += 100;
      else if (w === 'belas') group += 10;
      else if (w === 'puluh') group += pend * 9;
      else if (w === 'ratus') group += pend * 99;
      else if (w === 'setengah') half = true;
      else if (w === 'seribu') total += 1000;
      else if (w === 'ribu') { total += ((group || (half ? 0 : 1)) + (half ? 0.5 : 0)) * 1000; group = 0; half = false; }
      else if (w === 'sejuta') total += 1e6;
      else if (w === 'juta') { total += ((group || (half ? 0 : 1)) + (half ? 0.5 : 0)) * 1e6; group = 0; half = false; }
      else break;
      pend = 0;
    }
    const v = total + group;
    if (j > i && v >= 1000) return { value: Math.round(v), start: toks[i].index as number, end: (toks[j - 1].index as number) + toks[j - 1][0].length };
  }
  return null;
}

/* ---------------- the short rupiah format ---------------- */
const two = (x: number) => String(Math.round(x * 100) / 100).replace('.', ',');
/** Always short: 500 → "Rp500", 18.000 → "18rb", 18.500 → "18,5rb", 1.250.000 → "1,25jt", 2.000.000.000 → "2M". */
export function rs(n: number): string {
  const neg = Math.round(n) < 0, a = Math.abs(Math.round(n));
  let s: string;
  if (a < 1000) s = 'Rp' + a;
  else if (a < 99_995) s = two(a / 1e3) + 'rb';
  else if (Math.round((a / 1e3) * 10) / 10 < 1000) s = String(Math.round((a / 1e3) * 10) / 10).replace('.', ',') + 'rb';
  else if (Math.round((a / 1e6) * 100) / 100 < 1000) s = two(a / 1e6) + 'jt';
  else s = two(a / 1e9) + 'M';
  return (neg ? '−' : '') + s;
}
/** Exact rupiah for the "how it was counted" lines: 1.234.567 → "Rp1.234.567". */
export const rx = (n: number) => (Math.round(n) < 0 ? '−' : '') + 'Rp' + Math.round(Math.abs(n)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');

/** A stable small number from a text: picks one of several phrasings, the same one for the same question. */
export function pick<T>(seed: string, list: T[]): T {
  let h = 0; for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) | 0;
  return list[Math.abs(h) % list.length];
}
/** Honorifics that are more often an ordinary word in notes ("es teh", "kelas a"): never capitalised. */
const TITLE_SKIP = new Set(['teh', 'a', 'uni', 'uda']);
/** "budi" → "Budi", "bakso pak budi" → "Bakso Pak Budi" (an honorific and the name after it get a capital). */
export function titleish(s: string): string {
  const ws = s.split(' ');
  const hon = (w?: string) => !!w && HONORIFICS.has(w) && !TITLE_SKIP.has(w);
  return ws.map((w, i) => (i === 0 || hon(ws[i - 1]) || (hon(w) && !!ws[i + 1]) ? w.charAt(0).toUpperCase() + w.slice(1) : w)).join(' ');
}
