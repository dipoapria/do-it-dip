// Dwit's sense of time: everyday Indonesian time phrases → date ranges. Works on text cleaned by norm().
// A phrase can be a period ("bulan lalu", "3 bulan terakhir", "Oktober", "1–15 Okt"), a day ("kemarin", "Senin lalu",
// "tanggal 5"), a time of day ("tadi malam"), or a weekday filter ("tiap Sabtu"). Pure: no storage or UI.

export interface Span {
  /** Inclusive ISO dates; from '' = since the first record. */
  from: string; to: string;
  /** How Dwit says it: "bulan ini", "3 bulan terakhir", "Oktober", "Senin, 1 Des". */
  label: string;
  unit: 'day' | 'week' | 'month' | 'quarter' | 'year' | 'range' | 'all' | 'now' | 'wd';
  /** A representative day (the day "3 bulan lalu" points at); used to find the nearest record. */
  anchor: string;
  /** Time of day (only for records saved on the day they happened). */
  tod?: Tod;
  /** Weekday filter, 0 = Sunday. */
  wd?: number;
  /** Said as a day name without "lalu/ini" ("hari Sabtu"): a filter when another period is given. */
  bare?: boolean;
}
export type Tod = 'pagi' | 'siang' | 'sore' | 'malam';
export interface TimeCtx { today: string; paydays?: string[] }

/* ---------------- dates ---------------- */
const pad = (n: number) => String(n).padStart(2, '0');
const ymd = (y: number, m: number, d: number) => `${y}-${pad(m)}-${pad(d)}`;
const P = (s: string) => ({ y: Number(s.slice(0, 4)), m: Number(s.slice(5, 7)), d: Number(s.slice(8, 10)) });
const lastDay = (y: number, m: number) => new Date(Date.UTC(y, m, 0)).getUTCDate();
export function addD(s: string, n: number): string {
  const t = new Date(Date.UTC(P(s).y, P(s).m - 1, P(s).d + n));
  return ymd(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate());
}
export function addM(s: string, n: number): string {
  const { y, m, d } = P(s), m0 = m - 1 + n, yy = y + Math.floor(m0 / 12), mm = ((m0 % 12) + 12) % 12 + 1;
  return ymd(yy, mm, Math.min(d, lastDay(yy, mm)));
}
export const weekday = (s: string) => new Date(Date.UTC(P(s).y, P(s).m - 1, P(s).d)).getUTCDay();
const monStart = (s: string) => addD(s, -((weekday(s) + 6) % 7));
const mStart = (s: string) => s.slice(0, 8) + '01';
const mEnd = (s: string) => s.slice(0, 8) + pad(lastDay(P(s).y, P(s).m));
export const daysFrom = (a: string, b: string) => Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 86400000);

export const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
export const BLN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
export const HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

/** "1 Des", or "1 Des 2025" in another year than today's. */
export function fmtDay(s: string, today: string): string {
  const { y, m, d } = P(s);
  return `${d} ${BLN[m - 1]}${String(y) !== today.slice(0, 4) ? ' ' + y : ''}`;
}
/** "1–15 Okt", "28 Sep – 3 Okt", "1 Des 2025 – 3 Jan". */
export function fmtRange(a: string, b: string, today: string): string {
  if (!a) return `sampai ${fmtDay(b, today)}`;
  if (a === b) return fmtDay(a, today);
  if (a.slice(0, 7) === b.slice(0, 7)) return `${P(a).d}–${fmtDay(b, today)}`;
  return `${fmtDay(a, today)} – ${fmtDay(b, today)}`;
}
/** "hari ini", "kemarin", "2 hari lalu", "Senin lalu", "3 minggu lalu", "2 bulan lalu", "setahun lalu". */
export function ago(s: string, today: string): string {
  const n = daysFrom(s, today);
  if (n === 0) return 'hari ini';
  if (n === 1) return 'kemarin';
  if (n < 0) return n === -1 ? 'besok' : `${-n} hari lagi`;
  if (n < 7) return `${n} hari lalu`;
  if (n < 14) return 'seminggu lalu';
  if (n < 31) return `${Math.floor(n / 7)} minggu lalu`;
  if (n < 60) return 'sebulan lalu';
  if (n < 365) return `${Math.floor(n / 30.44)} bulan lalu`;
  return n < 730 ? 'setahun lalu' : `${Math.floor(n / 365.25)} tahun lalu`;
}
/** "Selasa kemarin", "Senin, 1 Des", "hari ini": the day as said in a sentence. */
export function sayDay(s: string, today: string): string {
  const n = daysFrom(s, today);
  if (n === 0) return 'hari ini';
  if (n === 1) return `kemarin (${HARI[weekday(s)]})`;
  if (n > 1 && n < 7) return `${HARI[weekday(s)]} kemarin, ${fmtDay(s, today)}`;
  return `${HARI[weekday(s)]}, ${fmtDay(s, today)}`;
}

