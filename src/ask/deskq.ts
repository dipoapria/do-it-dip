// Dwit on the laptop (stage 6b): opening suggestions that follow the period on the rekap ("Habis berapa November?"),
// and where an answer points on the rekap (a month or year, one category in it, or one day of the calendar) for its
// "Tampilkan di rekap" button. Pure.
import { addM, BULAN } from './when.ts';
import type { Answer } from './say.ts';
import type { Read } from './parse.ts';

export interface RekapPeriod { mode: 'month' | 'year'; mk: string; year: number }
export interface RekapGo { mode: 'month' | 'year'; mk?: string; year?: number; cat?: string; day?: string }

/** How a month is said in a question: "bulan ini", "november", "desember 2025". */
function monthSaid(mk: string, today: string): string {
  if (mk === today.slice(0, 7)) return 'bulan ini';
  return BULAN[Number(mk.slice(5, 7)) - 1].toLowerCase() + (mk.slice(0, 4) !== today.slice(0, 4) ? ' ' + mk.slice(0, 4) : '');
}
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Four questions about the period on the rekap. */
export function periodStarters(p: RekapPeriod, today: string): { label: string; ask: string }[] {
  if (p.mode === 'year') {
    const said = String(p.year) === today.slice(0, 4) ? 'tahun ini' : `tahun ${p.year}`;
    return [
      { label: `Habis berapa ${said}?`, ask: `habis berapa ${said}` },
      { label: `Paling boros buat apa ${said}?`, ask: `paling banyak habis buat apa ${said}` },
      { label: `Transaksi terbesar ${said}`, ask: `transaksi terbesar ${said}` },
      { label: `Pemasukan ${said}`, ask: `pemasukan ${said}` },
    ];
  }
  const said = monthSaid(p.mk, today), prev = monthSaid(addM(p.mk + '-01', -1).slice(0, 7), today);
  const show = (s: string) => (s === 'bulan ini' ? s : cap(s));
  return [
    { label: `Habis berapa ${show(said)}?`, ask: `habis berapa ${said}` },
    { label: `Paling boros buat apa ${show(said)}?`, ask: `paling banyak habis buat apa ${said}` },
    { label: `${cap(said)} dibanding ${show(prev)}?`, ask: `${said} dibanding ${prev}` },
    { label: `Transaksi terbesar ${show(said)}`, ask: `transaksi terbesar ${said}` },
  ];
}

const ABOUT_PERIOD = new Set(['sum', 'count', 'avg', 'list', 'rank', 'why', 'compare']);
/**
 * Where an answer points on the rekap: its month / year (with the category when the question was about one category),
 * or its day on the calendar. Null when the rekap has nothing to show for it (a week, a range, a command, another book).
 */
export function rekapTarget(r: Read, a: Answer, book: string): RekapGo | null {
  const q = r.q;
  if (['chat', 'unknown', 'soon'].includes(a.kind) || !ABOUT_PERIOD.has(q.intent) || q.book !== book) return null;
  const sp = q.spans[0];
  if (!sp || !sp.from) return null;
  const one = q.units.length === 1 && (q.units[0].k === 'cat' || q.units[0].k === 'sub') ? q.units[0].cat : undefined;
  const cat = one ? { cat: one } : {};
  if (sp.unit === 'day') return { mode: 'month', mk: sp.from.slice(0, 7), day: sp.from, ...cat };
  if (sp.unit === 'month') return { mode: 'month', mk: sp.from.slice(0, 7), ...cat };
  if (sp.unit === 'year') return { mode: 'year', year: Number(sp.from.slice(0, 4)), ...cat };
  return null;
}
