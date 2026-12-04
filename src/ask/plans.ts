// Dwit's plans (stage 3d): budgets (what is left, safe per day, the pace against the month and where it ends up),
// savings goals (saved so far, when at the pace of the last 3 months, what the deadline needs), debts and money lent
// (left, paid, instalment → payoff month, due date → monthly need), and the instalment ratio. The same sums as the
// app (budgetSummary, goal and debt helpers). Pure: no storage or UI.
import type { Tx } from '../model.ts';
import { CATS } from '../model.ts';
import { budgetSummary } from '../budget.ts';
import { debtLeft, debtPaid, etaMonths, goalLeft, goalPct, goalSaved, monthlyInstalments, monthlyNeed, monthsLeft, type Debt, type Goal } from '../plan.ts';
import { stats } from '../stats.ts';
import { norm, rs, rx } from './text.ts';
import { addM, BULAN, fmtDay } from './when.ts';
import type { Lex } from './lexicon.ts';
import type { Answer } from './say.ts';
import type { Read } from './parse.ts';

export interface PlanKit {
  Hey: (s: string) => string; today: string; howBase: string[];
  budgets: Record<string, number>; goals: Goal[]; debts: Debt[];
}
type Prog = NonNullable<Answer['progress']>[number];
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const pc = (x: number) => `${Math.round(x * 100)}%`;
const monthName = (iso: string) => `${BULAN[Number(iso.slice(5, 7)) - 1].slice(0, 3)} ${iso.slice(0, 4)}`;
/** Words of a name that pick it out ("Dana darurat" → dana, darurat; "Kredit motor" → kredit, motor). */
const nameWords = (s: string) => norm(s).split(' ').filter((w) => w.length >= 3 && !/^(dan|untuk|buat|yang|uang|dari)$/.test(w));
const GENERIC = /^(dana|kredit|utang|hutang|pinjam|pinjaman|target|tabungan|cicilan|bayar|beli)$/;
/** A goal or debt named in the question: one of its own words ("darurat", "motor", "ani"), or all of them. */
const mentions = (text: string, name: string) => {
  const ws = nameWords(name), has = (w: string) => (' ' + text + ' ').includes(' ' + w + ' ');
  const own = ws.filter((w) => !GENERIC.test(w));
  return own.length ? own.some(has) : ws.length > 0 && ws.every(has);
};