/* ---------------- words ---------------- */
const NUMW: Record<string, number> = { se: 1, satu: 1, dua: 2, tiga: 3, empat: 4, lima: 5, enam: 6, tujuh: 7, delapan: 8, sembilan: 9, sepuluh: 10, sebelas: 11, 'dua belas': 12 };
const NUM = String.raw`(\d{1,3}|satu|dua belas|dua|tiga|empat|lima|enam|tujuh|delapan|sembilan|sepuluh|sebelas)`;
const num = (s: string) => (/^\d+$/.test(s) ? Number(s) : NUMW[s] ?? 1);
const MONTHS: [RegExp, number][] = [
  [/^(januari|jan|january)$/, 1], [/^(februari|feb|pebruari|febuari|february|peb)$/, 2], [/^(maret|mar|march)$/, 3], [/^(april|apr)$/, 4],
  [/^(mei|may)$/, 5], [/^(juni|jun|june)$/, 6], [/^(juli|jul|july)$/, 7], [/^(agustus|agu|agt|ags|aug|august|agus)$/, 8],
  [/^(september|sep|sept|sepetember)$/, 9], [/^(oktober|okt|oct|october|oktbr)$/, 10], [/^(november|nov|nop|nopember)$/, 11], [/^(desember|des|dec|december|desmber)$/, 12],
];
const MON = String.raw`(januari|january|jan|februari|february|pebruari|febuari|feb|peb|maret|march|mar|april|apr|mei|may|juni|june|jun|juli|july|jul|agustus|august|agus|agu|agt|ags|aug|september|sepetember|sept|sep|oktober|october|oktbr|okt|oct|november|nopember|nov|nop|desember|december|desmber|des|dec)`;
const monthOf = (w: string) => (MONTHS.find(([re]) => re.test(w)) || [null, 0])[1];
const DAYW: Record<string, number> = { minggu: 0, ahad: 0, senin: 1, selasa: 2, rabu: 3, kamis: 4, jumat: 5, jumaat: 5, sabtu: 6 };
const LAST = String.raw`(lalu|kemarin|sebelumnya|yang lalu|silam|lewat|kemarin-kemarin)`;
const UNITS: Record<string, 'day' | 'week' | 'month' | 'year'> = { hari: 'day', minggu: 'week', bulan: 'month', tahun: 'year' };
const UNIT_W: Record<string, string> = { day: 'hari', week: 'minggu', month: 'bulan', year: 'tahun' };

