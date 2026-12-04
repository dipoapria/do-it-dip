// Dwit's investments (stage 3c): the value of what is held (from the stored prices, with their date), gain and loss
// in full (not yet sold, sold, and dividends / coupons / interest received), income in a period, maturity dates, and
// net worth the way the Dompet tab counts it. Information only: never advice to buy or sell. Pure: no storage or UI.
import type { Tx, Wallet } from '../model.ts';
import { ASSET_TYPES, incomeLabel, position, unitsLabel, type Asset, type AssetType, type Position } from '../invest.ts';
import { debtLeft, type Debt } from '../plan.ts';
import { norm, rs, rx } from './text.ts';
import { addD, daysFrom, fmtDay } from './when.ts';
import type { Lex } from './lexicon.ts';
import { balanceAt } from './wallets.ts';
import type { Answer } from './say.ts';
import type { Read } from './parse.ts';

export interface AssetKit {
  Hey: (s: string) => string; today: string; howBase: string[];
  assets: Asset[]; debts: Debt[]; wallets: Wallet[];
}
type Holding = NonNullable<Answer['holdings']>[number];
const TYPE_WORDS: [AssetType, RegExp][] = [
  ['saham', /\b(saham|emiten)\b/], ['reksadana', /\b(reksadana|reksa dana|rd)\b/], ['emas', /\b(emas|logam mulia|antam)\b/],
  ['obligasi', /\b(obligasi|sbn|ori|sbr|sukuk|st)\b/], ['deposito', /\b(deposito)\b/], ['kripto', /\b(kripto|crypto|bitcoin|btc|ethereum|eth)\b/],
];
const GENERIC = new Set(['saham', 'reksadana', 'reksa', 'dana', 'emas', 'obligasi', 'deposito', 'kripto', 'bulan', 'tahun', 'tabungan', 'pasar', 'uang']);
const sign = (v: number) => (v > 0.5 ? '+' : v < -0.5 ? '−' : '');
const pct = (p: number | null) => (p === null ? '' : `${p > 0 ? '+' : p < 0 ? '−' : ''}${String(Math.round(Math.abs(p) * 1000) / 10).replace('.', ',')}%`);
const isoDay = (iso: string) => (iso || '').slice(0, 10);

/** The assets a question is about: a ticker ("bbca"), a name ("deposito bsb"), a type ("saham"), else all. */
export function assetsIn(text: string, assets: Asset[]): { list: Asset[]; named: boolean } {
  const n = ' ' + norm(text) + ' ';
  const byCode = assets.filter((a) => a.code && n.includes(' ' + a.code.toLowerCase() + ' '));
  if (byCode.length) return { list: byCode, named: true };
  const byName = assets.filter((a) => {
    const ws = norm(a.name).split(' ').filter((w) => w.length >= 3 && !GENERIC.has(w) && !/^\d/.test(w));
    return ws.length > 0 && ws.every((w) => n.includes(' ' + w + ' '));
  });
  const types = TYPE_WORDS.filter(([, re]) => re.test(n)).map(([t]) => t);
  const named = byName.filter((a) => !types.length || types.includes(a.type));
  if (named.length) return { list: named, named: true };
  if (types.length) return { list: assets.filter((a) => types.includes(a.type)), named: false };
  return { list: assets, named: false };
}
export function holdingOf(a: Asset, p: Position, today: string): Holding {
  const t = ASSET_TYPES[a.type];
  return { id: a.id, name: a.name, kind: t.n, color: t.c, v: Math.round(p.value), gain: Math.round(p.gain), gainPct: p.gainPct, sub: a.maturity ? `jatuh tempo ${fmtDay(a.maturity, today)}` : '' };
}
const fixedType = (a: Asset) => a.type === 'deposito' || a.type === 'obligasi';

