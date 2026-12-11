// Dwit's wallets (stage 3b): balances now and on a past date, money in and out of one wallet (transfers kept apart),
// which wallet the spending came from, transfers and top-ups, admin fees with the costliest route, and the balance
// check (cocokkan saldo). Totals are the same as Beranda: the everyday wallets of the book; securities cash apart.
// Pure: no storage or UI.
import { goneName, type Tx, type Wallet } from '../model.ts';
import { rs, rx } from './text.ts';
import { addD, daysFrom, fmtDay, sayDay, type Span } from './when.ts';
import type { Lex } from './lexicon.ts';
import { rankPeriod } from './rank.ts';
import type { Answer } from './say.ts';
import type { Query, Read } from './parse.ts';

export interface WalletKit {
  Hey: (s: string) => string; today: string; howBase: string[];
  wallets: Wallet[]; book: string;
  recon: Record<string, { at: number; real: number; gap: number }>;
  reconLog: { at: number; wallet: string; app: number; real: number; gap: number; kind: string }[];
}
type WalletRow = NonNullable<Answer['wallets']>[number];
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const quote = (t: Tx) => `“${t.items?.length ? t.items[0].name : t.rcptName || t.note}”`;
const localDate = (ms: number) => { const d = new Date(ms); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

/** The balance of a wallet at the end of a day (today when no day). */
export function balanceAt(txs: Tx[], w: Wallet, day?: string): number {
  let b = w.init;
  for (const t of txs) {
    if (day && t.date > day) continue;
    if (t.type === 'in' && t.wallet === w.id) b += t.amount;
    else if (t.type === 'out' && t.wallet === w.id) b -= t.amount;
    else if (t.type === 'tf') { if (t.wallet === w.id) b -= t.amount; if (t.to === w.id) b += t.amount; }
  }
  return b;
}
/** The book's wallets, as on Beranda: everyday ones, and the securities cash (RDN) apart. */
function walletsOf(kit: WalletKit, book: string): { day: Wallet[]; rdn: Wallet[] } {
  const ws = kit.wallets.filter((w) => book === 'all' || !w.book || w.book === 'pribadi' || w.book === book).sort((a, b) => a.order - b.order);
  return { day: ws.filter((w) => w.group !== 'Sekuritas'), rdn: ws.filter((w) => w.group === 'Sekuritas') };
}
const row = (w: Wallet, v: number, sub?: string): WalletRow => ({ id: w.id, name: w.name, color: w.color || '#94A3B8', group: w.group, v: Math.round(v), sub });
/** The day a period stands for, for a balance: "awal bulan" = the day before it starts, otherwise its last day. */
function asOf(s: Span, today: string): string {
  if (/\bawal\b/.test(s.label)) return addD(s.from, -1);
  return s.to > today ? today : s.to;
}

/** The answer to a wallet question (the Query's `wmode` says which kind). */
export function walletAnswer(r: Read, lex: Lex, kit: WalletKit): Answer {
  const q = r.q, today = kit.today, txs = lex.docs.map((d) => d.t); // balances count every book, as in the app
  const { day, rdn } = walletsOf(kit, q.book);
  const named = q.wallets.map((id) => kit.wallets.find((w) => w.id === id)).filter(Boolean) as Wallet[];
  const name = (id: string) => kit.wallets.find((w) => w.id === id)?.name || goneName(id) || (id.startsWith('debt:') ? 'utang' : id.startsWith('inv') ? 'investasi' : id);
  const sp = q.spans.filter((s) => s.unit !== 'wd' && s.unit !== 'all' && s.unit !== 'now')[0];
  const mode = q.wmode || 'balance';
  const how = [...kit.howBase];

  /* ---- balance now, or on a past day */
  if (mode === 'balance') {
    const at = sp ? asOf(sp, today) : undefined;
    // "awal bulan ini" is the balance before 1 Des starts: shown as 1 Des
    const when = at ? `${sp!.label.replace(/ \(.*\)$/, '')} (${fmtDay(/\bawal\b/.test(sp!.label) ? sp!.from : at, today)})` : 'sekarang';
    if (named.length === 1) {
      const w = named[0], v = balanceAt(txs, w, at), now = balanceAt(txs, w);
      let text = `${kit.Hey(`saldo ${w.name} ${when} ${rs(v)}`)}${v < 0 ? ' — minus, mungkin ada catatan yang kurang' : ''}.`;
      if (at) { const d = now - v; text += ` Sekarang ${rs(now)}${Math.abs(d) >= 1 ? ` (${d > 0 ? 'naik' : 'turun'} ${rs(Math.abs(d))})` : ''}.`; }
      else {
        const last = txs.filter((t) => t.wallet === w.id || t.to === w.id).sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : b.createdAt - a.createdAt))[0];
        if (last) text += ` Terakhir dipakai ${sayDay(last.date, today)}: ${quote(last)} ${rs(last.amount)}.`;
        const rc = kit.recon[w.id];
        if (rc) text += ` Terakhir dicocokkan ${fmtDay(localDate(rc.at), today)}${rc.gap ? ` (selisih ${rs(rc.gap)}, sudah disesuaikan)` : ' (pas)'}.`;
      }
      return { kind: 'ok', text, big: rs(v), bigSub: `${w.name} · ${when}`, tone: v < 0 ? 'bad' : 'flat', wallets: [row(w, v, w.group)], how: [...how, `Saldo = saldo awal ${rx(w.init)} + semua uang masuk − keluar ± transfer${at ? ` sampai ${fmtDay(at, today)}` : ''}, sama seperti di Dompet.`], next: [{ label: 'Masuk-keluar bulan ini', ask: `masuk keluar ${w.name} bulan ini` }, { label: 'Semua dompet', ask: 'saldo semua dompet' }] };
    }
    const list = (named.length ? named : day).map((w) => ({ w, v: balanceAt(txs, w, at) }));
    const total = list.reduce((s, x) => s + x.v, 0);
    const shown = list.slice().sort((a, b) => b.v - a.v);
    let text = `${kit.Hey(`total saldo dompetmu ${when} ${rs(total)}`)}: ${shown.map((x) => `${x.w.name} ${rs(x.v)}`).join(', ')}.`;
    const neg = shown.filter((x) => x.v < 0);
    if (neg.length) text += ` ${neg.map((x) => x.w.name).join(', ')} minus — mungkin ada catatan yang kurang.`;
    if (!named.length && rdn.length) { const c = rdn.reduce((s, w) => s + balanceAt(txs, w, at), 0); if (Math.abs(c) >= 1) text += ` Kas di sekuritas (${rdn.map((w) => w.name).join(', ')}) ${rs(c)} dihitung terpisah.`; }
    if (at) { const now = list.reduce((s, x) => s + balanceAt(txs, x.w), 0), d = now - total; text += ` Sekarang ${rs(now)}${Math.abs(d) >= 1 ? ` (${d > 0 ? 'naik' : 'turun'} ${rs(Math.abs(d))})` : ''}.`; }
    return {
      kind: 'ok', text, big: rs(total), bigSub: `${list.length} dompet · ${when}`, tone: total < 0 ? 'bad' : 'flat',
      wallets: shown.map((x) => row(x.w, x.v, x.w.group)),
      how: [...how, 'Sama dengan angka total di Beranda: dompet harian (tunai, bank, e-wallet) buku ini; kas di sekuritas dan investasi nggak ikut.', `Saldo tiap dompet = saldo awal + uang masuk − keluar ± transfer${at ? ` sampai ${fmtDay(at, today)}` : ''}.`],
      next: [{ label: 'Paling banyak keluar dari mana?', ask: 'paling banyak keluar dari dompet mana' }, { label: 'Biaya admin bulan ini', ask: 'biaya admin bulan ini berapa' }],
    };
  }

  // the period for the rest: the one named, else this month (or the last 30 days early in the month)
  const per = rankPeriod(q, today);
  const span = per.span, lbl = span.label.replace(/ \(.*\)$/, ''), to = span.to > today ? today : span.to;
  const inP = (t: Tx) => t.date >= span.from && t.date <= to && (q.book === 'all' || (t.book || 'pribadi') === q.book);
  const note = per.note ? ' ' + per.note : '';

  /* ---- money in and out of one wallet: income, spending, fees, and transfers kept apart */
  if (mode === 'flow') {
    const w = named[0];
    if (!w) return { kind: 'unknown', text: 'Dompet yang mana? Coba misalnya “masuk keluar GoPay bulan ini”.', how };
    const ts = txs.filter((t) => inP(t) && (t.wallet === w.id || t.to === w.id));
    const s = (f: (t: Tx) => boolean) => ts.filter(f).reduce((a, t) => a + t.amount, 0);
    const inc = s((t) => t.type === 'in'), tin = ts.filter((t) => t.type === 'tf' && t.to === w.id), tout = ts.filter((t) => t.type === 'tf' && t.wallet === w.id);
    const fee = s((t) => t.type === 'out' && t.cat === 'biaya'), spend = s((t) => t.type === 'out' && t.cat !== 'biaya');
    const sum = (l: Tx[]) => l.reduce((a, t) => a + t.amount, 0);
    const start = balanceAt(txs, w, addD(span.from, -1)), end = balanceAt(txs, w, to);
    const from = (l: Tx[], dir: 'from' | 'to') => { const m = new Map<string, number>(); for (const t of l) { const k = dir === 'from' ? t.wallet : t.to!; m.set(k, (m.get(k) || 0) + t.amount); } return [...m.entries()].sort((a, b) => b[1] - a[1]).map(([k, v]) => `${dir === 'from' ? 'dari' : 'ke'} ${name(k)} ${rs(v)}`).join(', '); };
    const parts = [
      `masuk ${rs(inc + sum(tin))}${inc && tin.length ? ` (pemasukan ${rs(inc)}, transfer ${from(tin, 'from')})` : tin.length ? ` (transfer ${from(tin, 'from')})` : ''}`,
      `keluar ${rs(spend + fee + sum(tout))}${spend + fee || tout.length ? ` (${[spend ? `pengeluaran ${rs(spend)}` : '', fee ? `biaya admin ${rs(fee)}` : '', tout.length ? `transfer ${from(tout, 'to')}` : ''].filter(Boolean).join(', ')})` : ''}`,
    ];
    return {
      kind: ts.length ? 'ok' : 'empty', text: `${kit.Hey(`${w.name} ${lbl}`)}: ${parts.join('; ')}. Saldo ${rs(start)} → ${rs(end)}.${note}`,
      big: `${end - start >= 0 ? '+' : '−'}${rs(Math.abs(end - start))}`, bigSub: `${w.name} · ${rs(start)} → ${rs(end)}`, tone: 'flat',
      wallets: [row(w, end, `${fmtDay(span.from, today)} ${rs(start)} → ${rs(end)}`)],
      how: [...how, `${fmtDay(span.from, today)} sampai ${fmtDay(to, today)}: ${ts.length} transaksi. Transfer antardompet ditulis terpisah dari pemasukan dan pengeluaran.`],
      next: [{ label: `Saldo ${w.name}`, ask: `saldo ${w.name}` }, { label: 'Paling banyak keluar dari mana?', ask: `paling banyak keluar dari dompet mana ${lbl}` }],
    };
  }

  /* ---- which wallet the spending came from (spending only, as Rekap) */
  if (mode === 'rank') {
    const m = new Map<string, number>();
    for (const t of txs) if (inP(t) && t.type === 'out' && t.cat && !t.adj && t.cat !== 'selisih') m.set(t.wallet, (m.get(t.wallet) || 0) + t.amount);
    const ranked = [...m.entries()].sort((a, b) => b[1] - a[1]), tot = ranked.reduce((s, x) => s + x[1], 0);
    if (!ranked.length) return { kind: 'empty', text: `${kit.Hey(`${lbl} belum ada pengeluaran`)}.${note}`, how };
    const pct = (v: number) => Math.round((v / tot) * 100);
    const [w0, v0] = ranked[0];
    return {
      kind: 'ok', text: `${kit.Hey(`${lbl} paling banyak keluar dari ${name(w0)}`)}: ${rs(v0)} (${pct(v0)}%).${ranked.length > 1 ? ` Lalu ${ranked.slice(1, 5).map(([k, v]) => `${name(k)} ${rs(v)} (${pct(v)}%)`).join(', ')}.` : ''}${note}`,
      big: name(w0), bigSub: `${rs(v0)} · ${pct(v0)}% ${lbl}`, tone: 'flat',
      bars: { unit: '', title: `Pengeluaran per dompet · ${lbl}`, items: ranked.slice(0, 6).map(([k, v], i) => ({ label: name(k), v: Math.round(v), sub: `${pct(v)}%`, hot: i === 0 })) },
      how: [...how, 'Hanya pengeluaran (seperti Rekap); transfer antardompet dan selisih saldo nggak dihitung.'],
      next: [{ label: `Masuk-keluar ${name(w0)}`, ask: `masuk keluar ${name(w0)} ${lbl}` }],
    };
  }

  /* ---- admin fees, with the route that cost the most */
  if (mode === 'fees') {
    const byId = new Map(txs.map((t) => [t.id, t]));
    const fees = txs.filter((t) => inP(t) && t.type === 'out' && t.cat === 'biaya' && (!named.length || named.some((w) => w.id === t.wallet)));
    const total = fees.reduce((s, t) => s + t.amount, 0);
    if (!fees.length) return { kind: 'ok', text: `${kit.Hey(`${lbl} belum ada biaya admin`)} 🎉${note}`, big: 'Rp0', bigSub: `biaya admin · ${lbl}`, tone: 'good', how };
    const routes = new Map<string, { from: string; to: string; total: number; n: number }>();
    for (const f of fees) { const tf = f.feeOf ? byId.get(f.feeOf) : undefined; if (!tf || !tf.to) continue; const k = tf.wallet + '>' + tf.to, e = routes.get(k) || { from: tf.wallet, to: tf.to, total: 0, n: 0 }; e.total += f.amount; e.n++; routes.set(k, e); }
    const rs2 = [...routes.values()].sort((a, b) => b.total - a.total || b.n - a.n);
    let text = `${kit.Hey(`${lbl} biaya admin ${rs(total)}`)} dari ${fees.length}x.`;
    if (rs2.length) { const t0 = rs2[0]; text += ` Paling banyak ${name(t0.from)} → ${name(t0.to)}: ${rs(t0.total / t0.n)} tiap kali, ${t0.n}x = ${rs(t0.total)}.`; if (rs2.length > 1) text += ` Lalu ${rs2.slice(1, 3).map((x) => `${name(x.from)} → ${name(x.to)} ${rs(x.total)} (${x.n}x)`).join(', ')}.`; }
    const other = fees.length - rs2.reduce((s, x) => s + x.n, 0);
    if (other > 0) text += ` ${other} biaya lain bukan dari transfer (misal biaya bulanan atau tarik tunai).`;
    return {
      kind: 'ok', text: text + note, big: rs(total), bigSub: `${fees.length}x · ${lbl}`, tone: 'flat',
      bars: rs2.length > 1 ? { unit: '', title: `Biaya admin per rute · ${lbl}`, items: rs2.slice(0, 5).map((x, i) => ({ label: `${name(x.from)} → ${name(x.to)}`, v: Math.round(x.total), sub: `${x.n}x`, hot: i === 0 })) } : undefined,
      how: [...how, 'Biaya admin = pengeluaran kategori Biaya & admin; rutenya dari transfer yang dikenai biaya.'],
      next: [{ label: 'Bulan lalu', ask: 'biaya admin bulan lalu' }, { label: 'Top up berapa kali?', ask: `top up berapa kali ${lbl}` }],
    };
  }

  /* ---- transfers between own wallets (top-ups) */
  if (mode === 'transfers') {
    const tfs = txs.filter((t) => t.type === 'tf' && !t.debt && !t.inv && inP(t) && (!named.length || named.some((w) => w.id === t.to || w.id === t.wallet)))
      .sort((a, b) => (a.date < b.date ? 1 : -1));
    const into = named.length === 1 ? named[0] : null;
    const what = into ? `transfer/top up ke atau dari ${into.name}` : 'transfer antardompet';
    if (!tfs.length) return { kind: 'empty', text: `${kit.Hey(`${lbl} belum ada ${what}`)}.${note}`, how };
    const total = tfs.reduce((s, t) => s + t.amount, 0), last = tfs[0];
    const routes = new Map<string, { k: string; n: number; v: number }>();
    for (const t of tfs) { const k = `${name(t.wallet)} → ${name(t.to!)}`, e = routes.get(k) || { k, n: 0, v: 0 }; e.n++; e.v += t.amount; routes.set(k, e); }
    const rr = [...routes.values()].sort((a, b) => b.v - a.v);
    if (q.wlast) {
      return { kind: 'ok', text: `${kit.Hey(`terakhir ${what.replace('transfer/top up ke atau dari', 'top up/transfer')} ${sayDay(last.date, today)}`)}: ${name(last.wallet)} → ${name(last.to!)} ${rs(last.amount)}.`, big: fmtDay(last.date, today), bigSub: `${name(last.wallet)} → ${name(last.to!)} · ${rs(last.amount)}`, tone: 'flat', how };
    }
    return {
      kind: 'ok', text: `${kit.Hey(`${lbl} ada ${tfs.length}x ${what}`)}, total ${rs(total)}: ${rr.slice(0, 4).map((x) => `${x.k} ${rs(x.v)} (${x.n}x)`).join(', ')}. Terakhir ${fmtDay(last.date, today)} ${rs(last.amount)}.${note}`,
      big: `${tfs.length}x`, bigSub: `${rs(total)} · ${lbl}`, tone: 'flat',
      how: [...how, 'Transfer antardompet sendiri (termasuk top up e-wallet); bukan pengeluaran, jadi nggak masuk total pengeluaran.'],
      next: [{ label: 'Biaya admin-nya?', ask: `biaya admin ${lbl}` }],
    };
  }

  /* ---- the balance check */
  const want = named.length ? named : day;
  const checked = want.map((w) => ({ w, rc: kit.recon[w.id] })).filter((x) => x.rc).sort((a, b) => b.rc!.at - a.rc!.at);
  const adj = txs.filter((t) => (t.adj || t.cat === 'selisih' || t.cat === 'selisih_in') && inP(t) && (!named.length || named.some((w) => w.id === t.wallet)));
  const adjSum = adj.reduce((s, t) => s + (t.type === 'in' ? t.amount : -t.amount), 0);
  if (!checked.length) {
    return { kind: 'ok', text: `${kit.Hey(`${named.length ? named.map((w) => w.name).join(', ') : 'dompetmu'} belum pernah dicocokkan`)} dengan saldo asli di bank/e-wallet. Bisa lewat tombol “Samakan saldo” di Dompet.`, how };
  }
  const never = want.filter((w) => !kit.recon[w.id]);
  const line = (x: (typeof checked)[0]) => `${x.w.name} ${fmtDay(localDate(x.rc!.at), today)}${x.rc!.gap ? ` (selisih ${x.rc!.gap > 0 ? '+' : '−'}${rs(Math.abs(x.rc!.gap))})` : ' (pas)'}`;
  const oldest = checked[checked.length - 1], age = daysFrom(localDate(oldest.rc!.at), today);
  let text = `${kit.Hey('terakhir cocokkan saldo')}: ${checked.slice(0, 5).map(line).join(', ')}.`;
  if (never.length) text += ` Belum pernah: ${never.map((w) => w.name).join(', ')}.`;
  if (adj.length) text += ` ${cap(lbl)} ada ${adj.length}x penyesuaian, totalnya ${adjSum >= 0 ? '+' : '−'}${rs(Math.abs(adjSum))}.`;
  if (age > 14) text += ` ${oldest.w.name} sudah ${age} hari nggak dicocokkan.`;
  return {
    kind: 'ok', text, big: fmtDay(localDate(checked[0].rc!.at), today), bigSub: 'cocokkan saldo terakhir', tone: 'flat',
    wallets: checked.map((x) => row(x.w, balanceAt(txs, x.w), `dicocokkan ${fmtDay(localDate(x.rc!.at), today)}${x.rc!.gap ? '' : ' · pas'}`)),
    how: [...how, 'Dari riwayat “Samakan saldo” di Dompet; selisih yang disesuaikan dicatat sebagai “Selisih saldo”.'],
    next: [{ label: 'Saldo semua dompet', ask: 'saldo semua dompet' }],
  };
}