/* ---------------- spans ---------------- */
const span = (from: string, to: string, label: string, unit: Span['unit'], anchor = to, extra: Partial<Span> = {}): Span => ({ from, to, label, unit, anchor, ...extra });
function daySpan(d: string, today: string, label?: string, extra: Partial<Span> = {}): Span {
  return span(d, d, label || sayDay(d, today), 'day', d, extra);
}
function monthSpan(y: number, m: number, today: string, label?: string, anchor?: string): Span {
  const from = ymd(y, m, 1), to = ymd(y, m, lastDay(y, m)), cur = today.slice(0, 7);
  const lbl = label || (from.slice(0, 7) === cur ? 'bulan ini' : from.slice(0, 7) === addM(today, -1).slice(0, 7) ? `bulan lalu (${BULAN[m - 1]})` : `${BULAN[m - 1]}${String(y) !== today.slice(0, 4) ? ' ' + y : ''}`);
  return span(from, to, lbl, 'month', anchor || (to < today ? to : today));
}
function weekSpan(mon: string, today: string, label: string, anchor?: string): Span {
  const sun = addD(mon, 6);
  return span(mon, sun, label, 'week', anchor || (sun < today ? sun : today));
}
const yearSpan = (y: number, today: string, label?: string, anchor?: string): Span =>
  span(`${y}-01-01`, `${y}-12-31`, label || (String(y) === today.slice(0, 4) ? 'tahun ini' : Number(today.slice(0, 4)) - 1 === y ? `tahun lalu (${y})` : String(y)), 'year', anchor || (`${y}-12-31` < today ? `${y}-12-31` : today));

/** The period "n units ago" (a whole week / month / year, or one day). */
function agoSpan(n: number, unit: 'day' | 'week' | 'month' | 'year', today: string): Span {
  if (unit === 'day') { const d = addD(today, -n); return daySpan(d, today, n === 1 ? 'kemarin' : n === 2 ? 'kemarin lusa' : `${n} hari lalu (${fmtDay(d, today)})`); }
  if (unit === 'week') { const a = addD(today, -7 * n), mon = monStart(a); return weekSpan(mon, today, n === 1 ? 'minggu lalu' : `${n} minggu lalu (${fmtRange(mon, addD(mon, 6), today)})`, a); }
  if (unit === 'month') { const a = addM(today, -n), { y, m } = P(a); return monthSpan(y, m, today, n === 1 ? `bulan lalu (${BULAN[m - 1]})` : `${n} bulan lalu (${BULAN[m - 1]}${String(y) !== today.slice(0, 4) ? ' ' + y : ''})`, a); }
  const a = addM(today, -12 * n), y = P(a).y;
  return yearSpan(y, today, n === 1 ? `tahun lalu (${y})` : `${n} tahun lalu (${y})`, a);
}
/** The last n units up to today ("3 bulan terakhir"). */
function rollSpan(n: number, unit: 'day' | 'week' | 'month' | 'year', today: string, said?: string): Span {
  const from = unit === 'day' ? addD(today, -(n - 1)) : unit === 'week' ? addD(today, -(7 * n - 1)) : unit === 'month' ? addD(addM(today, -n), 1) : addD(addM(today, -12 * n), 1);
  return span(from, today, said || `${n === 1 ? 'se' + UNIT_W[unit] : n + ' ' + UNIT_W[unit]} terakhir`, 'range', today);
}
/** The most recent weekday `wd` on or before `today` (strictly before when `strict`). */
function lastWd(wd: number, today: string, strict: boolean): string {
  let back = (weekday(today) - wd + 7) % 7;
  if (strict && back === 0) back = 7;
  return addD(today, -back);
}
/** A month named without a year means the last one that has started. */
function namedMonth(m: number, y: number | null, today: string, prev: boolean): { y: number; m: number } {
  if (y) return { y, m };
  const t = P(today);
  let yy = m > t.m ? t.y - 1 : t.y;
  if (prev && m === t.m) yy--;
  return { y: yy, m };
}
const TOD: Record<string, Tod> = { pagi: 'pagi', siang: 'siang', sore: 'sore', malam: 'malam' };