/** The answer to an investment or net worth question (the Query's `imode` says which kind). */
export function investAnswer(r: Read, lex: Lex, kit: AssetKit): Answer {
  const q = r.q, today = kit.today, mode = q.imode || 'value';
  const txs: Tx[] = lex.docs.map((d) => d.t);
  const how = [...kit.howBase];

  /* ---- net worth, as the Dompet tab counts it */
  if (mode === 'networth') {
    const ws = kit.wallets.filter((w) => q.book === 'all' || !w.book || w.book === 'pribadi' || w.book === q.book);
    const cash = ws.filter((w) => w.group !== 'Sekuritas').reduce((s, w) => s + balanceAt(txs, w), 0);
    const rdn = ws.filter((w) => w.group === 'Sekuritas').reduce((s, w) => s + balanceAt(txs, w), 0);
    const inv = kit.assets.reduce((s, a) => s + position(a, txs).value, 0) + rdn;
    const bookTx = txs.filter((t) => q.book === 'all' || (t.book || 'pribadi') === q.book);
    let receivable = 0, owed = 0;
    for (const d of kit.debts) { const left = debtLeft(d, bookTx); if (d.kind === 'piutang') receivable += left; else owed += left; }
    const net = cash + inv + receivable - owed;
    const parts = [`uang di dompet ${rs(cash)}`, inv ? `investasi ${rs(inv)}${rdn ? ` (termasuk kas sekuritas ${rs(rdn)})` : ''}` : '', receivable ? `piutang ${rs(receivable)}` : ''].filter(Boolean);
    return {
      kind: 'ok', text: `${kit.Hey(`kekayaan bersihmu ${rs(net)}`)}: ${parts.join(', ')}${owed ? `, dikurangi utang ${rs(owed)}` : ''}.`,
      big: rs(net), bigSub: 'kekayaan bersih · sama dengan di Dompet', tone: net < 0 ? 'bad' : 'flat',
      bars: { unit: '', title: 'Susunan kekayaan bersih', items: [{ label: 'Dompet', v: Math.round(cash) }, ...(inv ? [{ label: 'Investasi', v: Math.round(inv) }] : []), ...(receivable ? [{ label: 'Piutang', v: Math.round(receivable) }] : []), ...(owed ? [{ label: 'Utang', v: Math.round(owed), hot: true }] : [])] },
      how: [...how, 'Dompet harian + investasi (nilai sekarang) + kas di sekuritas + piutang − utang, sama seperti kartu Kekayaan bersih di Dompet.', `Persisnya ${rx(net)}.`],
      next: [{ label: 'Nilai investasi', ask: 'nilai investasiku berapa' }, { label: 'Untung rugi investasi', ask: 'investasiku untung berapa' }],
    };
  }

  if (!kit.assets.length) return { kind: 'empty', text: `${kit.Hey('kamu belum mencatat investasi')}. Bisa ditambah di Dompet → Investasi.`, how };
  const { list, named } = assetsIn(r.norm, kit.assets);
  if (!list.length) return { kind: 'empty', text: `${kit.Hey('aku belum nemu investasi itu')} di catatanmu.`, how };
  const ps = list.map((a) => ({ a, p: position(a, txs) }));
  const held = ps.filter((x) => x.p.units > 0);
  const what = named && list.length === 1 ? list[0].name : named ? list.map((a) => a.name).join(', ') : list.length < kit.assets.length ? ASSET_TYPES[list[0].type].n.toLowerCase() : 'investasimu';
  // stored prices: the latest date, and those not updated for more than a week (deposito/bonds keep their principal)
  const priced = held.filter((x) => !fixedType(x.a) && x.a.priceAt);
  const lastPrice = priced.map((x) => isoDay(x.a.priceAt)).sort().pop();
  const stale = priced.filter((x) => daysFrom(isoDay(x.a.priceAt), today) > 7);
  const priceNote = (lastPrice ? ` (harga per ${fmtDay(lastPrice, today)})` : '');
  const staleNote = stale.length ? ` Harga ${stale.map((x) => `${x.a.code || x.a.name} (${fmtDay(isoDay(x.a.priceAt), today)})`).join(', ')} sudah lebih dari seminggu nggak diperbarui.` : '';
  const holdings = held.sort((x, y) => y.p.value - x.p.value).map((x) => holdingOf(x.a, x.p, today));


  /* ---- when it was last bought or sold, or how often */
  if (mode === 'trades') {
    const ids = new Set(list.map((a) => a.id)), sell = /\b(di)?jual\b/.test(r.norm) && !/\b(di)?beli\b/.test(r.norm);
    const tr = txs.filter((t) => t.type === 'tf' && t.inv && ids.has(t.inv) && (sell ? t.wallet.startsWith('inv') : (t.to || '').startsWith('inv')))
      .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : b.createdAt - a.createdAt));
    const verb = sell ? 'jual' : 'beli';
    if (!tr.length) return { kind: 'empty', text: `${kit.Hey(`belum ada catatan ${verb} ${what}`)}.`, holdings, how };
    const t0 = tr[0], a0 = list.find((a) => a.id === t0.inv)!;
    const total = tr.reduce((s, t) => s + t.amount, 0);
    const text = /\bberapa kali\b/.test(r.norm)
      ? `${kit.Hey(`${what} sudah kamu ${verb} ${tr.length}x`)}, total ${rs(total)}. Terakhir ${fmtDay(t0.date, today)}: ${unitsLabel(a0, t0.units || 0)} ${rs(t0.amount)}.`
      : `${kit.Hey(`terakhir ${verb} ${a0.name} ${fmtDay(t0.date, today)}`)}: ${unitsLabel(a0, t0.units || 0)} ${rs(t0.amount)}${t0.unitPrice ? ` (harga ${rs(t0.unitPrice)})` : ''}.${tr.length > 1 ? ` Sebelumnya ${fmtDay(tr[1].date, today)} ${rs(tr[1].amount)}.` : ''}`;
    return { kind: 'ok', text, big: fmtDay(t0.date, today), bigSub: `${verb} ${a0.name} · ${rs(t0.amount)}`, tone: 'flat', holdings, how: [...how, `${tr.length} catatan ${verb} ${what}.`] };
  }

  /* ---- buy or sell? information only */
  if (mode === 'advice') {
    const v = held.reduce((s, x) => s + x.p.value, 0), g = held.reduce((s, x) => s + x.p.gain, 0), c = held.reduce((s, x) => s + x.p.cost, 0);
    return {
      kind: 'chat', text: `Aku nggak bisa kasih saran beli, jual, atau tahan — keputusan investasi tetap di kamu 🙏 Yang bisa aku tunjukkan: ${held.length ? `${what} sekarang bernilai ${rs(v)}${priceNote}, modal ${rs(c)}, ${g >= 0 ? 'untung' : 'rugi'} ${rs(Math.abs(g))} (${pct(c ? g / c : null)}).` : `${what} sedang nggak kamu pegang.`}${staleNote}`,
      holdings, how: [...how, 'Dwit hanya membaca catatan dan harga yang tersimpan; bukan saran investasi.'],
      next: [{ label: 'Untung rugi lengkap', ask: `${named ? what : 'investasiku'} untung berapa` }],
    };
  }

  /* ---- income received: dividends, coupons, interest */
  if (mode === 'income') {
    const sp = q.spans.filter((s) => s.unit !== 'wd' && s.unit !== 'now')[0];
    const from = sp ? sp.from : today.slice(0, 4) + '-01-01', to = sp ? (sp.to > today ? today : sp.to) : today;
    const lbl = sp ? sp.label.replace(/ \(.*\)$/, '') : 'tahun ini';
    const ids = new Set(list.map((a) => a.id));
    const inc = txs.filter((t) => t.type === 'in' && t.inv && ids.has(t.inv) && t.date >= from && t.date <= to);
    if (!inc.length) return { kind: 'empty', text: `${kit.Hey(`${lbl} belum ada dividen, kupon, atau bunga`)} dari ${what}.`, holdings, how };
    const by = new Map<string, number>(); for (const t of inc) by.set(t.inv!, (by.get(t.inv!) || 0) + t.amount);
    const total = inc.reduce((s, t) => s + t.amount, 0);
    const rows = [...by.entries()].sort((a, b) => b[1] - a[1]).map(([id, v]) => { const a = list.find((x) => x.id === id)!; return `${a.name} ${incomeLabel(a).toLowerCase()} ${rs(v)}`; });
    return {
      kind: 'ok', text: `${kit.Hey(`${lbl} kamu terima ${rs(total)} dari investasi`)}: ${rows.join(', ')}.`, big: rs(total), bigSub: `${inc.length}x diterima · ${lbl}`, tone: 'good',
      holdings: holdings.filter((h) => by.has(h.id)), how: [...how, 'Dividen, kupon, dan bunga yang dicatat masuk; bukan kenaikan harga.'],
      next: [{ label: 'Untung rugi lengkap', ask: 'investasiku untung berapa' }],
    };
  }

  /* ---- maturity dates (deposito, bonds) */
  if (mode === 'maturity') {
    const due = held.filter((x) => x.a.maturity).sort((x, y) => (x.a.maturity! < y.a.maturity! ? -1 : 1));
    if (!due.length) return { kind: 'empty', text: `${kit.Hey(`${what} nggak punya tanggal jatuh tempo`)} yang tercatat.`, holdings, how };
    const line = (x: (typeof due)[0]) => { const d = daysFrom(today, x.a.maturity!); return `${x.a.name} ${fmtDay(x.a.maturity!, today)} (${d > 0 ? `${d} hari lagi` : d === 0 ? 'hari ini' : 'sudah lewat'}, ${rs(x.p.value)})`; };
    const first = due[0], dd = daysFrom(today, first.a.maturity!);
    return {
      kind: 'ok', text: `${kit.Hey('yang jatuh tempo paling dekat')}: ${line(first)}.${due.length > 1 ? ` Lalu ${due.slice(1, 4).map(line).join(', ')}.` : ''}`,
      big: fmtDay(first.a.maturity!, today), bigSub: `${first.a.name} · ${dd > 0 ? `${dd} hari lagi` : 'sudah jatuh tempo'}`, tone: 'flat',
      holdings: due.map((x) => holdingOf(x.a, x.p, today)), how: [...how, 'Dari tanggal jatuh tempo yang tercatat di tiap deposito/obligasi.'],
    };
  }

  /* ---- gain and loss, in full */
  if (mode === 'gain') {
    const un = held.reduce((s, x) => s + x.p.gain, 0), cost = held.reduce((s, x) => s + x.p.cost, 0);
    const realized = ps.reduce((s, x) => s + x.p.realized, 0), income = ps.reduce((s, x) => s + x.p.income, 0), total = un + realized + income;
    const part = (label: string, v: number) => `${label} ${v >= 0 ? (v > 0.5 ? 'untung ' : '') : 'rugi '}${rs(Math.abs(v))}`;
    const pieces = [held.length ? `${part('yang belum dijual', un)} (${pct(cost ? un / cost : null)})` : '', Math.abs(realized) >= 1 ? part('yang sudah dijual', realized) : '', income >= 1 ? `hasil diterima (dividen/kupon/bunga) ${rs(income)}` : ''].filter(Boolean);
    return {
      kind: 'ok', text: `${kit.Hey(`${what === 'investasimu' ? 'investasimu' : what} ${total >= 0 ? 'untung' : 'rugi'} ${rs(Math.abs(total))} total`)}${priceNote}: ${pieces.join(', ')}.${staleNote}`,
      big: `${sign(total)}${rs(Math.abs(total))}`, bigSub: `total untung/rugi · ${what}`, tone: total > 0.5 ? 'good' : total < -0.5 ? 'bad' : 'flat',
      holdings, how: [...how, 'Belum dijual = nilai sekarang − modal (harga rata-rata); sudah dijual = hasil jual − modalnya; hasil diterima = dividen, kupon, bunga yang dicatat.', 'Nilai dari harga terakhir yang tersimpan; bukan saran investasi.'],
      next: [{ label: 'Nilai sekarang', ask: `nilai ${named ? what : 'investasiku'} berapa` }, { label: 'Dividen tahun ini', ask: 'dividen tahun ini berapa' }],
    };
  }

  /* ---- value of what is held */
  if (!held.length) return { kind: 'empty', text: `${kit.Hey(`${what} sedang nggak kamu pegang`)} (semuanya sudah dijual atau belum dibeli).`, how };
  const v = held.reduce((s, x) => s + x.p.value, 0), c = held.reduce((s, x) => s + x.p.cost, 0), g = v - c;
  const byType = new Map<AssetType, number>(); for (const x of held) byType.set(x.a.type, (byType.get(x.a.type) || 0) + x.p.value);
  const mix = byType.size > 1 ? `: ${[...byType.entries()].sort((a, b) => b[1] - a[1]).map(([t, x]) => `${ASSET_TYPES[t].n} ${rs(x)}`).join(', ')}` : held.length > 1 ? `: ${held.slice(0, 4).map((x) => `${x.a.code || x.a.name} ${rs(x.p.value)}`).join(', ')}` : '';
  // the securities cash is part of "all my investments", not of one type
  const rdn = list.length === kit.assets.length ? kit.wallets.filter((w) => w.group === 'Sekuritas').reduce((s, w) => s + balanceAt(txs, w), 0) : 0;
  return {
    kind: 'ok', text: `${kit.Hey(`nilai ${what} ${rs(v)}`)}${priceNote}${mix}. Modal ${rs(c)}, ${g >= 0 ? 'untung' : 'rugi'} ${rs(Math.abs(g))} (${pct(c ? g / c : null)}).${Math.abs(rdn) >= 1 ? ` Kas di sekuritas ${rs(rdn)} belum dihitung di sini.` : ''}${staleNote}`,
    big: rs(v), bigSub: `${held.length} aset · modal ${rs(c)}`, tone: 'flat', holdings,
    how: [...how, 'Nilai = jumlah yang dipegang × harga terakhir yang tersimpan (saham otomatis, lainnya diisi sendiri); deposito/obligasi = pokoknya.', 'Bukan saran investasi.'],
    next: [{ label: 'Untung rugi lengkap', ask: `${named ? what : 'investasiku'} untung berapa` }, { label: 'Kekayaan bersih', ask: 'kekayaan bersihku berapa' }],
  };
}
void addD;
