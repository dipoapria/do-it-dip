// Dwit's edit and delete commands (stage 6a-3): "hapus yang barusan", "hapus bakso tadi", "ubah bakso tadi jadi
// 20rb", "yang barusan harusnya pakai gopay", "ubah kategori es teh kemarin jadi jajan", "pindahkan bakso tadi ke
// kemarin". Finds the transaction meant (the last one recorded, or the newest that matches the words; a choice when
// several similar ones are close together) and turns the command into a preview; the app saves it after [Simpan] /
// [Hapus], with Urungkan. A receipt split by category is deleted whole and edited on its own screen; a debt's opening
// loan and an investment buy or sell are changed on their own screens. Pure.
import type { Tx, Wallet } from '../model.ts';
import { CATS, goneName } from '../model.ts';
import { learnKey } from '../parser.ts';
import type { Asset } from '../invest.ts';
import type { Debt } from '../plan.ts';
import { norm, parseMoney, rs, STOP } from './text.ts';
import { addD, fmtDay, readTime } from './when.ts';
import { catTarget, type Lex } from './lexicon.ts';
import type { Answer } from './say.ts';
import type { Query, Read } from './parse.ts';

export type EditCmd = NonNullable<NonNullable<Query['cmd']>['edit']>;
type Field = 'amount' | 'cat' | 'wallet' | 'date' | 'note';

const GUARD = /\b(kapan|berapa|brp|gimana|bagaimana|kalau|kalo|klo|andai|seandainya|apakah|apa|aman|cukup|bisa|boleh|kenapa|mengapa)\b/;
/** Words that point at a recent transaction ("yang barusan", "bakso tadi", "transaksi terakhir"). */
const REF = /\b(barusan|tadi|terakhir|baru saja|paling baru|terbaru)\b/;
/** Things that are not a transaction (unless pointed at as one: "hapus utang budi tadi"). */
const NOT_TX = /^(?:transaksi |catatan )?(anggaran|budget|bujet|target|tabungan|utang|hutang|piutang|pinjaman|cicilan|ajaran|kata|dompet|rekening|wallet|aset|investasi|tema|bahasa|pin|sandi|password|panggilan|nama panggilan|akun|kategori|subkategori|jadwal|rutin|data|tampilan|mode|warna|tema)\b/;
const FIELDS: [RegExp, Field][] = [
  [/^(?:jumlah|nominal|harga|total|nilai)(?:nya)?$/, 'amount'],
  [/^(?:sub ?kategori|kategori)(?:nya)?$/, 'cat'],
  [/^(?:dompet|rekening|sumber dana|pembayaran|bayar)nya$|^(?:dompet|rekening|sumber dana)$/, 'wallet'],
  [/^(?:tanggal|tgl)(?:nya)?$|^(?:hari|waktu)nya$/, 'date'],
  [/^(?:catatan|nama|keterangan|ket|judul|deskripsi)(?:nya)?$/, 'note'],
];
const FW = String.raw`(jumlah(?:nya)?|nominal(?:nya)?|harga(?:nya)?|total(?:nya)?|nilai(?:nya)?|sub ?kategori(?:nya)?|kategori(?:nya)?|dompet(?:nya)?|rekening(?:nya)?|sumber dana(?:nya)?|pembayarannya|bayarnya|tanggal(?:nya)?|tgl(?:nya)?|harinya|waktunya|catatan(?:nya)?|nama(?:nya)?|keterangan(?:nya)?|ket|judul(?:nya)?|deskripsi(?:nya)?)`;
const fieldOf = (w: string): Field | undefined => FIELDS.find(([re]) => re.test(w))?.[1];
const FIELD_WORD: Record<Field, string> = { amount: 'jumlah', cat: 'kategori', wallet: 'dompet', date: 'tanggal', note: 'catatan' };
const SHOULD = String.raw`(?:salah\s+)?(?:harusnya|seharusnya|mestinya|semestinya|sebenarnya|sebetulnya|aslinya)`;
const M = String.raw`((?:rp\.?\s*)?\d+(?:[.,]\d+)*\s*(?:ribu|rb|rbu|k|juta|jt)?)`;