interface Rule { re: RegExp; make: (m: RegExpMatchArray, c: TimeCtx) => Span | null }
const R = (src: string, make: Rule['make']): Rule => ({ re: new RegExp(String.raw`(?<![a-z0-9])(?:` + src + String.raw`)(?![a-z0-9])`, 'g'), make });

/** Phrases that stand for one period. Longer phrases are tried before their pieces (the longest match wins). */
const ATOMS: Rule[] = [
  R(String.raw`selama ini|sepanjang (?:masa|waktu|sejarah)|dari awal|sejak awal|semua waktu|seumur hidup|keseluruhan|all time|dari dulu|sejak dulu|sampai sekarang total`, (_m, c) => span('', c.today, 'selama ini', 'all', c.today)),
  // "3 bulan terakhir", "dalam 2 minggu terakhir", "selama 6 bulan", "seminggu terakhir", "30 hari kebelakang"
  R(String.raw`(?:dalam |selama )?${NUM} (hari|minggu|bulan|tahun) (?:terakhir|belakangan|ke ?belakang|ini)`, (m, c) => rollSpan(num(m[1]), UNITS[m[2]], c.today)),
  R(String.raw`(?:dalam |selama )?se(hari|minggu|bulan|tahun) (?:terakhir|belakangan|ke ?belakang|ini)`, (m, c) => rollSpan(1, UNITS[m[1]], c.today)),
  R(String.raw`(?:dalam|selama) ${NUM} (hari|minggu|bulan|tahun)`, (m, c) => rollSpan(num(m[1]), UNITS[m[2]], c.today)),
  // "3 bulan lalu", "2 minggu yang lalu", "sebulan lalu", "setahun lalu"
  R(String.raw`${NUM} (hari|minggu|bulan|tahun) ${LAST}`, (m, c) => agoSpan(num(m[1]), UNITS[m[2]], c.today)),
  R(String.raw`se(hari|minggu|bulan|tahun) ${LAST}`, (m, c) => agoSpan(1, UNITS[m[1]], c.today)),
  // beginning / middle / end of a month, week or year
  R(String.raw`(awal|pertengahan|tengah|akhir) (bulan|tahun)(?: (ini|lalu|kemarin|sebelumnya))?`, (m, c) => partOf(m[1], m[2], m[3] || 'ini', c.today)),
  R(String.raw`(?:akhir minggu|weekend|wiken|akhir pekan)(?: (ini|lalu|kemarin))?`, (m, c) => weekend(m[1] || '', c.today)),
  // this / last week, month, year
  R(String.raw`(minggu|bulan|tahun) (?:ini|sekarang)`, (m, c) => cur(UNITS[m[1]], c.today)),
  R(String.raw`(minggu|bulan|tahun) ${LAST}`, (m, c) => agoSpan(1, UNITS[m[1]], c.today)),
  R(String.raw`(minggu|bulan|tahun) depan`, (m, c) => next(UNITS[m[1]], c.today)),
  // days
  R(String.raw`hari ini|(?:pagi|siang|sore|malam) ini`, (m, c) => daySpan(c.today, c.today, m[0], /^(pagi|siang|sore|malam)/.test(m[0]) ? { tod: TOD[m[0].split(' ')[0]] } : {})),
  R(String.raw`kemarin lusa|dua hari lalu`, (_m, c) => daySpan(addD(c.today, -2), c.today, 'kemarin lusa')),
  R(String.raw`semalam|tadi malam|kemarin malam`, (m, c) => span(addD(c.today, -1), c.today, m[0], 'day', addD(c.today, -1), { tod: 'malam' })),
  R(String.raw`kemarin(?: (pagi|siang|sore))?`, (m, c) => daySpan(addD(c.today, -1), c.today, m[0], m[1] ? { tod: TOD[m[1]] } : {})),
  R(String.raw`(?:tadi|barusan)(?: (pagi|siang|sore))?`, (m, c) => daySpan(c.today, c.today, m[1] ? m[0] : 'hari ini', m[1] ? { tod: TOD[m[1]] } : {})),
  R(String.raw`sekarang|saat ini|kini`, (_m, c) => span(c.today, c.today, 'sekarang', 'now', c.today)),
  // weekdays: "tiap Sabtu" is a filter; "Senin lalu" / "Senin ini" / "hari Senin" a day
  R(String.raw`(?:tiap|setiap|tiap-tiap) (?:hari (senin|selasa|rabu|kamis|jumat|jumaat|sabtu|minggu|ahad)|(senin|selasa|rabu|kamis|jumat|jumaat|sabtu|ahad))`, (m, c) => { const w = DAYW[m[1] || m[2]]; return span('', c.today, `tiap ${HARI[w]}`, 'wd', c.today, { wd: w }); }),
  R(String.raw`(?:hari )?(senin|selasa|rabu|kamis|jumat|jumaat|sabtu|ahad) (lalu|kemarin|kemaren|ini)`, (m, c) => wdSpan(DAYW[m[1]], m[2], c.today)),
  R(String.raw`hari minggu(?: (lalu|kemarin|ini))?`, (m, c) => wdSpan(0, m[1] || '', c.today)),
  R(String.raw`(?:hari )?(senin|selasa|rabu|kamis|jumat|jumaat|sabtu|ahad)`, (m, c) => wdSpan(DAYW[m[1]], '', c.today)),
  // dates
  R(String.raw`(20\d\d)-(\d\d)-(\d\d)`, (m, c) => daySpan(`${m[1]}-${m[2]}-${m[3]}`, c.today)),
  R(String.raw`(?:tanggal |tgl )?(\d{1,2})[/-](\d{1,2})(?:[/-](\d{2}|\d{4}))?(?!\s*(?:kg|kilo|ons|gr|gram|liter|l|ml|porsi|bungkus|ikat|buah|pcs|lusin|karung|sak|potong|biji|butir|lembar|bagian)\b)`, (m, c) => dmy(Number(m[1]), Number(m[2]), m[3], c.today)),
  R(String.raw`(?:tanggal |tgl )?(\d{1,2}) ${MON}(?: (\d{4}))?`, (m, c) => dmy(Number(m[1]), monthOf(m[2]), m[3], c.today)),
  R(String.raw`tanggal (\d{1,2})(?: bulan (ini|lalu|kemarin))?`, (m, c) => dayOfMonth(Number(m[1]), m[2] || '', c.today)),
  R(String.raw`(?:bulan )?${MON}(?: (?:tahun )?(\d{4}))?(?: (lalu|kemarin|kemaren))?`, (m, c) => { const x = namedMonth(monthOf(m[1]), m[2] ? Number(m[2]) : null, c.today, !!m[3]); return monthSpan(x.y, x.m, c.today); }),
  R(String.raw`bulan (\d{1,2})(?: (\d{4}))?`, (m, c) => { const mm = Number(m[1]); if (mm < 1 || mm > 12) return null; const x = namedMonth(mm, m[2] ? Number(m[2]) : null, c.today, false); return monthSpan(x.y, x.m, c.today); }),
  R(String.raw`(?:kuartal|triwulan|quarter|q) ?(1|2|3|4|i|ii|iii|iv|pertama|kedua|ketiga|keempat|ini|lalu)(?: (?:tahun )?(\d{4}))?`, (m, c) => quarter(m[1], m[2], c.today)),
  R(String.raw`semester (1|2|satu|dua|pertama|kedua|ini|lalu)(?: (?:tahun )?(\d{4}))?`, (m, c) => semester(m[1], m[2], c.today)),
  R(String.raw`tahun (\d{4})|(?<=\s|^)(20[0-4]\d)(?=\s|$)`, (m, c) => yearSpan(Number(m[1] || m[2]), c.today)),
  // payday
  R(String.raw`(?:sejak|setelah|sesudah|habis|abis|dari) gajian(?: (terakhir|kemarin|bulan ini))?`, (_m, c) => sincePay(c)),
  R(String.raw`(?:pas|waktu|saat|ketika) gajian(?: (terakhir|kemarin|bulan ini|bulan lalu))?`, (m, c) => payDay(c, m[1] === 'bulan lalu' ? 1 : 0)),
];