/** The answer to a budget, goal or debt question (the Query's `pmode` says which). */
export function planAnswer(r: Read, lex: Lex, kit: PlanKit): Answer {
  const q = r.q, today = kit.today, mode = q.pmode || 'budgets', how = [...kit.howBase];
  const txs: Tx[] = lex.docs.map((d) => d.t).filter((t) => q.book === 'all' || (t.book || 'pribadi') === q.book);
  const mk = today.slice(0, 7);

  /* ---- budgets */
  if (mode === 'budget' || mode === 'budgets') {
    const lim = Object.entries(kit.budgets || {}).filter(([, v]) => v > 0);
    if (!lim.length) return { kind: 'ok', text: `${kit.Hey('kamu belum pasang anggaran')}. Bisa di Rekap → Anggaran; nanti aku bisa bilang sisa dan amannya per hari.`, how };
    const st = stats(txs, mk), s = budgetSummary(kit.budgets, st.byCat, mk, today);
    const days = Number(today.slice(8)), dim = new Date(Number(mk.slice(0, 4)), Number(mk.slice(5, 7)), 0).getDate();
    const row = (l: (typeof s.lines)[0]): Prog => ({ id: l.cat, kind: 'budget', label: CATS[l.cat]?.n || l.cat, sub: `${rs(l.spent)} dari ${rs(l.limit)}`, v: l.spent, max: l.limit, tone: l.level === 2 ? 'over' : l.level === 1 || l.ahead ? 'warn' : 'ok' });
    const cats = q.units.map((u) => (u.k === 'w' ? '' : u.cat)).filter(Boolean);
    if (mode === 'budget' && cats.length) {
      const cat = cats[0], l = s.lines.find((x) => x.cat === cat), name = CATS[cat]?.n || cat;
      if (!l) return { kind: 'ok', text: `${kit.Hey(`${name} belum punya anggaran`)}. Bulan ini sudah keluar ${rs(st.byCat[cat] || 0)}. Bisa dipasang di Rekap → Anggaran.`, how };
      let text: string;
      if (l.level === 2) text = `${kit.Hey(`anggaran ${name} sudah lewat ${rs(-l.left)}`)}: terpakai ${rs(l.spent)} dari ${rs(l.limit)} (${pc(l.used)}).`;
      else {
        text = `${kit.Hey(`sisa anggaran ${name} ${rs(l.left)}`)} dari ${rs(l.limit)} (terpakai ${pc(l.used)})${l.perDay ? `, aman dipakai ${rs(l.perDay)} sehari sampai akhir bulan` : ''}.`;
        // the pace: spending faster than the month passes, and where it ends up if it goes on like this
        if (l.ahead && l.pace > 0) {
          const end = l.spent / l.pace;
          text += ` Lajunya lebih cepat dari waktu: sudah ${pc(l.used)} padahal bulan baru jalan ${pc(l.pace)}; kalau begini terus akhir bulan sekitar ${rs(end)}${end > l.limit ? `, lewat ${rs(end - l.limit)}` : ''}.`;
        } else if (l.pace < 1) text += ` Masih sesuai laju (bulan sudah jalan ${pc(l.pace)}).`;
      }
      if (days <= 3 && l.pace < 1) text += ` Bulan baru ${days} hari, jadi lajunya belum banyak berarti.`;
      // a subcategory has no budget of its own: it counts in its category's
      const su = q.units.find((u) => u.k === 'sub');
      if (su && su.k === 'sub') text = `${su.sub} ikut anggaran ${name}. ${text}`;
      return {
        kind: 'ok', text, big: l.level === 2 ? `−${rs(-l.left)}` : rs(l.left), bigSub: `sisa anggaran ${name} · ${mk === today.slice(0, 7) ? 'bulan ini' : mk}`, tone: l.level === 2 ? 'bad' : l.level === 1 || l.ahead ? 'flat' : 'good',
        progress: [row(l)], how: [...how, 'Sama dengan kartu Anggaran di Rekap: pengeluaran kategori itu bulan ini dibanding batasnya.', `Aman per hari = sisa ÷ ${dim - days + 1} hari tersisa; laju = bagian bulan yang sudah lewat.`],
        next: [{ label: 'Semua anggaran', ask: 'aman nggak anggaran bulan ini' }],
      };
    }
    const watch = s.lines.filter((l) => l.level >= 1 || l.ahead), fine = s.lines.length - watch.length;
    const line = (l: (typeof s.lines)[0]) => l.level === 2 ? `${CATS[l.cat]?.n || l.cat} sudah lewat ${rs(-l.left)} (${pc(l.used)})` : l.level === 1 ? `${CATS[l.cat]?.n || l.cat} hampir habis (${pc(l.used)}, sisa ${rs(l.left)})` : `${CATS[l.cat]?.n || l.cat} terlalu cepat (${pc(l.used)} padahal bulan baru jalan ${pc(l.pace)})`;
    let text = watch.length
      ? `${kit.Hey(`bulan ini ${watch.length} anggaran perlu dilihat`)}: ${watch.map(line).join('; ')}.${fine ? ` ${fine} lainnya aman.` : ''}`
      : `${kit.Hey(`semua ${s.lines.length} anggaran masih aman`)} 👍`;
    text += ` Total sisa anggaran ${rs(s.left)} dari ${rs(s.limit)}${s.perDay ? `, aman ${rs(s.perDay)} sehari` : ''}.`;
    if (days <= 3) text += ` Bulan baru ${days} hari, jadi lajunya belum banyak berarti.`;
    return {
      kind: 'ok', text, big: rs(s.left), bigSub: `sisa dari ${rs(s.limit)} · ${pc(s.used)} terpakai`, tone: watch.some((l) => l.level === 2) ? 'bad' : watch.length ? 'flat' : 'good',
      progress: s.lines.map(row), how: [...how, 'Sama dengan kartu Anggaran di Rekap. “Hampir habis” = terpakai ≥ 80%; “terlalu cepat” = terpakai lebih dari 10 poin di atas bagian bulan yang sudah lewat.'],
      next: s.lines.slice(0, 2).map((l) => ({ label: `Sisa ${CATS[l.cat]?.n || l.cat}`, ask: `sisa anggaran ${(CATS[l.cat]?.n || l.cat).toLowerCase()}` })),
    };
  }

  /* ---- savings goals */
  if (mode === 'goal') {
    const gs = kit.goals;
    if (!gs.length) return { kind: 'ok', text: `${kit.Hey('kamu belum bikin target tabungan')}. Bisa di Dompet → Target tabungan.`, how };
    const picked = gs.filter((g) => mentions(r.norm, g.name));
    const row = (g: Goal): Prog => ({ id: g.id, kind: 'goal', label: g.name, sub: `${rs(goalSaved(g))} dari ${rs(g.target)}${g.deadline ? ` · tenggat ${fmtDay(g.deadline, today)}` : ''}`, v: goalSaved(g), max: g.target, tone: g.done || goalLeft(g) === 0 ? 'done' : 'ok', color: g.color });
    const about = (g: Goal) => {
      if (g.done || goalLeft(g) === 0) return `${g.name} sudah tercapai 🎉 (${rs(goalSaved(g))}).`;
      const eta = etaMonths(g, today), need = monthlyNeed(g, today);
      const pace = g.log.filter((e) => e.date >= addM(today.slice(0, 8) + '01', -3)).reduce((s, e) => s + e.amount, 0) / 3;
      let t = `${g.name} terkumpul ${rs(goalSaved(g))} dari ${rs(g.target)} (${pc(goalPct(g))}), kurang ${rs(goalLeft(g))}.`;
      t += eta ? ` Dengan laju 3 bulan terakhir (${rs(pace)}/bulan) tercapai sekitar ${monthName(addM(today, eta))}.` : ' 3 bulan terakhir belum ada yang disisihkan, jadi belum bisa kuperkirakan kapan tercapai.';
      if (g.deadline) t += ` Tenggat ${fmtDay(g.deadline, today)}: perlu ${rs(need)}/bulan biar tepat waktu${eta && monthsLeft(g.deadline, today) < eta ? ' — lebih cepat dari laju sekarang' : ''}.`;
      return t;
    };
    const list = picked.length ? picked : gs.filter((g) => !g.done);
    const text = list.length === 1 ? kit.Hey(about(list[0]).replace(/^./, (c) => c.toLowerCase())) : `${kit.Hey(`kamu punya ${list.length} target`)}: ${list.map((g) => `${g.name} ${pc(goalPct(g))} (kurang ${rs(goalLeft(g))})`).join(', ')}.`;
    const g0 = list[0];
    return {
      kind: 'ok', text, big: list.length === 1 ? pc(goalPct(g0)) : rs(list.reduce((s, g) => s + goalSaved(g), 0)), bigSub: list.length === 1 ? `${g0.name} · ${rs(goalSaved(g0))} dari ${rs(g0.target)}` : 'terkumpul di semua target', tone: 'flat',
      progress: list.map(row), how: [...how, 'Terkumpul = semua yang disisihkan dikurangi yang diambil; laju = rata-rata disisihkan per bulan, 3 bulan terakhir; kebutuhan per bulan = kurangnya ÷ bulan sampai tenggat (sama dengan di Dompet).'],
      next: list.length > 1 ? list.slice(0, 2).map((g) => ({ label: `${g.name} kapan tercapai?`, ask: `target ${g.name.toLowerCase()} kapan tercapai` })) : [{ label: 'Semua target', ask: 'target tabunganku' }],
    };
  }

  /* ---- instalment ratio */
  if (mode === 'dsr') {
    const inst = monthlyInstalments(kit.debts, txs);
    if (!inst) return { kind: 'ok', text: `${kit.Hey('kamu nggak punya cicilan bulanan yang masih berjalan')} 👍`, how };
    const months = [1, 2, 3].map((i) => addM(today.slice(0, 8) + '01', -i).slice(0, 7));
    const incs = months.map((m) => stats(txs, m).inc).filter((v) => v > 0);
    const avg = incs.length ? incs.reduce((a, b) => a + b, 0) / incs.length : 0;
    const ratio = avg ? inst / avg : null;
    const names = kit.debts.filter((d) => d.kind === 'utang' && d.monthly > 0 && debtLeft(d, txs) > 0).map((d) => `${d.name} ${rs(Math.min(d.monthly, debtLeft(d, txs)))}`).join(', ');
    const text = ratio === null
      ? `${kit.Hey(`cicilanmu ${rs(inst)}/bulan`)} (${names}), tapi 3 bulan terakhir belum ada pemasukan buat dibandingkan. Patokan aman: maksimal 30% dari pemasukan.`
      : `${kit.Hey(`cicilanmu ${rs(inst)}/bulan = ${pc(ratio)} dari pemasukan rata-rata 3 bulan (${rs(avg)})`)} — ${ratio <= 0.3 ? 'masih di bawah batas aman 30%' : ratio <= 0.4 ? 'sudah di atas 30%, mulai berat' : 'jauh di atas batas aman 30%'}. Rinciannya: ${names}.`;
    return {
      kind: 'ok', text, big: ratio === null ? rs(inst) : pc(ratio), bigSub: ratio === null ? 'cicilan per bulan' : `cicilan ${rs(inst)} ÷ pemasukan ${rs(avg)}`, tone: ratio === null ? 'flat' : ratio <= 0.3 ? 'good' : 'bad',
      how: [...how, 'Cicilan = jumlah cicilan bulanan utang yang masih berjalan; pemasukan = rata-rata 3 bulan penuh terakhir. (Catatan perencana di Rekap memakai pemasukan bulan berjalan.)', `Persisnya ${rx(inst)} per bulan.`],
      next: [{ label: 'Semua utang', ask: 'utangku berapa saja' }],
    };
  }

  /* ---- debts and money lent */
  const ds = kit.debts;
  if (!ds.length) return { kind: 'ok', text: `${kit.Hey('kamu nggak punya catatan utang atau piutang')} 👍`, how };
  const lentQ = /\b(piutang|utang ke (saya|aku)|pinjam(an)? (dari )?saya|minjem ke saya|yang (masih )?(utang|ngutang|hutang)|ditagih|tagih)\b/.test(r.norm);
  const picked = ds.filter((d) => mentions(r.norm, d.name));
  const list = (picked.length ? picked : ds.filter((d) => (lentQ ? d.kind === 'piutang' : d.kind === 'utang') || (!lentQ && !ds.some((x) => x.kind === 'utang')))).filter((d) => picked.length || debtLeft(d, txs) > 0);
  const row = (d: Debt): Prog => { const left = debtLeft(d, txs), paid = debtPaid(d, txs); return { id: d.id, kind: 'debt', label: d.kind === 'utang' ? d.name : `${d.name} (piutang)`, sub: `sisa ${rs(left)} dari ${rs(d.amount)}${d.due ? ` · jatuh tempo ${fmtDay(d.due, today)}` : ''}`, v: paid, max: d.amount, tone: left === 0 ? 'done' : 'ok' }; };
  const about = (d: Debt) => {
    const left = debtLeft(d, txs), paid = debtPaid(d, txs), n = txs.filter((t) => t.debt === d.id && !t.debtInit).length;
    if (!left) return d.kind === 'utang' ? `Utang ${d.name} sudah lunas 🎉 (${rs(d.amount)}).` : `${d.name} sudah melunasi ${rs(d.amount)} 🎉.`;
    let t = d.kind === 'utang'
      ? `Sisa utang ${d.name} ${rs(left)} dari ${rs(d.amount)} (${paid ? `sudah dibayar ${rs(paid)}, ${n}x` : 'belum ada pembayaran'}).`
      : `${d.name} masih utang ke kamu ${rs(left)} dari ${rs(d.amount)} (${paid ? `sudah dikembalikan ${rs(paid)}, ${n}x` : 'belum ada pengembalian'}).`;
    if (d.monthly > 0) { const m = Math.ceil(left / d.monthly); t += ` Cicilan ${rs(d.monthly)}/bulan → lunas sekitar ${monthName(addM(today, m))}${m > 1 ? ` (${m} bulan lagi)` : ''}.`; }
    if (d.due) { const ml = monthsLeft(d.due, today); t += d.due < today ? ` Jatuh tempo ${fmtDay(d.due, today)} sudah lewat.` : ` Jatuh tempo ${fmtDay(d.due, today)}${ml ? ` — perlu ${rs(Math.ceil(left / ml / 1000) * 1000)}/bulan biar tepat waktu` : ''}.`; }
    return t;
  };
  if (!list.length) return { kind: 'ok', text: `${kit.Hey(lentQ ? 'nggak ada yang masih utang ke kamu' : 'kamu nggak punya utang yang tersisa')} 👍`, how };
  const totalLeft = list.reduce((s, d) => s + debtLeft(d, txs), 0);
  const text = list.length === 1 ? about(list[0]) : `${kit.Hey(lentQ ? `ada ${list.length} orang yang masih utang ke kamu, total ${rs(totalLeft)}` : `utangmu total ${rs(totalLeft)}`)}: ${list.map((d) => `${d.name} ${rs(debtLeft(d, txs))}${d.due ? ` (jatuh tempo ${fmtDay(d.due, today)})` : ''}`).join(', ')}.`;
  return {
    kind: 'ok', text: list.length === 1 ? kit.Hey(text.replace(/^./, (c) => c.toLowerCase())) : text, big: rs(totalLeft), bigSub: list.length === 1 ? `sisa · ${list[0].name}` : lentQ ? 'piutang tersisa' : 'utang tersisa', tone: 'flat',
    progress: list.map(row), how: [...how, 'Sisa = jumlah pinjaman − semua pembayaran yang tercatat (sama dengan di Dompet → Utang & piutang).'],
    next: lentQ ? [{ label: 'Utangku sendiri', ask: 'utangku berapa saja' }] : [{ label: 'Cicilanku aman?', ask: 'cicilanku aman nggak' }, { label: 'Siapa yang utang ke aku?', ask: 'siapa yang masih utang ke aku' }],
  };
}
void cap;