/** A field word at the start ("kategori bakso tadi") or the end ("bakso tadi kategorinya") of the target. */
function takeField(s: string): { field?: Field; rest: string } {
  let m = s.match(new RegExp(String.raw`^${FW}\s+(.+)$`));
  if (m) return { field: fieldOf(m[1]), rest: m[2] };
  m = s.match(new RegExp(String.raw`^(.+?)\s+${FW}$`));
  if (m) return { field: fieldOf(m[2]), rest: m[1] };
  return { rest: s };
}

/**
 * An edit or delete command → what to do, or null. `n` is the normalised sentence; a choice button carries the exact
 * transaction as "tx-<id>".
 */
export function readEditCmd(n: string): EditCmd | null {
  if (GUARD.test(n)) return null;
  let s = n.replace(/,(?!\d)/g, ' ').replace(/\s+/g, ' ').trim()
    .replace(/^(?:(?:tolong|coba|dwit|please|aku mau|saya mau|mau|minta)\s+)+/, '')
    .replace(/(?:\s+(?:ya|dong|aja|saja|deh|please|tolong|sekarang|yah))+$/, '');
  const idm = s.match(/\btx-([0-9a-z][0-9a-z-]*)/), id = idm?.[1];
  if (idm) s = s.replace(idm[0], 'tx');
  const pointed = (t: string) => !!id || REF.test(t);
  const okTarget = (t: string) => pointed(t) || !NOT_TX.test(t);

  /* ---- delete: "hapus yang barusan", "hapus bakso tadi", "yang barusan hapus aja" */
  let m = s.match(/^(?:hapus|hapusin|hapuskan|apus|apusin|buang|buangin|delete|hilangkan|hilangin)\s+(?:aja\s+|saja\s+)?(.+)$/);
  if (m) {
    if (/^(semua|seluruh|semuanya)\b/.test(m[1])) return { op: 'del', target: m[1], all: true };
    return okTarget(m[1]) ? { op: 'del', target: m[1], ...(id ? { id } : {}) } : null;
  }
  m = s.match(/^(.+?)\s+(?:tolong\s+)?(?:hapus|dihapus|hapusin|apus|diapus|buang|dibuang)$/);
  if (m && pointed(m[1])) return { op: 'del', target: m[1], ...(id ? { id } : {}) };

  /* ---- edit: "ubah bakso tadi jadi 20rb", "ganti dompet yang barusan ke gopay", "pindahkan bakso tadi ke kemarin" */
  m = s.match(/^(ubah|ubahin|ganti|gantiin|gantikan|koreksi|ralat|betulkan|betulin|benerin|benarkan|perbaiki|perbaikin|edit|revisi|pindahkan|pindahin|pindah)\s+(.+)$/);
  if (m) {
    const move = /^pindah/.test(m[1]), swap = /^ganti/.test(m[1]); // ("ganti oli tadi 150rb" is a purchase)
    const f1 = takeField(m[2]);
    let rest = f1.rest, field = f1.field, target = '', value = '';
    const sp = rest.match(/^(.*?)\s*\b(?:jadi|menjadi|jadiin|dijadikan)\b\s*(.*)$/) || rest.match(/^(.*?)\s*=\s*(.*)$/)
      || rest.match(new RegExp(String.raw`^(.+?)\s+${SHOULD}\s+(.+)$`))
      || ((move || field) ? rest.match(/^(.+)\s+ke\s+(.+)$/) : null)
      || (swap ? null : [rest.match(/^(.+?)\s+((?:pakai|pake|lewat|via)\s+.+)$/), rest.match(new RegExp(String.raw`^(.+?)\s+${M}$`))].find((x) => x && pointed(x[1])) || null);
    if (sp) { target = sp[1].trim(); value = sp[2].trim(); } else target = rest;
    if (!field) { const f2 = takeField(target); if (f2.field) { field = f2.field; target = f2.rest; } }
    else if (target && fieldOf(target)) target = '';
    if (move && !pointed(target) && (/\d|\bdari\b/.test(target) || !value)) return null; // "pindahkan 500rb dari bsb ke gopay" is a transfer
    if (!sp && !field && (swap || !pointed(target))) return null; // "ganti oli 150rb" is a purchase
    if (!target) { if (!field || field === 'note') return null; target = 'yang barusan'; }
    if (!okTarget(target)) return null;
    return { op: 'edit', target, ...(field ? { field } : {}), value, ...(id ? { id } : {}) };
  }
  /* ---- "yang barusan harusnya 20rb", "bakso tadi sebenarnya kemarin", "kategori yang barusan harusnya jajan" */
  m = s.match(new RegExp(String.raw`^(.+?)\s+${SHOULD}\s+(.+)$`));
  if (m && pointed(m[1])) {
    const f = takeField(m[1]);
    return { op: 'edit', target: f.rest, ...(f.field ? { field: f.field } : {}), value: m[2].trim(), ...(id ? { id } : {}) };
  }
  return null;
}