function cur(unit: 'day' | 'week' | 'month' | 'year', today: string): Span {
  if (unit === 'week') return weekSpan(monStart(today), today, 'minggu ini', today);
  if (unit === 'month') return monthSpan(P(today).y, P(today).m, today, 'bulan ini', today);
  if (unit === 'year') return yearSpan(P(today).y, today, 'tahun ini', today);
  return daySpan(today, today, 'hari ini');
}
function next(unit: 'day' | 'week' | 'month' | 'year', today: string): Span {
  if (unit === 'week') { const mon = addD(monStart(today), 7); return weekSpan(mon, today, 'minggu depan', mon); }
  if (unit === 'month') { const a = addM(mStart(today), 1); return monthSpan(P(a).y, P(a).m, today, 'bulan depan', a); }
  const y = P(today).y + 1; return yearSpan(y, today, 'tahun depan', `${y}-01-01`);
}
function partOf(part: string, unit: string, which: string, today: string): Span | null {
  const prev = /lalu|kemarin|sebelumnya/.test(which);
  if (unit === 'bulan') {
    const base = prev ? addM(mStart(today), -1) : mStart(today), { y, m } = P(base), end = lastDay(y, m);
    const [a, b] = part === 'awal' ? [1, 10] : part === 'akhir' ? [21, end] : [11, 20];
    const name = prev ? `bulan lalu` : `bulan ini`;
    return span(ymd(y, m, a), ymd(y, m, b), `${part === 'tengah' ? 'pertengahan' : part} ${name} (${fmtRange(ymd(y, m, a), ymd(y, m, b), today)})`, 'range', ymd(y, m, Math.min(b, P(today).y === y && P(today).m === m ? P(today).d : b)));
  }
  const y = P(today).y - (prev ? 1 : 0);
  const [a, b] = part === 'awal' ? ['01-01', '03-31'] : part === 'akhir' ? ['10-01', '12-31'] : ['05-01', '08-31'];
  return span(`${y}-${a}`, `${y}-${b}`, `${part === 'tengah' ? 'pertengahan' : part} tahun${prev ? ' lalu' : ''}`, 'range', `${y}-${b}` < today ? `${y}-${b}` : today);
}
function weekend(which: string, today: string): Span {
  const wd = weekday(today);
  // this weekend while it is on (or "ini"); otherwise the last one that ended
  let sat = which === 'ini' || wd === 6 || wd === 0 ? addD(monStart(today), 5) : addD(monStart(today), -2);
  if (/lalu|kemarin/.test(which) && (wd === 6 || wd === 0)) sat = addD(sat, -7);
  return span(sat, addD(sat, 1), `akhir pekan ${fmtRange(sat, addD(sat, 1), today)}`, 'range', addD(sat, 1) < today ? addD(sat, 1) : today);
}
function wdSpan(wd: number, which: string, today: string): Span {
  if (which === 'ini') { const d = addD(monStart(today), (wd + 6) % 7); return daySpan(d, today, `${HARI[wd]} ini (${fmtDay(d, today)})`); }
  const d = lastWd(wd, today, !!which);
  return daySpan(d, today, which ? `${HARI[wd]} lalu (${fmtDay(d, today)})` : sayDay(d, today), which ? {} : { bare: true, wd });
}
function dmy(d: number, m: number, yRaw: string | undefined, today: string): Span | null {
  if (!m || m < 1 || m > 12 || d < 1) return null;
  let y = yRaw ? (yRaw.length === 2 ? 2000 + Number(yRaw) : Number(yRaw)) : P(today).y;
  if (d > lastDay(y, m)) return null;
  if (!yRaw && ymd(y, m, d) > today) y--;
  return daySpan(ymd(y, m, d), today);
}
function dayOfMonth(d: number, which: string, today: string): Span | null {
  if (d < 1 || d > 31) return null;
  let base = /lalu|kemarin/.test(which) ? addM(mStart(today), -1) : mStart(today);
  if (!which && ymd(P(base).y, P(base).m, Math.min(d, lastDay(P(base).y, P(base).m))) > today) base = addM(base, -1);
  const { y, m } = P(base);
  return daySpan(ymd(y, m, Math.min(d, lastDay(y, m))), today);
}
function quarter(q: string, yRaw: string | undefined, today: string): Span {
  const t = P(today), curQ = Math.floor((t.m - 1) / 3) + 1;
  const map: Record<string, number> = { 1: 1, i: 1, pertama: 1, 2: 2, ii: 2, kedua: 2, 3: 3, iii: 3, ketiga: 3, 4: 4, iv: 4, keempat: 4 };
  let y = yRaw ? Number(yRaw) : t.y, n = map[q] || curQ;
  if (q === 'lalu') { n = curQ - 1; if (n === 0) { n = 4; y--; } }
  else if (!yRaw && q !== 'ini' && n > curQ) y--;
  const from = ymd(y, n * 3 - 2, 1), to = ymd(y, n * 3, lastDay(y, n * 3));
  return span(from, to, q === 'ini' ? 'kuartal ini' : q === 'lalu' ? `kuartal lalu (Q${n})` : `Q${n}${String(y) !== today.slice(0, 4) ? ' ' + y : ''}`, 'quarter', to < today ? to : today);
}
function semester(s: string, yRaw: string | undefined, today: string): Span {
  const t = P(today), cur = t.m <= 6 ? 1 : 2;
  let y = yRaw ? Number(yRaw) : t.y, n = /^(1|satu|pertama)$/.test(s) ? 1 : /^(2|dua|kedua)$/.test(s) ? 2 : cur;
  if (s === 'lalu') { n = cur === 1 ? 2 : 1; if (cur === 1) y--; }
  const from = n === 1 ? `${y}-01-01` : `${y}-07-01`, to = n === 1 ? `${y}-06-30` : `${y}-12-31`;
  return span(from, to, s === 'ini' ? 'semester ini' : s === 'lalu' ? 'semester lalu' : `semester ${n}${String(y) !== today.slice(0, 4) ? ' ' + y : ''}`, 'range', to < today ? to : today);
}
function sincePay(c: TimeCtx): Span | null {
  const p = (c.paydays || []).filter((d) => d <= c.today).sort().pop();
  return p ? span(p, c.today, `sejak gajian (${fmtDay(p, c.today)})`, 'range', c.today) : null;
}
function payDay(c: TimeCtx, back: number): Span | null {
  const ps = (c.paydays || []).filter((d) => d <= c.today).sort();
  const p = ps[ps.length - 1 - back];
  return p ? daySpan(p, c.today, `pas gajian (${fmtDay(p, c.today)})`) : null;
}

