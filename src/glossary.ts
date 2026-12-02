// Terms used in the share analysis, each with a plain explanation. Terms in a text become small buttons that open
// their explanation (linkTerms). Kept short and neutral: what the number means, not what to do with it.

export interface Term { key: string; name: string; text: string; words: string[] }

export const TERMS: Term[] = [
  { key: 'per', name: 'PER (Price to Earnings Ratio)', words: ['PER', 'P/E'], text: 'Harga saham dibagi laba per saham setahun. PER 15x artinya harga saham setara 15 tahun laba perusahaan (kalau labanya tetap). Makin tinggi, makin mahal pasar menghargai laba perusahaan itu; biasanya karena pasar mengharapkan laba tumbuh.' },
  { key: 'pbv', name: 'PBV (Price to Book Value)', words: ['PBV', 'P/B'], text: 'Harga saham dibanding nilai buku (aset dikurangi utang) per saham. PBV 1x artinya harga sama dengan nilai bukunya. Bank dengan ROE tinggi biasanya dihargai PBV lebih tinggi.' },
  { key: 'roe', name: 'ROE (Return on Equity)', words: ['ROE'], text: 'Laba setahun dibagi modal sendiri perusahaan. ROE 20% artinya setiap Rp100 modal pemegang saham menghasilkan laba Rp20 setahun. Ukuran seberapa efisien perusahaan memutar modal.' },
  { key: 'roa', name: 'ROA (Return on Assets)', words: ['ROA'], text: 'Laba setahun dibagi total aset. Menunjukkan seberapa besar laba yang dihasilkan dari semua aset, termasuk yang dibiayai utang.' },
  { key: 'eps', name: 'EPS (Earnings per Share)', words: ['EPS'], text: 'Laba bersih dibagi jumlah saham beredar: laba yang “menjadi milik” setiap lembar saham.' },
  { key: 'nim', name: 'NIM (Net Interest Margin)', words: ['NIM'], text: 'Khusus bank: selisih bunga yang diterima dari kredit dan yang dibayar ke penabung, dibanding aset yang menghasilkan bunga. Makin tinggi, makin besar “untung dari selisih bunga”.' },
  { key: 'npl', name: 'NPL (Non Performing Loan)', words: ['NPL'], text: 'Khusus bank: porsi kredit yang macet atau bermasalah. Makin rendah makin sehat; di atas 5% dianggap tinggi oleh regulator.' },
  { key: 'car', name: 'CAR (Capital Adequacy Ratio)', words: ['CAR'], text: 'Khusus bank: modal dibanding aset berisiko. Bantalan untuk menyerap kerugian; minimum dari regulator sekitar 8–14% tergantung profil risiko.' },
  { key: 'ldr', name: 'LDR (Loan to Deposit Ratio)', words: ['LDR'], text: 'Khusus bank: kredit yang disalurkan dibanding dana pihak ketiga (tabungan, giro, deposito). Menunjukkan seberapa banyak dana nasabah yang dipinjamkan lagi.' },
  { key: 'der', name: 'DER (Debt to Equity Ratio)', words: ['DER'], text: 'Utang dibanding modal sendiri. DER 1x artinya utang sama besar dengan modal. Makin tinggi, makin besar beban bunga dan risiko saat bisnis sedang sulit.' },
  { key: 'yield', name: 'Dividend yield', words: ['dividend yield', 'yield dividen', 'yield'], text: 'Dividen setahun dibagi harga saham. Yield 4% artinya dari harga Rp10.000 Anda menerima dividen sekitar Rp400 per lembar setahun (sebelum pajak).' },
  { key: 'payout', name: 'Payout ratio', words: ['payout ratio', 'payout'], text: 'Porsi laba yang dibagikan sebagai dividen. Payout 60% artinya 60% laba dibagikan, 40% ditahan untuk mengembangkan usaha.' },
  { key: 'cum', name: 'Cum date', words: ['cum date', 'cum-date'], text: 'Hari terakhir membeli saham agar berhak menerima dividen. Membeli sesudah cum date (ex date) tidak mendapat dividen periode itu.' },
  { key: 'ma', name: 'MA50 / MA200 (rata-rata bergerak)', words: ['MA50', 'MA200', 'MA 50', 'MA 200'], text: 'Rata-rata harga penutupan 50 atau 200 hari bursa terakhir. Harga di atas MA200 sering dibaca sebagai tren jangka panjang naik; di bawahnya, tren turun.' },
  { key: 'cross', name: 'Golden cross / death cross', words: ['golden cross', 'death cross'], text: 'Golden cross: MA50 memotong ke atas MA200 (tren mulai menguat). Death cross: MA50 memotong ke bawah MA200 (tren melemah). Tanda teknikal, bukan jaminan arah harga.' },
  { key: 'rsi', name: 'RSI (Relative Strength Index)', words: ['RSI'], text: 'Mengukur kecepatan naik-turun harga 14 hari terakhir, skala 0–100. Di atas 70 sering disebut “jenuh beli” (naik sangat cepat), di bawah 30 “jenuh jual” (turun sangat cepat).' },
  { key: 'vol', name: 'Volatilitas', words: ['volatilitas'], text: 'Seberapa lebar harga naik-turun dalam setahun. Volatilitas 25% artinya dalam tahun biasa harga cukup lazim bergerak sekitar ±25% dari rata-ratanya.' },
  { key: 'dd', name: 'Penurunan terdalam (max drawdown)', words: ['penurunan terdalam', 'drawdown'], text: 'Jatuh terbesar dari titik tertinggi ke titik terendah sesudahnya dalam setahun terakhir. Gambaran seberapa dalam “guncangan” yang pernah dialami pemegang saham.' },
  { key: 'r52', name: 'Rentang 52 minggu', words: ['52 minggu'], text: 'Harga terendah dan tertinggi dalam setahun terakhir. Posisi harga sekarang di rentang itu menunjukkan apakah sedang dekat puncak atau dasar tahunannya.' },
  { key: 'mcap', name: 'Kapitalisasi pasar', words: ['kapitalisasi pasar', 'market cap'], text: 'Harga saham dikali seluruh saham beredar: “harga” seluruh perusahaan di bursa saat ini.' },
  { key: 'yoy', name: 'YoY (year on year)', words: ['YoY'], text: 'Dibanding periode yang sama tahun lalu, mis. laba kuartal 3 2026 dibanding kuartal 3 2025.' },
  { key: 'ytd', name: 'YTD (year to date)', words: ['YTD'], text: 'Sejak awal tahun berjalan sampai sekarang.' },
  { key: 'avg', name: 'Harga rata-rata', words: ['harga rata-rata'], text: 'Rata-rata harga beli Anda per lembar, termasuk biaya beli. Kalau harga pasar di atasnya, posisi Anda untung.' },
  { key: 'be', name: 'Harga impas', words: ['harga impas'], text: 'Harga jual yang membuat posisi Anda tidak untung dan tidak rugi setelah biaya jual (perkiraan biaya jual 0,25% termasuk pajak).' },
  { key: 'lot', name: 'Lot', words: ['lot'], text: 'Satuan perdagangan saham di Bursa Efek Indonesia: 1 lot = 100 lembar.' },
];

const reEsc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const ALL = TERMS.flatMap((t) => t.words.map((w) => ({ w, key: t.key }))).sort((a, b) => b.w.length - a.w.length);
const RE = new RegExp(`(?<![\\w-])(${ALL.map((x) => reEsc(x.w)).join('|')})(?![\\w-])`, 'gi');

/** Wrap known terms in already-escaped text (outside tags) as buttons; each term once per text. */
export function linkTerms(html: string): string {
  const seen = new Set<string>();
  return html.split(/(<[^>]+>)/).map((part) => part.startsWith('<') ? part : part.replace(RE, (m) => {
    const hit = ALL.find((x) => x.w.toLowerCase() === m.toLowerCase()); if (!hit || seen.has(hit.key)) return m;
    seen.add(hit.key);
    return `<button class="term" data-a="term" data-t="${hit.key}">${m}</button>`;
  })).join('');
}
export const termByKey = (k: string) => TERMS.find((t) => t.key === k) || null;