export interface EditKit { today: string; book: string; wallets: Wallet[]; debts: Debt[]; assets: Asset[] }
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const CONN = /^(pakai|pake|lewat|via|dari|ke|di|yang|itu|ini|aja|saja|dong|ya|si|nya|tx|beli|bayar|buat|untuk|transaksi|catatan|pengeluaran|pemasukan|transfer)$/;

/** The answer to an edit or delete command: a preview to confirm, a choice, a screen to open, or what is missing. */
export function editCmdAnswer(r: Read, lex: Lex, kit: EditKit): Answer {
  const e = r.q.cmd!.edit!, today = kit.today, book = kit.book;
  const del = e.op === 'del';
  if (e.all) return { kind: 'chat', text: 'Biar aman, aku hapus satu per satu ya. Sebut yang mana, misalnya “hapus bakso tadi” atau “hapus yang barusan”.' };
  const all = lex.docs.map((d) => d.t);
  const ws = kit.wallets.filter((w) => !w.book || w.book === 'pribadi' || w.book === book), day = ws.filter((w) => w.group !== 'Sekuritas');
  const wName = (id: string | null) => kit.wallets.find((w) => w.id === id)?.name || goneName(id) || id || '?';
  const partsOf = (t: Tx) => (t.rcpt ? all.filter((x) => x.rcpt === t.rcpt) : [t]);
  const title = (t: Tx) => (t.rcpt && partsOf(t).length > 1 ? t.rcptName || 'Struk' : t.note || (t.type === 'tf' ? 'Transfer' : CATS[t.cat || '']?.n || 'Transaksi'));
  const total = (t: Tx) => partsOf(t).reduce((s, x) => s + x.amount, 0);
  const label = (t: Tx) => `${title(t)} ${rs(total(t))} · ${fmtDay(t.date, today)}`;
  const again = (id: string) => (del ? `hapus tx-${id}` : `ubah ${e.field ? FIELD_WORD[e.field as Field] + ' ' : ''}tx-${id}${e.value ? ' jadi ' + e.value : ''}`);

  /* ---- which transaction */
  const pool = lex.docs.filter((d) => !d.t.feeOf && (book === 'all' || (d.t.book || 'pribadi') === book));
  let pick: Tx | undefined, others: Tx[] = [];
  const said = norm(e.target);
  if (e.id) pick = all.find((t) => t.id === e.id);
  else {
    const recent = REF.test(said);
    let tg = ' ' + said.replace(/\b(?:yang )?(?:barusan dicatat|baru dicatat|baru saja dicatat|terakhir dicatat|barusan|tadi(?: pagi| siang| sore| malam)?|terakhir|baru saja|paling baru|terbaru)\b/g, ' ') + ' ';
    const type = /\bpemasukan\b/.test(tg) ? 'in' : /\bpengeluaran\b/.test(tg) ? 'out' : /\btransfer\b/.test(tg) ? 'tf' : '';
    const tm = readTime(tg.replace(/\s+/g, ' ').trim(), { today });
    const span = tm.spans[0];
    tg = ' ' + (span ? tm.rest : tg) + ' ';
    const mm = parseMoney(tg), amountish = mm && /\d/.test(tg.slice(mm.start, mm.end)) && /(ribu|rb|rbu|k|juta|jt|rp)|\d{4,}|\d[.,]\d{3}/.test(tg.slice(mm.start, mm.end));
    const amt = amountish ? mm!.value : 0;
    if (amountish) tg = tg.slice(0, mm!.start) + ' ' + tg.slice(mm!.end);
    const wl = lex.wallets.filter((w) => w.re.test(tg));
    for (const w of wl) tg = tg.replace(w.re, ' ');
    const words = tg.split(' ').filter((w) => w.length >= 2 && !STOP.has(w) && !CONN.test(w));
    const hit = (d: (typeof pool)[number], w: string) => d.text.includes(' ' + w + ' ') || d.items.some((it) => it.includes(' ' + w + ' '));
    let cands = pool.filter((d) => (!type || d.t.type === type) && (!span || (d.t.date >= span.from && d.t.date <= span.to)) && (!amt || d.t.amount === amt || total(d.t) === amt) && (!wl.length || wl.some((w) => d.t.wallet === w.id || d.t.to === w.id)));
    if (words.length) {
      const scored = cands.map((d) => ({ d, s: words.filter((w) => hit(d, w)).length })), best = Math.max(0, ...scored.map((x) => x.s));
      cands = best ? scored.filter((x) => x.s === best).map((x) => x.d) : [];
    }
    let list = cands.map((d) => d.t);
    const byRec = (a: Tx, b: Tx) => b.createdAt - a.createdAt || (a.date < b.date ? 1 : a.date > b.date ? -1 : 0);
    const byDate = (a: Tx, b: Tx) => (a.date < b.date ? 1 : a.date > b.date ? -1 : b.createdAt - a.createdAt);
    const plain = !words.length && !span && !amt && !type && !wl.length;
    if (plain) list.sort(byRec);
    else if (recent) { const near = list.filter((t) => t.date >= addD(today, -1)); list = (near.length ? near : list).sort(byRec); }
    else list.sort(byDate);
    // one row per receipt
    const seen = new Set<string>();
    list = list.filter((t) => { const k = t.rcpt || t.id; if (seen.has(k)) return false; seen.add(k); return true; });
    if (!list.length) {
      const what = words.join(' ') || e.target;
      return { kind: 'chat', text: plain ? 'Belum ada transaksi yang bisa diubah.' : `Aku belum nemu transaksi “${what}”${span ? ` ${span.label}` : ''}${amt ? ` ${rs(amt)}` : ''}.`, next: plain ? [] : [{ label: 'Yang terakhir dicatat', ask: del ? 'hapus yang barusan' : `ubah ${e.field ? FIELD_WORD[e.field as Field] + ' ' : ''}yang barusan${e.value ? ' jadi ' + e.value : ''}` }] };
    }
    // several similar ones close together, nothing said to tell them apart: ask which
    const close = list.filter((t) => t.date >= addD(list[0].date, -3));
    if (!recent && !span && !amt && !plain && close.length >= 2 && close.some((t) => total(t) !== total(close[0]) || norm(title(t)) !== norm(title(close[0])))) {
      return { kind: 'chat', text: `Ada beberapa “${words.join(' ')}” beberapa hari ini. Yang mana yang mau ${del ? 'dihapus' : 'diubah'}?`, next: close.slice(0, 4).map((t) => ({ label: label(t), ask: again(t.id) })) };
    }
    pick = list[0];
    others = list.slice(1, 3);
  }
  if (!pick) return { kind: 'chat', text: 'Transaksi itu sudah nggak ada — mungkin sudah dihapus.' };
  const t = pick, parts = partsOf(t), receipt = parts.length > 1, name = title(t);
  const alt = others.map((o) => ({ label: `Bukan, ${label(o)}`, ask: again(o.id) }));
  const old = t.date < addD(today, -30) ? `Transaksi ini dari ${fmtDay(t.date, today)} — lebih dari 30 hari lalu. Pastikan memang yang ini ya.` : '';

  /* ---- changed on their own screens */
  const open = (to: string, id: string, label: string, text: string): Answer => ({ kind: 'chat', text, cmd: { kind: 'open', to, id, label } });
  if (t.debtInit && t.debt) {
    const d = kit.debts.find((x) => x.id === t.debt);
    if (d) return open('debt', d.id, d.name, `${name} itu catatan awal ${d.kind === 'utang' ? `utang ke ${d.name}` : `piutang ${d.name}`}. ${del ? 'Hapus' : 'Ubah'}nya lewat layar ${d.kind} ya, biar sisanya ikut benar — kubuka sekarang.`);
  }
  if (t.inv) {
    const a = kit.assets.find((x) => x.id === t.inv);
    if (a) return open('asset', a.id, a.name, `${name} itu transaksi investasi ${a.name}. ${del ? 'Hapus' : 'Ubah'}nya lewat layar aset ya, biar unit dan modalnya ikut benar — kubuka sekarang.`);
  }
  if (!del && receipt) return open('rcpt', t.rcpt!, name, `${name} itu struk yang dibagi per kategori (${parts.length} bagian). Ubahnya di layar struk ya — kubuka sekarang.`);

  /* ---- delete: a preview with a red [Hapus] */
  const warns: string[] = [];
  if (del) {
    const rows: [string, string][] = receipt
      ? [['Struk', name], ['Jumlah', rs(total(t))], ['Isi', `${parts.length} bagian: ${[...new Set(parts.map((x) => CATS[x.cat || '']?.n || x.cat))].join(', ')}`], ['Dompet', wName(t.wallet)], ['Tanggal', fmtDay(t.date, today)]]
      : [['Transaksi', name], ['Jumlah', rs(t.amount)], t.type === 'tf' ? ['Transfer', `${wName(t.wallet)} → ${wName(t.to)}`] : ['Kategori', `${CATS[t.cat || '']?.n || t.cat}${t.sub ? ` · ${t.sub}` : ''}`], ...(t.type === 'tf' ? [] : [['Dompet', wName(t.wallet)] as [string, string]]), ['Tanggal', fmtDay(t.date, today)]];
    if (receipt) warns.push(`Struk ini dibagi per kategori — ${parts.length} bagiannya ikut terhapus semua.`);
    const fee = all.find((x) => x.feeOf === t.id);
    if (fee) warns.push(`Biaya admin ${rs(fee.amount)} ikut terhapus.`);
    const d = t.debt ? kit.debts.find((x) => x.id === t.debt) : undefined;
    if (d) warns.push(d.kind === 'utang' ? `Sisa utang ke ${d.name} bertambah lagi ${rs(t.amount)}.` : `Sisa piutang ${d.name} bertambah lagi ${rs(t.amount)}.`);
    if (t.rec) warns.push('Ini dari transaksi rutin — jadwal rutinnya tetap jalan.');
    if (old) warns.push(old);
    return { kind: 'chat', text: `Hapus ${name}? Cek dulu ya:`, plan: { title: `Hapus ${name}`, rows, payload: { op: 'txDel', ids: parts.map((x) => x.id), what: name }, warn: warns.join(' ') || undefined, danger: true, open: receipt ? { to: 'rcpt', id: t.rcpt! } : { to: 'tx', id: t.id } }, next: alt.length ? alt : undefined };
  }

  /* ---- edit: what changes */
  const field = e.field as Field | undefined;
  const howTo = `Mau diubah apanya? Misalnya “ubah ${norm(name)} jadi 20rb”, “… pakai ${(day.find((w) => w.id !== t.wallet) || day[0])?.name.toLowerCase() || 'tunai'}”, “… kategori jajan”, “… tanggal kemarin”, atau “ubah catatan … jadi mie ayam”.`;
  const openBtn = { label: 'Buka transaksinya', ask: `buka tx-${t.id}` };
  if (!e.value) return { kind: 'chat', text: `${name} (${rs(t.amount)}, ${fmtDay(t.date, today)}). ${howTo}`, next: [openBtn, ...alt] };
  const patch: Partial<Tx> = {}, rows: [string, string][] = [['Transaksi', `${name} · ${fmtDay(t.date, today)}`]];
  let learn: { key: string; cat: string; sub: string } | undefined;
  const v = norm(e.value);
  const no = (text: string): Answer => ({ kind: 'chat', text, next: [openBtn, ...alt] });
  // a new note as typed (capitals kept): "… jadi Bakso Pak Kumis"
  const asTyped = (val: string) => {
    const all = norm(val).split(' ').filter(Boolean), ws = all.filter((w) => /^[a-z0-9]+$/.test(w));
    let last: RegExpExecArray | null = null;
    if (ws.length && ws.length === all.length) { const re = new RegExp(ws.join('[^a-z0-9]+'), 'gi'); for (let m = re.exec(r.raw || ''); m; m = re.exec(r.raw || '')) last = m; }
    return cap((last ? last[0] : val).replace(/\s+/g, ' ').trim());
  };
  if (field === 'note') {
    const note = asTyped(e.value);
    if (note === t.note) return no(`Catatannya memang sudah “${note}”.`);
    patch.note = note; rows.push(['Catatan', `${t.note || '—'} → ${note}`]);
  } else {
    let s = ' ' + v + ' ';
    // the date: "kemarin", "tanggal 3", "jadi 3" (when asking for the date)
    const tm = readTime((field === 'date' && /^\s*\d{1,2}\s*$/.test(s) ? 'tanggal ' + s.trim() : s.replace(/\b(ke|jadi|tanggal|tgl)\s+(?=kemarin|tadi|hari|senin|selasa|rabu|kamis|jumat|sabtu|minggu|lusa)/g, '')).trim(), { today });
    const sp = tm.spans[0];
    if (sp) s = ' ' + tm.rest + ' ';
    if (sp && sp.unit !== 'day') return no(`Tanggal berapa tepatnya? Misalnya “ubah tanggal ${norm(name)} jadi tanggal 3”.`);
    // the wallet ("pakai gopay"; for a transfer "dari bsb" / "ke gopay")
    const wFound = day.map((w) => ({ w, m: lex.wallets.find((x) => x.id === w.id)?.re.exec(s) })).filter((x) => x.m);
    let wFrom: Wallet | undefined, wTo: Wallet | undefined;
    for (const { w, m } of wFound) {
      const ws0 = m![0].trim().split(' '), before = ws0.length > 1 ? ws0[0] : s.slice(0, m!.index).trim().split(' ').pop() || ''; // (the wallet's pattern takes "ke …" / "dari …" with it)
      if (t.type === 'tf' && /^(ke|tujuan|masuk)$/.test(before)) wTo = w; else wFrom = w;
      s = s.slice(0, m!.index) + ' ' + s.slice(m!.index + m![0].length);
    }
    // the amount
    const mm = parseMoney(s);
    let amt = 0;
    if (mm && /\d/.test(s.slice(mm.start, mm.end))) {
      const raw = s.slice(mm.start, mm.end), unit = /(ribu|rb|rbu|k|juta|jt|rp)|\d{4,}|\d[.,]\d{3}/.test(raw);
      if (unit || field === 'amount' || (!field && /^\s*\d+(?:[.,]\d+)?\s*$/.test(s))) { amt = mm.value < 1000 && !unit ? mm.value * 1000 : mm.value; s = s.slice(0, mm.start) + ' ' + s.slice(mm.end); }
    }
    // what is left: a category, else (with nothing else said) a new note
    const left = s.replace(/\b(jadi|menjadi|ke|masuk|kategori|kategorinya|subkategori|pakai|pake|lewat|via|dari|di|dompet|tanggal|tgl|jumlah|jumlahnya|nominal|harganya|harga|sebesar|aja|saja|yang|dan|terus|trus|lalu)\b/g, ' ').replace(/\s+/g, ' ').trim();
    const c = left ? catTarget(left) : null;
    if (field === 'cat' && !c) return no(left ? `Kategori “${left}” belum kukenal. Coba nama kategori atau subkategori, misalnya “jajan” atau “transport”.` : 'Kategori apa? Misalnya “ubah kategori … jadi jajan”.');
    if (field === 'wallet' && !wFrom && !wTo) return no(`Dompet “${left || v}” belum kukenal. Dompet yang ada: ${day.map((w) => w.name).join(', ')}.`);
    if (field === 'amount' && !amt) return no('Jadi berapa jumlahnya? Misalnya “ubah … jadi 20rb”.');
    if (field === 'date' && !sp) return no('Jadi tanggal berapa? Misalnya “… jadi kemarin” atau “… jadi tanggal 3”.');
    if (!sp && !wFrom && !wTo && !amt && !c) {
      if (/^(pakai|pake|lewat|via|dari)\b/.test(v)) return no(`Dompet “${left || v}” belum kukenal. Dompet yang ada: ${day.map((w) => w.name).join(', ')}.`);
      if (!left || field) return no(howTo);
      // "ubah bakso tadi jadi mie ayam" → a new note
      const note = asTyped(e.value);
      if (note === t.note) return no(`Catatannya memang sudah “${note}”.`);
      patch.note = note; rows.push(['Catatan', `${t.note || '—'} → ${note}`]);
    }
    if (amt && amt !== t.amount) { patch.amount = amt; rows.push(['Jumlah', `${rs(t.amount)} → ${rs(amt)}`]); }
    if (c) {
      if (t.type === 'tf') return no('Transfer nggak punya kategori — yang bisa diubah jumlah, dompet, tanggal, atau catatannya.');
      const inc = !!CATS[c.cat]?.inc;
      if (CATS[c.cat]?.book && CATS[c.cat].book !== (t.book || 'pribadi')) return no(`${CATS[c.cat].n} khusus buku ${CATS[c.cat].book}.`);
      if (inc !== (t.type === 'in')) return no(`${CATS[c.cat]?.n || c.cat} itu kategori ${inc ? 'pemasukan' : 'pengeluaran'}, sedangkan ${name} ${t.type === 'in' ? 'pemasukan' : 'pengeluaran'}.`);
      const sub = c.sub || (t.cat === c.cat && t.sub ? t.sub : CATS[c.cat]?.subs[0] || '');
      if (c.cat !== t.cat || sub !== t.sub) {
        patch.cat = c.cat; patch.sub = sub;
        // the same category: only the subcategory changes ("Kopi & minuman → Jajan")
        rows.push(c.cat === t.cat ? ['Subkategori', `${t.sub || '—'} → ${sub}`] : ['Kategori', `${CATS[t.cat || '']?.n || t.cat} → ${CATS[c.cat]?.n || c.cat} · ${sub}`]);
        const key = learnKey(t.note || '');
        if (key) { learn = { key, cat: c.cat, sub }; warns.push(`Lain kali “${key}” langsung masuk ${CATS[c.cat]?.n || c.cat} · ${sub}.`); }
      }
    }
    if (wFrom || wTo) {
      if (t.type === 'tf' && wFrom && !wTo && !/\b(dari|asal)\b/.test(v)) {
        const w = wFrom.name.toLowerCase();
        return { kind: 'chat', text: `${wFrom.name} jadi dompet asal atau tujuan transfernya?`, next: [{ label: `Dari ${wFrom.name}`, ask: `ubah tx-${t.id} jadi dari ${w}` }, { label: `Ke ${wFrom.name}`, ask: `ubah tx-${t.id} jadi ke ${w}` }] };
      }
      if (wFrom && wFrom.id !== t.wallet) { patch.wallet = wFrom.id; rows.push([t.type === 'tf' ? 'Dari' : 'Dompet', `${wName(t.wallet)} → ${wFrom.name}`]); }
      if (wTo && t.type === 'tf' && wTo.id !== t.to) { patch.to = wTo.id; rows.push(['Ke', `${wName(t.to)} → ${wTo.name}`]); }
      const from = patch.wallet ?? t.wallet, to = patch.to ?? t.to;
      if (t.type === 'tf' && from === to) return no('Dompet asal dan tujuan transfer jadi sama — nggak bisa.');
    }
    if (sp && sp.from !== t.date) { patch.date = sp.from; rows.push(['Tanggal', `${fmtDay(t.date, today)} → ${fmtDay(sp.from, today)}`]); }
  }
  if (!Object.keys(patch).length) return no(`Nggak ada yang berubah — ${name} memang sudah begitu.`);
  if (patch.amount && t.items?.length) warns.push('Rincian produk dari struknya tidak ikut berubah.');
  if (patch.date && patch.date > today) warns.push('Tanggalnya di masa depan.');
  if (t.rec) warns.push('Ini dari transaksi rutin — jadwal rutinnya tidak ikut berubah.');
  if (old) warns.push(old);
  return { kind: 'chat', text: `Ubah ${name} — cek dulu ya:`, plan: { title: `Ubah ${name}`, rows, payload: { op: 'txEdit', id: t.id, patch, what: name, ...(learn ? { learn } : {}) }, warn: warns.join(' ') || undefined, open: { to: 'tx', id: t.id } }, next: alt.length ? alt : undefined };
}