interface Hit { s: Span; i: number; j: number }
/** Every time phrase in a cleaned question, in order, with ranges joined ("dari 1 Okt sampai 15 Okt", "sejak Oktober"). */
export function readTime(text: string, c: TimeCtx): { spans: Span[]; rest: string } {
  let t = ' ' + text + ' ';
  const hits: Hit[] = [];
  for (;;) {
    let best: { i: number; len: number; s: Span } | null = null;
    for (const r of ATOMS) {
      r.re.lastIndex = 0;
      let m: RegExpExecArray | null;
      while ((m = r.re.exec(t))) {
        if (!m[0].trim()) { r.re.lastIndex++; continue; }
        const s = r.make(m, c);
        if (!s) continue;
        if (!best || m.index < best.i || (m.index === best.i && m[0].length > best.len)) best = { i: m.index, len: m[0].length, s };
        break;
      }
    }
    if (!best) break;
    hits.push({ s: best.s, i: best.i, j: best.i + best.len });
    t = t.slice(0, best.i) + ' '.repeat(best.len) + t.slice(best.i + best.len);
  }
  hits.sort((a, b) => a.i - b.i);
  // join "A sampai B", "antara A dan B", "dari A ke B"; then "sejak A", "sebelum A", "setelah A", "sampai A"
  const out: Span[] = [];
  const blank = (from: number, to: number) => { t = t.slice(0, from) + ' '.repeat(to - from) + t.slice(to); };
  const leadOf = (h: Hit, re: RegExp) => { const pre = t.slice(0, h.i), m = pre.match(re); return m ? { w: m[1], at: m.index as number } : null; };
  for (let k = 0; k < hits.length; k++) {
    const a = hits[k], b = hits[k + 1];
    const mid = b ? t.slice(a.j, b.i).trim() : null;
    const lead = leadOf(a, /(?:^|\s)(dari|antara|mulai|sejak)\s*$/);
    if (b && mid !== null && /^(sampai|-|–|ke|dan)$/.test(mid) && (mid !== 'dan' || lead?.w === 'antara') && (mid !== 'ke' || lead?.w === 'dari')) {
      const from = a.s.unit === 'all' ? '' : a.s.from, to = b.s.to;
      blank(lead ? lead.at : a.i, b.j);
      out.push(span(from, to, fmtRange(from, to, c.today), 'range', to < c.today ? to : c.today));
      k++; continue;
    }
    const one = a.s.unit === 'all' || a.s.unit === 'wd' || a.s.unit === 'now' ? null : leadOf(a, /(?:^|\s)(sejak|mulai|sebelum|setelah|sesudah|sampai)\s*$/);
    if (one) {
      blank(one.at, a.j);
      if (one.w === 'sebelum') { const to = addD(a.s.from, -1); out.push(span('', to, `sebelum ${a.s.unit === 'day' ? fmtDay(a.s.from, c.today) : a.s.label}`, 'range', to)); }
      else if (one.w === 'setelah' || one.w === 'sesudah') { const from = addD(a.s.to, 1); out.push(span(from, c.today, `setelah ${a.s.unit === 'day' ? fmtDay(a.s.to, c.today) : a.s.label}`, 'range', c.today)); }
      else if (one.w === 'sampai') { const from = a.s.unit === 'day' ? mStart(a.s.to) : ''; out.push(span(from, a.s.to, from ? fmtRange(from, a.s.to, c.today) : `sampai ${a.s.label}`, 'range', a.s.to)); }
      else out.push(span(a.s.from, c.today, `sejak ${a.s.unit === 'day' ? fmtDay(a.s.from, c.today) : a.s.label}`, 'range', c.today));
      continue;
    }
    out.push(a.s);
  }
  return { spans: out, rest: t.replace(/\s+/g, ' ').trim() };
}

/** Whether an ISO date + creation time fall in a span (time of day only counts when saved on that same day). */
export function inSpan(date: string, createdAt: number, s: Span | null): boolean {
  if (!s) return true;
  if (s.from && date < s.from) return false;
  if (date > s.to) return false;
  if (s.wd !== undefined && s.unit === 'wd' && weekday(date) !== s.wd) return false;
  if (s.tod) {
    if (!createdAt) return false;
    const c = new Date(createdAt), cd = ymd(c.getFullYear(), c.getMonth() + 1, c.getDate());
    if (cd !== date) return false;
    const h = c.getHours();
    const tod: Tod = h >= 4 && h < 11 ? 'pagi' : h >= 11 && h < 15 ? 'siang' : h >= 15 && h < 18 ? 'sore' : 'malam';
    if (tod !== s.tod) return false;
  }
  return true;
}
