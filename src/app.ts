// @ts-nocheck
// UI layer: ported from the approved mockup v2 (D:\ProjekClaude\Keuangan\mockup\v2). It is imperative DOM code with
// the animation layer kept intact; the data, parser and stats modules it calls are strictly typed.
import {
  createIcons, House, ChartPie, Wallet as WalletIcon, Settings as SettingsIcon, Plus, Sparkles, BookOpen, ChevronDown, Eye, EyeOff,
  ArrowDownLeft, ArrowUpRight, ArrowDown, ArrowRight, Keyboard, Utensils, Fuel, ShoppingBag, Zap, HeartPulse, GraduationCap,
  HandHeart, LayoutGrid, Briefcase, Gift, Coins, ArrowLeftRight, Landmark, Smartphone, Banknote, ChevronLeft, ChevronRight,
  PiggyBank, TrendingUp, TrendingDown, ShieldCheck, X, Check, Calendar, Info, Brain, Settings2, Pin, Scale, CheckCheck, Search, History, Merge, Percent, Send, Minus, UserPlus, Inbox, Tag, ArrowDownToLine, ArrowUpFromLine, Cloud, Database, SlidersHorizontal, ChartLine, Lightbulb, Newspaper, Activity, ListChecks, ExternalLink, Languages, Loader, Delete, Copy, Trash2, Lock, Tags,
  CloudUpload, Download, Upload, MonitorSmartphone, Sun, Moon, User, Laptop, Store, Users, Layers, Pointer, Pencil, Palette,
  Presentation, Minimize, Flame, Clapperboard, Camera, ImagePlus, FileSpreadsheet, ScanLine, Receipt, KeyRound, TriangleAlert, RotateCcw,
  ScanFace, PartyPopper, Play, Hourglass, CloudDownload, RefreshCw, LogOut, Mail, LogIn, Repeat, FileDown, SkipForward, CalendarClock, CalendarCheck, ClipboardPen,
  HandCoins, Handshake, Target, Plane, Car, Bike, Heart, Baby, Gem, BriefcaseBusiness, Package, Wrench, ChartCandlestick, Archive, ChartColumn,
  PanelRightClose, LayoutDashboard,
} from 'lucide';
import { allocated, debtDone, debtLeft, debtPaid, etaMonths, goalLeft, goalPct, goalSaved, monthlyNeed, netWorth, openingTx, paymentTx, isDebtWallet, monthlyInstalments, dsr } from './plan.ts';
import { budgetSummary, levelOf, newAlerts, suggestBudgets } from './budget.ts';
import { dueDates, nextAfter, occurrenceTx, ruleFromTx, scheduleLabel } from './recurring.ts';
import { initLock, lockNow, setupPin, verifyPin, pinOn, enableBio, bioAvailable } from './lock.ts';
import { initStories, openStories, storiesReady } from './stories.ts';
import * as cloud from './cloud.ts';
import { scanWithTesseract } from './scan.ts';
import { readWithAI } from './ai-receipt.ts';
import { productLabel, receiptTitle } from './names.ts';
import { ALL_TYPES, ASSET_TYPES, buyByAmount, buyTx, incomeLabel, incomeTx, INV_OPEN, invWallet, isInvWallet, oversold, parseDec, portfolio, position, sellByAmount, sellTx, unitsLabel } from './invest.ts';
import { addMonthsISO, daysLeft, duePays, isMatured, matchPay, migrateAsset, needsDetails, nextPay, rollOver, sbnPayDay, schedule, taxOf, TENORS } from './invfixed.ts';
import { extract, NeedPassword } from './filetext.ts';
import { guessRow, linesToStatement, rowsToStatement } from './statement.ts';
import { KW, kwBest } from './model.ts';
import { buildHistory, histHit } from './smart.ts';
import { buildItemHistory, foldReceipts, groupByCat, itemKey } from './itemcats.ts';
import { feeSummary, foldFees } from './fees.ts';
import { flowCat, flowList, incomeMonths, moves, partsBy, share, total } from './flow.ts';
import { checkWeek, logByMonth, movedSince, reconDue, streak } from './recon.ts';
import { lineShare, splitBill, unitPrice } from './split.ts';
import { annualised, dividendsByYear, positionLevel, series, tech, trendLevel } from './stocktech.ts';
import { linkTerms, termByKey } from './glossary.ts';
import { deskPeriod, deskShow, initDesk, render as renderDesk, showPhone, sync as syncDesk } from './desk.ts';
import { dwitReset, dwitToggle, initDwit } from './dwit.ts';
import { gridHTML, monthSums, pickerHTML, sumsHTML } from './calview.ts';
import { addDays, addMonths, BLN, BULAN, dayLabel, daysIn, digitsOnly, esc, fmtN, HARI, HARI_P, longDate, monthName, pad, pct, rp, shortTxt, toD, todayStr } from './format.ts';
import { BASE_CATS, BOOK_KW, BOOKS, CATS, catsFor, goneColor, goneName, IN_CATS, WALLET_CATALOG, OUT_CATS, WALLET_COLORS, WALLET_ICON } from './model.ts';
import { highlightHTML, learnKey, parseText } from './parser.ts';
import { adjRows, cleanPlan, removeInfo, removePlan } from './walletfix.ts';
import { qtyText } from './qtyparse.ts';
import { fromRows, mEach, mFromTx, mSave, mTotal, qtyStr, readQtyIn, stepQty, toRows, UNITS as Q_UNITS } from './mitems.ts';
import { balance, monthList, stats } from './stats.ts';
import * as store from './store.ts';

const ICONS = {
  House, ChartPie, Wallet: WalletIcon, Settings: SettingsIcon, Plus, Sparkles, BookOpen, ChevronDown, Eye, EyeOff, ArrowDownLeft,
  ArrowUpRight, ArrowDown, ArrowRight, Keyboard, Utensils, Fuel, ShoppingBag, Zap, HeartPulse, GraduationCap, HandHeart, LayoutGrid,
  Briefcase, Gift, Coins, ArrowLeftRight, Landmark, Smartphone, Banknote, ChevronLeft, ChevronRight, PiggyBank, TrendingUp,
  TrendingDown, ShieldCheck, X, Check, Calendar, Info, Brain, Settings2, Pin, Scale, CheckCheck, Search, History, Merge, Percent, Send, Minus, UserPlus, Inbox, Tag, ArrowDownToLine, ArrowUpFromLine, Cloud, Database, SlidersHorizontal, ChartLine, Lightbulb, Newspaper, Activity, ListChecks, ExternalLink, Languages, Loader, Delete, Copy, Trash2, Lock, Tags, CloudUpload, Download, Upload,
  MonitorSmartphone, Sun, Moon, User, Laptop, Store, Users, Layers, Pointer, Pencil, Palette, Presentation, Minimize, Flame, Clapperboard,
  Camera, ImagePlus, FileSpreadsheet, ScanLine, Receipt, KeyRound, TriangleAlert, RotateCcw,
  ScanFace, PartyPopper, Play, Hourglass, CloudDownload, RefreshCw, LogOut, Mail, LogIn, Repeat, FileDown, SkipForward, CalendarClock, CalendarCheck, ClipboardPen,
  HandCoins, Handshake, Target, Plane, Car, Bike, Heart, Baby, Gem, BriefcaseBusiness, Package, Wrench, ChartCandlestick, Archive, ChartColumn,
  PanelRightClose, LayoutDashboard,
};
function icons() { createIcons({ icons: ICONS, attrs: { 'stroke-width': 2.2 } }); }

/* ================= state & data helpers ================= */
const S = {
  flow: 'out', fwSort: 'new', mvR: null, ddF: null,
  idx: 0, pos: 0, mk: null, drill: null, selDay: null, calPick: false, calY: 0, wsel: null, dispTotal: 0,
  mode: 'kalimat', co: null, nl: '', nlOv: {}, nlPick: null, nlCat: null, nlFee: null, lastSig: [], prevMarks: null, editId: null,
  m: null, timers: [], justDragged: false, wall: false, peekDrag: null, confirmFn: null, persisted: false,
  ob: null,
  struk: { phase: 'idle' }, imp: { phase: 'idle', wallet: null, rows: [], pick: null },
};
const $ = (id) => document.getElementById(id);
const app = () => $('app');
const T = () => todayStr();
const reduced = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
const later = (ms, fn) => { const t = setTimeout(fn, ms); S.timers.push(t); return t; };
/** Run fn when an animation finishes, or after `ms` anyway (finish events can stall in background tabs). */
function onEnd(anim, ms, fn) { let done = false; const go = () => { if (done) return; done = true; fn(); }; anim.onfinish = go; setTimeout(go, ms + 150); }
const clearTimers = () => { S.timers.forEach(clearTimeout); S.timers = []; };

const TX = () => store.bookTxs();
/** Everyday wallets (securities cash is investment money: shown under Investasi, not in these totals). */
const WL = () => store.bookWallets().filter((w) => w.group !== 'Sekuritas').sort((a, b) => a.order - b.order);
/** Cash accounts at securities companies (RDN), e.g. "IPOT". */
const BRK = () => store.data.wallets.filter((w) => w.group === 'Sekuritas').sort((a, b) => a.order - b.order);
const brokerCash = () => BRK().reduce((s, w) => s + bal(w), 0);
const BK = () => store.curBook();
const isPersonal = () => BK() === 'pribadi';
const OUTC = () => catsFor(BK(), false);
const INC = () => catsFor(BK(), true);
/** Hero number: total balance in Pribadi; this month's profit in Freelance/Usaha (their money often sits in shared wallets). */
function heroVal() { if (isPersonal()) return totalBalance(); const st = stats(TX(), T().slice(0, 7)); return Math.abs(st.inc - st.out); }
const GHOST = (id) => ({ id, name: goneName(id) || 'Dompet terhapus', short: '?', group: 'Tunai', color: goneColor(id) || '#94A3B8', init: 0, order: 99, aliases: [], book: 'pribadi' });
const W = (id) => store.data.wallets.find((w) => w.id === id) || (isDebtWallet(id) ? debtPseudo(id) : isInvWallet(id) ? invPseudo(id) : GHOST(id));
function invPseudo(id) { const a = store.data.assets.find((x) => 'inv:' + x.id === id); return { ...GHOST(id), name: a ? a.name : id === 'inv-open' ? 'Sudah dimiliki' : 'Aset (dihapus)', color: a ? ASSET_TYPES[a.type].c : '#94A3B8' }; }
function debtPseudo(id) { const d = store.data.debts.find((x) => 'debt:' + x.id === id); return { ...GHOST(id), name: d ? (d.kind === 'utang' ? 'Pinjaman ' : 'Dipinjam ') + d.name : 'Utang (dihapus)', color: d ? DEBT_C[d.kind] : '#94A3B8' }; }
const bal = (w) => balance(store.data.txs, typeof w === 'string' ? W(w) : w);
const totalBalance = () => WL().reduce((s, w) => s + bal(w), 0);
const sorted = (list = TX()) => list.slice().sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : b.createdAt - a.createdAt));
const catOf = (t) => (t.type === 'tf' ? (t.debt ? debtCat(t) : t.inv ? invCat(t) : { n: 'Transfer', c: '#3D7BFF', i: 'arrow-left-right' }) : CATS[t.cat] || CATS.lain);
function invCat(t) { const a = store.data.assets.find((x) => x.id === t.inv), k = a ? ASSET_TYPES[a.type] : null; return { n: 'Investasi', c: k ? k.c : '#2F7CF6', i: k ? k.i : 'chart-candlestick' }; }
function debtCat(t) { const k = store.data.debts.find((x) => x.id === t.debt)?.kind || 'utang'; return { n: k === 'utang' ? 'Utang' : 'Piutang', c: DEBT_C[k], i: k === 'utang' ? 'hand-coins' : 'handshake' }; }
const money = (n) => `<span class="m">${rp(n)}</span>`;
const short = (n) => `<span class="m">${shortTxt(n)}</span>`;
const isCurMonth = (mk) => mk === T().slice(0, 7);
function defaults() {
  const ws = WL();
  const bank = (ws.find((w) => w.group === 'Bank') || ws[0] || GHOST('x')).id;
  const cash = (ws.find((w) => w.group === 'Tunai') || ws.find((w) => w.group === 'E-wallet') || ws[0] || GHOST('x')).id;
  return { bank, cash };
}
const ctx = () => ({ today: T(), learned: store.data.learned, wallets: [...WL(), ...BRK()].map((w) => ({ id: w.id, aliases: w.aliases?.length ? w.aliases : [w.name.toLowerCase()] })), defaults: defaults(), kw: BOOK_KW[BK()] || [], hist: histMap() });
/* derived from all transactions, rebuilt only when the data changed */
let HC = null, HCrev = -1, UC = null, UCrev = -1;
/** Words that keep ending up in one subcategory (only transactions saved since learning started). */
function histMap() { if (HCrev !== store.rev()) { HC = buildHistory(store.data.txs, store.data.settings.histFrom); HCrev = store.rev(); } return HC; }
function subCounts() { if (UCrev !== store.rev()) { UC = {}; for (const t of store.data.txs) if (t.cat && t.sub) UC[t.cat + '|' + t.sub] = (UC[t.cat + '|' + t.sub] || 0) + 1; UCrev = store.rev(); } return UC; }
let FC = null, FCrev = -1;
/** Admin-fee transactions by the transfer they belong to. */
function feeMap() { if (FCrev !== store.rev()) { FC = {}; for (const t of store.data.txs) if (t.feeOf) FC[t.feeOf] = t; FCrev = store.rev(); } return FC; }
/** The fee of a transfer being recorded: typed or picked > remembered for the route > none. */
const FEE_PICKS = [0, 1000, 2500, 6500];
/** A category's subcategories, most used first (ties keep the list order). */
function subsOrd(k) { const c = subCounts(); return CATS[k].subs.map((s, i) => ({ s, i, n: c[k + '|' + s] || 0 })).sort((a, b) => b.n - a.n || a.i - b.i).map((x) => x.s); }
/** Chips after a subcategory row in every picker: add a subcategory here, or manage the category. */
const subTools = (k, where, i = '') => `<button class="chip add" data-a="subNew" data-cat="${k}" data-w="${where}" data-i="${i}"><i data-lucide="plus"></i>Sub baru</button><button class="chip add" data-a="catManage" data-cat="${k}"><i data-lucide="settings-2"></i>Kelola</button>`;
const subChip = (k, sb, on, attrs) => `<button class="chip ${on ? 'on' : ''}" ${attrs} data-lp="sub" data-cat="${k}" data-sub="${esc(sb)}">${esc(sb)}</button>`;
function tfNote(p) {
  const to = W(p.to), from = W(p.wallet);
  if (to.group === 'Sekuritas') return `Isi kas ${to.name}`;
  if (from.group === 'Sekuritas') return `Tarik dana ${from.name}`;
  if (p.note === 'Tarik tunai') return to.group === 'Tunai' ? 'Tarik tunai' : `Tarik ke ${to.name}`;
  if (p.note === 'Tabungan') return `Tabungan ke ${to.name}`;
  return to.group === 'E-wallet' ? `Isi saldo ${to.name}` : `Transfer ke ${to.name}`;
}
const newManual = () => ({ type: 'out', amt: '', cat: OUTC()[0], sub: CATS[OUTC()[0]].subs[0], wallet: defaults().cash, to: defaults().bank, date: T(), note: '', justTyped: false, qty: 1, unit: '', target: 'each', each: '', rows: null });
/* quantities in the manual form (J2): what the keypad fills, and the record's amount */
const mEachMode = (m) => m.type !== 'tf' && !m.rows && (m.qty || 1) !== 1 && (m.target || 'each') === 'each';
const mDigits = (m) => (m.rows ? String(mTotal(m)) : mEachMode(m) ? m.each || '' : m.amt);
const mAmt = (m) => (m.type === 'tf' ? Number(m.amt) || 0 : mTotal(m));

/* ================= odometer + counters ================= */
function odoShape(el, value) {
  const str = rp(value), shape = str.replace(/\d/g, '0');
  if (el.dataset.shape !== shape) {
    el.innerHTML = [...str].map((ch) => (/\d/.test(ch) ? `<span class="od"><span class="od-c">${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `<span>${n}</span>`).join('')}</span></span>` : `<span>${ch}</span>`)).join('');
    el.dataset.shape = shape; void el.offsetWidth;
  }
  return str;
}
function odoZero(el, value, instant) {
  if (!el) return; odoShape(el, value); if (instant) el.classList.add('noanim');
  el.querySelectorAll('.od-c').forEach((c, i) => { c.style.transitionDelay = i * 25 + 'ms'; c.style.transform = 'translateY(0)'; });
  if (instant) { void el.offsetWidth; el.classList.remove('noanim'); }
}
function setOdo(el, value, instant) {
  if (!el) return;
  const str = odoShape(el, value);
  if (instant || reduced()) el.classList.add('noanim');
  const cols = el.querySelectorAll('.od-c'); let k = 0;
  for (const ch of str) { if (/\d/.test(ch)) { const c = cols[k++]; c.style.transitionDelay = (cols.length - k) * 45 + 'ms'; c.style.transform = `translateY(${-Number(ch) * 10}%)`; } }
  if (instant || reduced()) { void el.offsetWidth; el.classList.remove('noanim'); }
}
function countUp(el) {
  const to = Number(el.dataset.count), f = el.dataset.fmt || 'money', pre = el.dataset.pre || '';
  const fmt = (v) => (f === 'short' ? shortTxt(v) : f === 'pct' ? Math.round(v) + '%' : rp(v));
  if (reduced()) { el.textContent = pre + fmt(to); return; }
  const t0 = performance.now(), dur = 900;
  const step = (n) => { const k = Math.min(1, (n - t0) / dur), e = 1 - Math.pow(1 - k, 4); el.textContent = pre + fmt(to * e); if (k < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}

/* ================= views ================= */
/** o.date: show the date in the row (lists that are not grouped by day). */
function txRow(t, o) {
  const when = o?.date ? `${dayLabel(t.date, T())} · ` : '';
  if (t.parts) {
    const tot = t.parts.reduce((a, x) => a + x.amount, 0), cats = [...new Set(t.parts.map((x) => x.cat))];
    return `<button class="tx rc-row${t.fresh ? ' fresh' : ''}" data-a="rcptOpen" data-id="${t.rcpt}"><span class="ic rc-stack" style="--c:${CATS[cats[0]]?.c || '#94A3B8'};--c2:${CATS[cats[1]]?.c || '#94A3B8'}"><i data-lucide="receipt"></i></span><span class="tx-main"><b>${esc(t.rcptName || 'Struk')}</b><small>${when}${t.parts.length} kategori · ${esc(cats.map((c) => CATS[c]?.n || c).join(', '))}</small></span><span class="amt out">−${money(tot)}</span></button>`;
  }
  const c = catOf(t), w = W(t.wallet), sign = t.type === 'in' ? '+' : t.type === 'out' ? '−' : '';
  const fee = t.type === 'tf' ? feeMap()[t.id] : null;
  const its = t.items || [], qty = its.length === 1 && (its[0].qty || 1) !== 1 ? `${qtyText(its[0], money)} · ` : its.length > 1 && !/\d+ barang/.test(t.note || '') ? `${its.length} barang · ` : '';
  const meta = t.type === 'tf' ? `${esc(w.name)} → ${esc(W(t.to).name)}${fee ? ` <span class="fee-tag">+ admin ${money(fee.amount)}</span>` : ''}` : `${qty}${esc(t.sub)} · ${esc(w.name)}${t.split ? ` <span class="fee-tag">· bagi ${t.split.n}</span>` : ''}${t.from ? ` <span class="fee-tag">· dari ${esc(t.from)}</span>` : ''}`;
  return `<button class="tx${t.fresh ? ' fresh' : ''}" data-a="tx" data-id="${t.id}"><span class="ic" style="--c:${c.c}"><i data-lucide="${c.i}"></i></span><span class="tx-main"><b>${t.fixed ? '<i data-lucide="lock" class="fx-ic" aria-label="Pengeluaran tetap"></i>' : ''}${esc(t.note)}</b><small>${t.rec ? '<i data-lucide="repeat" class="rec-ic"></i>' : ''}${when}${meta}</small></span><span class="amt ${t.type}">${sign}${money(t.amount)}</span></button>`;
}
/** sgn: the day's heading adds up every row with this sign in front; without it, only what was spent. */
function grouped(list, sgn = null) {
  const g = {}; list.forEach((t) => { (g[t.date] = g[t.date] || []).push(t); });
  return Object.keys(g).sort().reverse().map((d) => {
    const out = sgn != null ? total(g[d]) : g[d].filter((t) => t.type === 'out').reduce((s, t) => s + t.amount, 0);
    return `<div class="day-h"><span>${dayLabel(d, T())}</span><span class="num">${out ? (sgn ?? '−') + money(out) : ''}</span></div><div class="list">${foldReceipts(foldFees(g[d])).map(txRow).join('')}</div>`;
  }).join('');
}
/** The same rows by day (newest first) or as one list, largest first. */
function flowRows(list, sgn) {
  if (S.fwSort !== 'big') return grouped(sorted(list), sgn);
  const amt = (t) => (t.parts ? total(t.parts) : t.amount);
  return `<div class="list fw-big">${foldReceipts(foldFees(sorted(list))).sort((a, b) => amt(b) - amt(a)).map((t) => txRow(t, { date: true })).join('')}</div>`;
}
const sortHTML = () => `<span class="fw-sort" role="group" aria-label="Urutan">${[['new', 'Terbaru'], ['big', 'Terbesar']].map(([k, l]) => `<button class="${S.fwSort === k ? 'on' : ''}" data-a="fwSort" data-v="${k}">${l}</button>`).join('')}</span>`;
function timeOfDay() { const h = new Date().getHours(); if (h >= 4 && h < 10) return ['Selamat pagi', 'morning']; if (h >= 10 && h < 15) return ['Selamat siang', 'day']; if (h >= 15 && h < 18) return ['Selamat sore', 'dusk']; return ['Selamat malam', 'night']; }

function vHome() {
  const today = T(), mk = today.slice(0, 7), st = stats(TX(), mk), [greet, tod] = timeOfDay();
  const rate = st.inc ? Math.max(0, (st.inc - st.out) / st.inc) : 0;
  const week = []; for (let i = 6; i >= 0; i--) { const d = addDays(today, -i); week.push({ d, v: TX().filter((t) => t.date === d && t.type === 'out').reduce((s, t) => s + t.amount, 0) }); }
  const wmax = Math.max(...week.map((w) => w.v), 1), wsum = week.reduce((s, w) => s + w.v, 0);
  let recent = sorted().filter((t) => t.date >= addDays(today, -2));
  if (recent.length < 4) recent = sorted().slice(0, 8);
  const mon = BLN[Number(mk.slice(5)) - 1];
  return `<div class="inner">
  <header class="top st" style="--i:0">
    <div class="logo"><img class="app-logo" src="./icons/logo-152.png" alt="Do it Dip" width="48" height="48"><div style="min-width:0"><div class="subt">${greet},</div><div class="hello">${esc(store.data.settings.name || 'kamu')}</div></div></div>
    <span id="inboxSlot">${inboxBtnHTML()}</span><button class="pillbtn" data-a="books" style="--c:${BOOKS[BK()].c}"><i data-lucide="${BOOKS[BK()].i}"></i>${BOOKS[BK()].n}<i data-lucide="chevron-down"></i></button>
  </header>
  <section class="hero t-${tod} book-${BK()} st" style="--i:1" id="hero"><div class="glare"></div>
    <div class="hero-row"><span class="lbl">${isPersonal() ? `Total saldo · ${WL().length} dompet` : `${st.inc - st.out < 0 ? 'Rugi' : 'Laba bersih'} ${mon} · buku ${BOOKS[BK()].n}`}</span><button class="eye" data-a="hide" aria-label="Sembunyikan atau tampilkan nominal"><i data-lucide="${app().classList.contains('hid') ? 'eye-off' : 'eye'}"></i></button></div>
    <div class="big m${!isPersonal() && st.inc - st.out < 0 ? ' neg' : ''}" id="odo" aria-label="${rp(heroVal())}"></div>
    <div class="hero-split">
      <button data-a="fw" data-v="in" data-k="${mk}" aria-label="Lihat transaksi masuk ${mon}"><span><i data-lucide="arrow-down-left"></i>Masuk ${mon}<i data-lucide="chevron-right" class="fw-go"></i></span><b>${money(st.inc)}</b></button>
      <button data-a="fw" data-v="out" data-k="${mk}" aria-label="Lihat transaksi keluar ${mon}"><span><i data-lucide="arrow-up-right"></i>Keluar ${mon}<i data-lucide="chevron-right" class="fw-go"></i></span><b>${money(st.out)}</b></button>
    </div>
    <div class="save-meter">${st.inc ? `Sisa ${pct(rate)} dari pemasukan bulan ini` : 'Belum ada pemasukan bulan ini'}<div class="bar"><i style="width:${Math.min(100, rate * 100)}%"></i></div></div>
  </section>
  <button class="smart st" style="--i:2" data-a="add" data-mode="kalimat"><span class="spark"><i data-lucide="sparkles"></i></span><span class="ph">Ketik saja, misalnya <em>“${esc(examples()[0].replace(' susu', ''))}”</em></span><span class="go">Catat</span></button>
  <div class="tip st" style="--i:2"><i data-lucide="arrow-down"></i>atau tarik layar ke bawah</div>
  <div class="quick st" style="--i:3">
    <button data-a="add" data-mode="manual"><span class="qi" style="--c:#3D8BFF"><i data-lucide="keyboard"></i></span>Manual</button>
    <button data-a="add" data-mode="struk"><span class="qi" style="--c:#E04BB5"><i data-lucide="camera"></i></span>Foto struk</button>
    <button data-a="add" data-mode="impor"><span class="qi" style="--c:#10B981"><i data-lucide="file-spreadsheet"></i></span>Impor mutasi</button>
    <button data-a="tab" data-t="1"><span class="qi" style="--c:#F0A010"><i data-lucide="chart-pie"></i></span>Rekap</button>
  </div>
  ${dueCardHTML()}
  ${budgetMiniHTML()}
  ${storiesReady() ? `<button class="story-card st" style="--i:4" data-a="stories"><span class="sc-ic"><i data-lucide="clapperboard"></i></span><span><b>Rekap kilat minggu ini</b><small>6 kartu cerita · ketuk untuk memutar</small></span><span class="play"><i data-lucide="play"></i></span></button>` : ''}
  <div class="sec-h st" style="--i:4"><h3>7 hari terakhir</h3><small class="num">${money(wsum)}</small></div>
  <div class="card st" style="--i:4">
    <div class="week">${week.map((w, i) => `<div class="d ${w.d === today ? 'today' : ''}"><div class="b" style="height:${Math.max(6, (w.v / wmax) * 64)}px;--i:${i}"></div>${HARI[toD(w.d).getDay()]}</div>`).join('')}</div></div>
  <div class="sec-h"><h3>Transaksi terbaru</h3>${recent.length ? '<small>tahan baris untuk aksi cepat</small>' : ''}</div>
  ${recent.length ? grouped(recent) : `<div class="empty-card"><b>Belum ada transaksi</b>Ketuk kotak di atas dan tulis misalnya <code>${esc(examples()[0].replace(' susu', ''))}</code>, atau tarik layar ke bawah.</div>`}</div>`;
}

function donut(parts, total, flow = 'out') {
  const Rr = 60, C = 2 * Math.PI * Rr; let off = 0;
  const segs = parts.map((p) => { const len = Math.max((p.v / total) * C - 2.5, 0.5); const s = `<circle class="seg" data-a="drill" data-f="${flow}" data-cat="${p.k}" data-len="${len.toFixed(2)}" data-c="${C.toFixed(2)}" r="${Rr}" cx="75" cy="75" fill="none" stroke="${CATS[p.k].c}" stroke-width="20" stroke-dasharray="${len.toFixed(2)} ${C.toFixed(2)}" stroke-dashoffset="${(-off).toFixed(2)}" transform="rotate(-90 75 75)"><title>${CATS[p.k].n}</title></circle>`; off += (p.v / total) * C; return s; }).join('');
  return `<div class="donut"><svg viewBox="0 0 150 150" role="img" aria-label="${flow === 'in' ? 'Pemasukan per sumber' : 'Pengeluaran per kategori'}"><circle r="${Rr}" cx="75" cy="75" fill="none" stroke="var(--surface-2)" stroke-width="20"/>${segs}</svg><div class="ctr"><small>${flow === 'in' ? 'Masuk' : 'Keluar'}</small><b class="m" data-count="${total}" data-fmt="short">${shortTxt(total)}</b><small>${parts.length} ${flow === 'in' ? 'sumber' : 'kategori'}</small></div></div>`;
}
function dailyChart(mk, st) {
  const n = daysIn(mk), Wd = 320, H = 118, top = 8, base = 96, lastDay = isCurMonth(mk) ? Number(T().slice(8)) : n;
  const vals = []; for (let d = 1; d <= n; d++) vals.push(st.byDayFlex[`${mk}-${pad(d)}`] || 0); // fixed expenses left out
  const max = Math.max(...vals, 1), avg = (st.out - st.fixed) / lastDay, bw = Wd / n, mxI = vals.indexOf(Math.max(...vals)), y = (v) => base - (v / max) * (base - top);
  let bars = '';
  vals.forEach((v, i) => {
    const d = i + 1, h = Math.max(v ? 3 : 0, base - y(v)), key = `${mk}-${pad(d)}`;
    bars += `<rect class="bar${v && i === mxI ? ' hi' : ''}${S.selDay === key ? ' sel' : ''}" style="--i:${i}" data-a="day" data-d="${key}" x="${(i * bw + bw * 0.18).toFixed(1)}" y="${(base - h).toFixed(1)}" width="${(bw * 0.64).toFixed(1)}" height="${h.toFixed(1)}" rx="2.5"/>`;
    if (d === 1 || d % 7 === 1) bars += `<text x="${(i * bw + bw / 2).toFixed(1)}" y="${H - 6}" text-anchor="middle">${d}</text>`;
  });
  if (isCurMonth(mk) && lastDay < n) bars += `<rect x="${(lastDay * bw).toFixed(1)}" y="${top}" width="${(Wd - lastDay * bw).toFixed(1)}" height="${base - top}" fill="var(--surface-2)" opacity=".55" rx="6"/><text x="${((lastDay * bw + Wd) / 2).toFixed(1)}" y="${(base + top) / 2}" text-anchor="middle">belum terjadi</text>`;
  const ay = y(avg).toFixed(1);
  return `<svg viewBox="0 0 ${Wd} ${H}"><line class="grid" x1="0" x2="${Wd}" y1="${base}" y2="${base}"/>${bars}${st.out ? `<line class="avg" x1="0" x2="${Wd}" y1="${ay}" y2="${ay}"/><text x="${Wd}" y="${(Number(ay) - 4).toFixed(1)}" text-anchor="end">rata-rata ${shortTxt(avg)}</text>` : ''}</svg>`;
}
function trendChart(months) {
  const Wd = 320, H = 140, base = 112, top = 14, data = months.map((mk) => { const s = stats(TX(), mk); return { mk, inc: s.inc, out: s.out }; });
  const max = Math.max(...data.map((d) => Math.max(d.inc, d.out)), 1), gw = Wd / Math.max(data.length, 1), bw = Math.min(gw * 0.26, 34); let g = '';
  data.forEach((d, i) => {
    const x = i * gw + gw / 2, hi = (d.inc / max) * (base - top), ho = (d.out / max) * (base - top);
    g += `<rect class="b-in tb" style="--i:${i * 4}" x="${(x - bw - 2).toFixed(1)}" y="${(base - hi).toFixed(1)}" width="${bw.toFixed(1)}" height="${hi.toFixed(1)}" rx="4"/><rect class="b-out tb" style="--i:${i * 4 + 2}" x="${(x + 2).toFixed(1)}" y="${(base - ho).toFixed(1)}" width="${bw.toFixed(1)}" height="${ho.toFixed(1)}" rx="4"/>`;
    if (d.inc) g += `<text x="${(x - bw / 2 - 2).toFixed(1)}" y="${(base - hi - 4).toFixed(1)}" text-anchor="middle">${shortTxt(d.inc)}</text>`;
    if (d.out) g += `<text x="${(x + bw / 2 + 2).toFixed(1)}" y="${(base - ho - 4).toFixed(1)}" text-anchor="middle">${shortTxt(d.out)}</text>`;
    const m = Number(d.mk.slice(5)); g += `<text x="${x.toFixed(1)}" y="${H - 8}" text-anchor="middle" style="fill:${S.mk === d.mk ? 'var(--ink)' : 'var(--ink-3)'}">${BLN[m - 1]}${isCurMonth(d.mk) ? ' (berjalan)' : ''}</text>`;
  });
  return `<svg viewBox="0 0 ${Wd} ${H}"><line class="grid" x1="0" x2="${Wd}" y1="${base}" y2="${base}"/>${g}</svg>`;
}
function insights(mk, st, months) {
  const out = [], idx = months.indexOf(mk), cur = isCurMonth(mk);
  if (st.inc) {
    const rate = (st.inc - st.out) / st.inc;
    out.push({ c: rate >= 0.2 ? '#10B981' : rate >= 0.1 ? '#F0A010' : '#F43F5E', i: 'piggy-bank', t: `Rasio tabungan ${pct(rate)}`, d: rate >= 0.2 ? 'Di atas patokan aman 20% dari pemasukan. Pertahankan ritme ini.' : 'Masih di bawah patokan 20%. Lihat kategori terbesar untuk mencari ruang hemat.' });
  }
  const top = Object.entries(st.byCatFlex).sort((a, b) => b[1] - a[1])[0];
  if (top) out.push({ c: CATS[top[0]].c, i: CATS[top[0]].i, t: `${CATS[top[0]].n} menyerap ${pct(top[1] / (st.out - st.fixed))}`, d: `${rp(top[1])} di bulan ini${st.fixed ? ', di luar pengeluaran tetap' : ''}. Kategori inilah yang paling menentukan sisa uang Anda.` });
  if (cur && idx > 0) {
    const day = Number(T().slice(8)), prevFull = stats(TX(), months[idx - 1]).out, prevSame = stats(TX(), months[idx - 1], day).out;
    if (prevFull > 0) {
      const proj = st.out + Math.max(0, prevFull - prevSame);
      const cmp = prevSame > 0 ? ` Pengeluaran 1–${day} ${BLN[Number(mk.slice(5)) - 1]} ${st.out >= prevSame ? 'lebih tinggi' : 'lebih rendah'} ${pct(Math.abs(st.out - prevSame) / prevSame)} dari periode yang sama bulan lalu.` : '';
      out.push({ c: '#3D8BFF', i: 'trending-up', t: `Perkiraan akhir bulan ${rp(proj)}`, d: `Memakai pola sisa bulan lalu.${cmp}` });
    }
  }
  const full = months.filter((k) => !isCurMonth(k)).slice(-3).map((k) => stats(TX(), k).out).filter((v) => v > 0);
  if (full.length) {
    const avgOut = full.reduce((a, b) => a + b, 0) / full.length, months2 = totalBalance() / avgOut;
    out.push({ c: '#8B5CF6', i: 'shield-check', t: `Dana darurat cukup ${Math.max(0, months2).toFixed(1).replace('.', ',')} bulan`, d: `Patokan umum: 3–6 kali pengeluaran bulanan (rata-rata ${rp(avgOut)}).`, prog: Math.max(0, Math.min(1, months2 / 6)) });
  }
  const inst = isPersonal() ? monthlyInstalments(store.data.debts, TX()) : 0;
  if (inst > 0) {
    const r = dsr(inst, st.inc);
    out.push(r == null
      ? { c: '#F0A010', i: 'hand-coins', t: `Cicilan ${rp(inst)}/bulan`, d: 'Belum ada pemasukan di bulan ini untuk dibandingkan. Patokan aman: total cicilan maksimal 30% dari pemasukan.' }
      : { c: r <= 0.3 ? '#10B981' : r <= 0.4 ? '#F0A010' : '#F43F5E', i: 'hand-coins', t: `Cicilan ${pct(r)} dari pemasukan`, d: r <= 0.3 ? `${rp(inst)}/bulan, masih di bawah batas aman 30%. Hindari menambah cicilan baru sampai ada yang lunas.` : `${rp(inst)}/bulan, di atas batas aman 30%. Dahulukan melunasi utang berbunga tertinggi dan tunda cicilan baru.`, prog: Math.min(1, r / 0.5) });
  }
  if (isPersonal() && (store.data.debts.length || store.data.assets.length)) {
    const nw = netWorth(totalBalance(), store.data.debts, TX(), invTotal().value + brokerCash());
    out.push({ c: nw.net >= 0 ? '#13A894' : '#F43F5E', i: 'landmark', t: `Kekayaan bersih ${rp(nw.net)}`, d: `Saldo dompet ${rp(nw.cash)}${nw.invest ? ` + investasi ${rp(nw.invest)}` : ''} + piutang ${rp(nw.receivable)} − utang ${rp(nw.owed)}.` });
  }
  if (!out.length) return '<div class="empty">Catatan muncul setelah ada pemasukan dan pengeluaran tercatat.</div>';
  const card = (x) => `<div class="insight"><span class="ic" style="--c:${x.c}"><i data-lucide="${x.i}"></i></span><div style="flex:1;min-width:0"><b>${x.t}</b><p>${x.d}</p>${x.prog != null ? `<div class="prog" style="--c:${x.c}"><i style="width:${x.prog * 100}%"></i></div>` : ''}</div></div>`;
  // the three most useful notes first; the rest behind "Lihat semua"
  return out.slice(0, 3).map(card).join('') + (out.length > 3 ? `<div class="ins-more" hidden>${out.slice(3).map(card).join('')}</div><button class="ins-toggle" data-a="insMore"><i data-lucide="chevron-down"></i>Lihat semua (${out.length})</button>` : '');
}
/** The day shown in the day-by-day view: the one picked, else today (this month) or the latest day with records. */
function pickDay(mk) {
  if (S.selDay && S.selDay.startsWith(mk)) return S.selDay;
  if (isCurMonth(mk)) return T();
  const ds = TX().filter((t) => t.date.startsWith(mk)).map((t) => t.date).sort();
  return ds.length ? ds[ds.length - 1] : mk + '-01';
}
function dayDetailHTML(mk) {
  const d = pickDay(mk), list = TX().filter((t) => t.date === d).sort((a, b) => b.createdAt - a.createdAt);
  const inc = list.filter((t) => t.type === 'in').reduce((s, t) => s + t.amount, 0), out = list.filter((t) => t.type === 'out').reduce((s, t) => s + t.amount, 0);
  const last = isCurMonth(mk) ? T() : mk + '-' + pad(daysIn(mk)), first = mk + '-01';
  const byCat = {}; list.filter((t) => t.type === 'out' && t.cat).forEach((t) => { byCat[t.cat] = (byCat[t.cat] || 0) + t.amount; });
  const cats = Object.entries(byCat).sort((a, b) => b[1] - a[1]);
  const fx = list.filter((t) => t.type === 'out' && t.fixed).reduce((s, t) => s + t.amount, 0);
  const f = S.ddF?.d === d ? S.ddF.v : null, shown = f ? flowList(list, f, d) : list; // Masuk or Keluar tapped: only those rows
  const tile = (v, l, n) => (n ? `<button class="tile ${v}${f === v ? ' on' : ''}" data-a="ddFlow" data-v="${v}" data-d="${d}" aria-pressed="${f === v}"><small>${l}</small><b>${shortTxt(n)}</b></button>` : `<div class="tile ${v}"><small>${l}</small><b>–</b></div>`);
  return `<div class="dd-nav"><button data-a="daystep" data-s="-1" ${d <= first ? 'disabled' : ''} aria-label="Hari sebelumnya"><i data-lucide="chevron-left"></i></button><div><b>${dayLabel(d, T())}</b><small>${longDate(d)}</small></div><button data-a="daystep" data-s="1" ${d >= last ? 'disabled' : ''} aria-label="Hari berikutnya"><i data-lucide="chevron-right"></i></button></div>
    <div class="tiles dd-tiles">${tile('in', 'Masuk', inc)}${tile('out', 'Keluar', out)}<div class="tile"><small>Transaksi</small><b>${list.length}</b></div></div>
    ${fx && f !== 'in' ? `<p class="dd-fx"><i data-lucide="lock"></i>Tetap ${rp(fx)} · harian ${rp(out - fx)}</p>` : ''}
    ${cats.length && f !== 'in' ? `<div class="dd-cats">${cats.map(([k, v]) => `<div style="--c:${CATS[k]?.c || '#94A3B8'}"><span>${esc(CATS[k]?.n || k)}</span><i style="width:${Math.max(4, (v / out) * 100).toFixed(0)}%"></i><em>${shortTxt(v)}</em></div>`).join('')}</div>` : ''}
    ${f ? `<div class="fw-only"><span>Hanya transaksi ${f === 'in' ? 'masuk' : 'keluar'} · ${shown.length} dari ${list.length}</span><button data-a="ddFlow" data-v="${f}" data-d="${d}">Tampilkan semua</button></div>` : ''}
    ${list.length ? `<div class="list">${foldReceipts(foldFees(shown)).map((t) => txRow(t)).join('')}</div>` : '<div class="empty">Tidak ada transaksi pada hari ini.</div>'}`;
}
function selectDay(day) {
  S.selDay = day; PANELS[1].querySelectorAll('.bar, #calCard .cal-d').forEach((b) => b.classList.toggle('sel', b.dataset.d === day));
  const st = stats(TX(), S.mk), n = $('daynote');
  if (n) n.innerHTML = `<b>${dayLabel(day, T())}</b> · ${money(st.byDayFlex[day] || 0)} dari ${TX().filter((t) => t.date === day && t.type === 'out' && !t.fixed).length} transaksi${st.byDay[day] > (st.byDayFlex[day] || 0) ? ' · di luar yang tetap' : ''}`;
  const b = $('ddBody'); if (b) { b.innerHTML = dayDetailHTML(S.mk); icons(); }
}
/* ---- calendar (Rekap card and the jump-to-date sheet) ---- */
const CAL = { mk: null, pick: false, year: 0 };
const calRange = () => ({ first: monthList(TX(), T())[0], last: T().slice(0, 7) });
const calRules = () => store.data.rules.filter((r) => (r.book || 'pribadi') === BK());
function calCardHTML(mk) {
  const months = monthList(TX(), T()), idx = months.indexOf(mk), { first, last } = calRange();
  const body = S.calPick
    ? pickerHTML({ mk, year: S.calY, first, last, actYear: 'calYearIn', actMonth: 'calMonthIn' })
    : gridHTML({ mk, sel: pickDay(mk), today: T(), txs: TX(), rules: calRules(), act: 'calDay' });
  return `<div class="cal-h"><button data-a="month" data-d="-1" ${idx <= 0 ? 'disabled' : ''} aria-label="Bulan sebelumnya"><i data-lucide="chevron-left"></i></button>
    <button class="cal-title" data-a="calPickIn" aria-label="Pilih bulan dan tahun">${monthName(mk)}<i data-lucide="chevron-down"></i></button>
    <button data-a="month" data-d="1" ${idx >= months.length - 1 ? 'disabled' : ''} aria-label="Bulan berikutnya"><i data-lucide="chevron-right"></i></button>
    <button class="cal-today" data-a="calToday">Hari ini</button></div>
    ${sumsHTML(monthSums(TX(), mk), { act: 'fw', k: mk })}${body}
    <button class="cal-bars" data-a="barsToggle"><i data-lucide="${store.data.settings.showBars ? 'eye-off' : 'chart-column'}"></i>${store.data.settings.showBars ? 'Sembunyikan grafik batang' : 'Tampilkan grafik batang'}</button>`;
}
function redrawCal() { const c = $('calCard'); if (c) { c.innerHTML = calCardHTML(S.mk); icons(); } }
function calSheetHTML() {
  const { first, last } = calRange(), mk = CAL.mk;
  return `<div class="cal-h"><button data-a="calStepSh" data-s="-1" ${mk <= first ? 'disabled' : ''} aria-label="Bulan sebelumnya"><i data-lucide="chevron-left"></i></button>
    <button class="cal-title" data-a="calPickSh" aria-label="Pilih bulan dan tahun">${monthName(mk)}<i data-lucide="chevron-down"></i></button>
    <button data-a="calStepSh" data-s="1" ${mk >= last ? 'disabled' : ''} aria-label="Bulan berikutnya"><i data-lucide="chevron-right"></i></button>
    <button class="cal-today" data-a="calTodaySh">Hari ini</button></div>
    ${sumsHTML(monthSums(TX(), mk), { act: 'fw', k: mk })}
    ${CAL.pick ? pickerHTML({ mk, year: CAL.year, first, last, actYear: 'calYearSh', actMonth: 'calMonthSh' }) : gridHTML({ mk, sel: S.selDay, today: T(), txs: TX(), rules: calRules(), act: 'calDaySh' })}
    <p class="about" style="margin:10px 0 0;text-align:center">Ketuk tanggal untuk melihat rinciannya.</p>`;
}
function sCal() { sheetKey = 'cal'; openSheet('Lompat ke tanggal', calSheetHTML()); }
/** Show a day in Rekap (switching month if needed) and bring its detail card into view. */
function jumpToDay(day) {
  const mk = day.slice(0, 7);
  if (mk !== S.mk) { S.mk = mk; S.selDay = day; S.calPick = false; renderPanel(1); icons(); } else selectDay(day);
  later(60, () => { const c = $('dayDet'); if (c) PANELS[1].scrollTo({ top: c.offsetTop - 70, behavior: reduced() ? 'auto' : 'smooth' }); });
}
/** What admin fees cost this month, and the most expensive transfer route. */
function feeCardHTML(mk) {
  const f = feeSummary(TX(), mk); if (!f.n) return '';
  const top = f.routes[0];
  return foldHTML('fee', { icon: 'receipt', color: '#0891B2', title: 'Biaya & admin', status: `${money(f.total)} · ${f.n}× bulan ini`, cls: 'fee-card', body: `
    <div class="fee-row"><b class="m">${money(f.total)}</b><span>${f.fromTransfers ? `${f.fromTransfers} dari transfer & isi saldo` : 'biaya bank & administrasi'}</span></div>
    ${top ? `<p class="fee-top"><i data-lucide="arrow-left-right"></i>Paling mahal: <b>${esc(W(top.from).name)} → ${esc(W(top.to).name)}</b> ${money(top.total)} (${top.n}×)</p>` : ''}
    <button class="btn2 wide" data-a="drill" data-cat="biaya"><i data-lucide="receipt"></i>Lihat rinciannya</button>` });
}
/* ---- money in, money out, and transfers (Rekap and the quick list) ---- */
const isBroker = (id) => W(id).group === 'Sekuritas';
const flowTabs = (flow) => `<div class="seg rk-seg" id="rkSeg"><span class="pill"></span>${[['out', 'Keluar', 'arrow-up-right'], ['in', 'Masuk', 'arrow-down-left']].map(([v, l, i]) => `<button class="${flow === v ? 'on' : ''}" data-a="rkFlow" data-v="${v}" aria-pressed="${flow === v}"><i data-lucide="${i}"></i>${l}</button>`).join('')}</div>`;
/** "Transfer & top up": how often and how much moved between the user's own wallets. Outside the Masuk/Keluar totals. */
function movesCardHTML(mk) {
  const m = moves(TX(), mk, isBroker); if (!m.n) return '';
  return foldHTML('moves', { icon: 'arrow-left-right', color: '#3D7BFF', title: 'Transfer & top up', status: `${m.n} kali · ${money(m.total)}`, bodyId: 'mvBody', body: movesInner(mk, m) });
}
function movesInner(mk, m = moves(TX(), mk, isBroker)) {
  const on = m.routes.find((r) => r.k === S.mvR), list = on ? m.list.filter((t) => t.wallet === on.from && t.to === on.to) : m.list, mx = Math.max(...m.routes.map((r) => r.v), 1);
  return `<p class="form-note" style="margin:0 0 8px">Uang Anda sendiri yang berpindah, jadi tidak mengubah Masuk, Keluar, atau Sisa.${m.fee ? ` Biaya adminnya ${money(m.fee)} sudah dihitung di Keluar.` : ''}</p>
    <div class="mv-routes">${m.routes.map((r, i) => `<button class="subrow ${on === r ? 'on' : ''}" data-a="mvRoute" data-k="${esc(r.k)}" aria-pressed="${on === r}" style="--c:${W(r.to).color};--i:${i}"><div class="r"><span>${esc(W(r.from).name)} → ${esc(W(r.to).name)}</span><em>${r.n}× · ${money(r.v)}</em></div><div class="trk"><i style="width:${(r.v / mx) * 100}%"></i></div></button>`).join('')}</div>
    ${on ? `<div class="fw-only"><span>Hanya rute ini · ${list.length} transaksi</span><button data-a="mvRoute" data-k="${esc(on.k)}">Tampilkan semua</button></div>` : ''}
    ${grouped(sorted(list), '')}`;
}
/** "Naik 12% dari Nov (periode sama)" for income, against the month before. */
function incDelta(mk, cur, prevMk) {
  if (!prevMk) return '';
  const now = isCurMonth(mk), pv = total(flowList(TX(), 'in', prevMk, now ? `${prevMk}-${T().slice(8)}` : '')), mon = monthName(prevMk), tail = now ? `, sampai tanggal ${Number(T().slice(8))}` : '';
  if (!pv) return `<p class="fw-delta">Belum ada pemasukan di ${mon}${tail}, jadi belum bisa dibandingkan.</p>`;
  const d = (cur - pv) / pv;
  if (Math.abs(d) < 0.005) return `<p class="fw-delta"><b>Sama</b> dengan ${mon}${tail}</p>`;
  return `<p class="fw-delta"><b class="${d > 0 ? 'up' : 'down'}"><i data-lucide="${d > 0 ? 'trending-up' : 'trending-down'}"></i>${d > 0 ? 'Naik' : 'Turun'} ${pct(Math.abs(d))}</b> dari ${mon}${tail} (${money(pv)})</p>`;
}
function incChart(ms, mk) {
  const Wd = 320, H = 132, base = 106, top = 16, max = Math.max(...ms.map((x) => x.v), 1), gw = Wd / ms.length, bw = Math.min(gw * 0.5, 40);
  return `<svg viewBox="0 0 ${Wd} ${H}" role="img" aria-label="Pemasukan per bulan"><line class="grid" x1="0" x2="${Wd}" y1="${base}" y2="${base}"/>${ms.map((x, i) => { const c = i * gw + gw / 2, h = x.v ? Math.max(3, (x.v / max) * (base - top)) : 0; return `<rect class="b-in tb" style="--i:${i * 2};opacity:${x.mk === mk ? 1 : 0.45}" x="${(c - bw / 2).toFixed(1)}" y="${(base - h).toFixed(1)}" width="${bw.toFixed(1)}" height="${h.toFixed(1)}" rx="5"/><text x="${c.toFixed(1)}" y="${(base - h - 5).toFixed(1)}" text-anchor="middle">${x.v ? shortTxt(x.v) : '–'}</text><text x="${c.toFixed(1)}" y="${H - 8}" text-anchor="middle" style="fill:${x.mk === mk ? 'var(--ink)' : 'var(--ink-3)'}">${BLN[Number(x.mk.slice(5)) - 1]}</text>`; }).join('')}</svg>`;
}
/** Rekap's Masuk side: where the money came from, how it compares, which wallets got it, how much is used, and every row. */
function incomeHTML(mk, st, months) {
  const list = flowList(TX(), 'in', mk), parts = partsBy(list, flowCat), ws = partsBy(list, (t) => t.wallet), idx = months.indexOf(mk), ms = incomeMonths(TX(), mk, 6, months[0]), left = st.inc - st.out;
  return `<div class="card"><h4>Dari mana uang datang? <small>${parts.length ? 'ketuk warna' : ''}</small></h4>${flowTabs('in')}
    ${parts.length ? `<div class="donut-wrap">${donut(parts, st.inc, 'in')}<div class="legend">${parts.map((p) => `<button data-a="drill" data-f="in" data-cat="${p.k}" style="--c:${CATS[p.k].c}"><i></i><span>${esc(CATS[p.k].n)}</span><em>${esc(share(p.v, st.inc))}</em></button>`).join('')}</div></div>` : '<div class="empty">Belum ada pemasukan di bulan ini.</div>'}</div>
  ${ms.some((x) => x.v) ? `<div class="card chart"><h4>Dibanding bulan lain</h4>${incDelta(mk, st.inc, months[idx - 1])}${ms.length > 1 ? incChart(ms, mk) : ''}</div>` : ''}
  ${list.length ? `<div class="card"><h4>Sudah terpakai berapa?</h4><p class="fw-used">${left >= 0 ? `Dari ${money(st.inc)} yang masuk, <b>${money(st.out)} (${pct(st.out / st.inc)})</b> sudah keluar. Sisa <b class="up">${money(left)}</b>.` : `Yang keluar <b>${money(st.out)}</b>, lebih besar <b class="down">${money(-left)}</b> daripada yang masuk.`}</p><div class="trk fw-trk" style="--c:${left >= 0 ? 'var(--in)' : 'var(--out)'}"><i style="width:${Math.min(100, (st.out / st.inc) * 100)}%"></i></div></div>
  <div class="card"><h4>Masuk ke dompet mana?</h4>${ws.map((w, i) => `<div class="subrow" style="--c:${W(w.k).color};--i:${i}"><div class="r"><span>${esc(W(w.k).name)}</span><em>${money(w.v)} · ${esc(share(w.v, st.inc))}</em></div><div class="trk"><i style="width:${(w.v / ws[0].v) * 100}%"></i></div></div>`).join('')}</div>
  <div class="sec-h"><h3>Semua transaksi masuk</h3>${list.length > 1 ? sortHTML() : ''}</div><div id="rkInList">${flowRows(list, '+')}</div>` : ''}`;
}
/* the quick list: what Masuk or Keluar is made of, opened from any of those numbers */
let FW = null;
function fwList() {
  if (!FW.wallet) return flowList(TX(), FW.v, FW.k);
  return TX().filter((t) => t.date.startsWith(FW.k) && (FW.v === 'in' ? (t.type === 'in' && t.wallet === FW.wallet) || (t.type === 'tf' && t.to === FW.wallet) : t.type !== 'in' && t.wallet === FW.wallet));
}
const fwKey = (t) => (t.type === 'tf' ? 'tf:' + catOf(t).n : flowCat(t));
function sFlow() {
  const all = fwList(), tot = total(all), isIn = FW.v === 'in', mk = FW.k;
  const parts = partsBy(all, fwKey).map((p) => { const t = all.find((x) => fwKey(x) === p.k), c = t.type === 'tf' ? catOf(t) : CATS[p.k]; return { ...p, name: c.n, c: c.c }; });
  if (FW.cat && !parts.some((p) => p.k === FW.cat)) FW.cat = null;
  const list = FW.cat ? all.filter((t) => fwKey(t) === FW.cat) : all;
  const w = FW.wallet ? W(FW.wallet) : null;
  sheetKey = 'flow';
  openSheet(`${isIn ? 'Masuk' : 'Keluar'} ${monthName(mk)}`, `<div class="fw-top"><b class="m ${isIn ? 'in' : 'out'}">${rp(FW.cat ? total(list) : tot)}</b><small>${w ? `${esc(w.name)} · ` : ''}${list.length} transaksi${FW.cat ? ` · ${esc(share(total(list), tot))} dari ${money(tot)}` : ''}</small></div>
    ${parts.length > 1 ? `<div class="hscroll fw-cats"><button class="chip ${FW.cat ? '' : 'on'}" data-a="fwCat" data-v="">Semua</button>${parts.map((p) => `<button class="chip ${FW.cat === p.k ? 'on' : ''}" data-a="fwCat" data-v="${esc(p.k)}"><i class="fw-dot" style="background:${p.c}"></i>${esc(p.name)} ${esc(share(p.v, tot))}</button>`).join('')}</div>` : ''}
    ${list.length > 1 ? `<div class="fw-bar">${sortHTML()}</div>` : ''}
    ${list.length ? flowRows(list, isIn ? '+' : '−') : `<div class="empty">Belum ada transaksi ${isIn ? 'masuk' : 'keluar'} di ${monthName(mk)}.</div>`}
    ${w || (S.idx === 1 && S.flow === FW.v && S.mk === mk) ? '' : `<button class="primary fw-full" data-a="fwRekap"><i data-lucide="chart-pie"></i>Lihat lengkap di Rekap</button>`}`);
}
/** A row opened from the quick list gets a way back to it. */
function fwBackBtn() { document.querySelector('#layer .sheet-body')?.insertAdjacentHTML('afterbegin', `<button class="fw-back" data-a="fwBack"><i data-lucide="chevron-left"></i>Kembali ke daftar ${FW.v === 'in' ? 'masuk' : 'keluar'}</button>`); icons(); }
function setFlow(v) {
  S.flow = v === 'in' ? 'in' : 'out';
  const sc = PANELS[1].scrollTop; renderPanel(1); icons(); PANELS[1].scrollTop = sc; playPanel(1);
}
function vRekap(swap) {
  const months = monthList(TX(), T());
  if (!S.mk || !months.includes(S.mk)) S.mk = months[months.length - 1];
  const mk = S.mk, idx = months.indexOf(mk), st = stats(TX(), mk), parts = Object.entries(st.byCat).map(([k, v]) => ({ k, v })).sort((a, b) => b.v - a.v);
  const isIn = S.flow === 'in', nOut = isIn ? 0 : flowList(TX(), 'out', mk).length;
  let note = 'Ketuk batang untuk melihat nominal harian.';
  if (pickDay(mk)) note = `<b>${dayLabel(pickDay(mk), T())}</b> · ${money(st.byDayFlex[pickDay(mk)] || 0)} dari ${TX().filter((t) => t.date === pickDay(mk) && t.type === 'out' && !t.fixed).length} transaksi`;
  return `<div class="inner">
  <header class="top"><h2 class="title">Rekap</h2>
    <div class="month-sw"><button data-a="month" data-d="-1" ${idx <= 0 ? 'disabled' : ''} aria-label="Bulan sebelumnya"><i data-lucide="chevron-left"></i></button><span>${monthName(mk)}</span><button data-a="month" data-d="1" ${idx >= months.length - 1 ? 'disabled' : ''} aria-label="Bulan berikutnya"><i data-lucide="chevron-right"></i></button></div>
  </header>
  <div class="${swap || ''}">
  <div class="tiles">
    <button class="tile in${isIn ? ' on' : ''}" data-a="rkFlow" data-t="1" data-v="in" aria-pressed="${isIn}"><small>Masuk</small><b class="m" data-count="${st.inc}" data-fmt="short">${shortTxt(st.inc)}</b></button>
    <button class="tile out${isIn ? '' : ' on'}" data-a="rkFlow" data-t="1" data-v="out" aria-pressed="${!isIn}"><small>Keluar</small><b class="m" data-count="${st.out}" data-fmt="short">${shortTxt(st.out)}</b></button>
    <div class="tile"><small>Sisa</small><b class="m" data-count="${Math.abs(st.inc - st.out)}" data-fmt="short" data-pre="${st.inc - st.out < 0 ? '−' : ''}">${shortTxt(st.inc - st.out)}</b></div>
  </div>
  ${isIn ? incomeHTML(mk, st, months) : `<div class="card"><h4>Ke mana uang pergi? <small>${parts.length ? 'ketuk warna' : ''}</small></h4>${flowTabs('out')}
    ${parts.length ? `<div class="donut-wrap">${donut(parts, st.out)}<div class="legend">${parts.map((p) => `<button data-a="drill" data-cat="${p.k}" style="--c:${CATS[p.k].c}"><i></i><span>${CATS[p.k].n}</span><em>${esc(share(p.v, st.out))}</em></button>`).join('')}</div></div>` : '<div class="empty">Belum ada pengeluaran di bulan ini.</div>'}
    ${nOut ? `<button class="btn2 wide fw-all" data-a="fw" data-v="out" data-k="${mk}"><i data-lucide="list-checks"></i>Lihat semua transaksi keluar (${nOut})</button>` : ''}</div>
  ${budgetCardHTML(mk, st)}
  ${feeCardHTML(mk)}`}
  ${movesCardHTML(mk)}
  <div class="card cal-card" id="calCard">${calCardHTML(mk)}</div>
  ${store.data.settings.showBars && !isIn ? `<div class="card chart"><h4>Pengeluaran harian <small>${st.n} transaksi</small></h4><div class="chart-note" id="daynote">${note}</div>${dailyChart(mk, st)}</div>` : ''}
  <div class="card" id="dayDet"><h4>Rincian per hari <button class="dd-cal" data-a="calOpen" aria-label="Lompat ke tanggal"><i data-lucide="calendar"></i>Lompat</button></h4><div id="ddBody">${dayDetailHTML(mk)}</div></div>
  ${isIn ? '' : `${foldHTML('trend', { icon: 'trending-up', color: '#3D8BFF', title: 'Tren bulanan', status: `${Math.min(4, idx + 1)} bulan terakhir · masuk & keluar`, cls: 'chart', body: `<div class="leg-inline fold-leg"><span style="--c:var(--in)"><i></i>Masuk</span><span style="--c:var(--out)"><i></i>Keluar</span></div>${trendChart(months.slice(Math.max(0, idx - 3), idx + 1))}` })}
  <div class="card"><h4>Catatan perencana keuangan</h4>${insights(mk, st, months)}</div>`}
  <button class="btn2 dash" data-a="excel" style="margin-top:4px"><i data-lucide="file-down"></i>Ekspor ke Excel</button>
  </div></div>`;
}
function vDrill() {
  const months = monthList(TX(), T()), mk = S.mk, { cat, sub, flow } = S.drill, c = CATS[cat], st = stats(TX(), mk), isIn = flow === 'in', base = isIn ? st.inc : st.out;
  const inCat = (t) => (isIn ? flowCat(t) === cat : t.cat === cat), all = flowList(TX(), flow, mk).filter(inCat), list = sub ? all.filter((t) => t.sub === sub) : all;
  const tot = list.reduce((s, t) => s + t.amount, 0), catTot = all.reduce((s, t) => s + t.amount, 0), idx = months.indexOf(mk);
  let delta = '';
  if (idx > 0) {
    const pv = total(flowList(TX(), flow, months[idx - 1], isCurMonth(mk) ? `${months[idx - 1]}-${T().slice(8)}` : '').filter((t) => inCat(t) && (!sub || t.sub === sub)));
    if (pv) { const d = (tot - pv) / pv; delta = `<span class="delta"><i data-lucide="${d > 0 ? 'trending-up' : 'trending-down'}"></i>${d > 0 ? 'Naik' : 'Turun'} ${pct(Math.abs(d))} dari ${BLN[Number(months[idx - 1].slice(5)) - 1]}${isCurMonth(mk) ? ' (periode sama)' : ''}</span>`; }
  }
  const subs = isIn ? partsBy(all.filter((t) => t.sub), (t) => t.sub).map((p) => ({ s: p.k, v: p.v })) : c.subs.map((s) => ({ s, v: st.bySub[cat + '|' + s] || 0 })).filter((x) => x.v > 0).sort((a, b) => b.v - a.v), maxS = Math.max(...subs.map((x) => x.v), 1);
  return `<div class="page-band" style="--c:${c.c}">
    <div class="band-top"><button class="back" data-a="undrill" aria-label="Kembali"><i data-lucide="chevron-left"></i></button><div class="crumb"><button data-a="undrill">Rekap ${BLN[Number(mk.slice(5)) - 1]}</button><i data-lucide="chevron-right"></i>${sub ? `<button data-a="drillall">${c.n}</button><i data-lucide="chevron-right"></i><span>${esc(sub)}</span>` : `<span>${c.n}</span>`}</div></div>
    <div class="band-ic sa" style="--i:0"><i data-lucide="${c.i}"></i></div>
    <h2 class="sa" style="--i:1">${sub ? esc(sub) : c.n}</h2><div class="band-sub sa" style="--i:1">${base ? pct(tot / base) : '0%'} dari ${isIn ? 'pemasukan' : 'pengeluaran'} ${monthName(mk)} · geser ke kanan untuk kembali</div>
    <div class="band-total m sa" style="--i:2" data-count="${tot}">${rp(tot)}</div><div class="sa" style="--i:3">${delta}</div>
  </div>
  <div class="page-body">
    <div class="mini-stats sa" style="--i:3">
      <div class="tile"><small>Transaksi</small><b>${list.length}×</b></div>
      <div class="tile"><small>Rata-rata</small><b>${short(list.length ? tot / list.length : 0)}</b></div>
      <div class="tile"><small>Terbesar</small><b>${short(Math.max(0, ...list.map((t) => t.amount)))}</b></div>
    </div>
    ${subs.length > 1 || sub ? `<div class="sec-h sa" style="--i:4"><h3>Subkategori</h3><small>ketuk untuk menyaring</small></div><div class="card sa" style="--i:4;padding:8px">${subs.map((x, i) => `<button class="subrow ${sub === x.s ? 'on' : ''}" data-a="drillsub" data-sub="${esc(x.s)}" style="--c:${c.c};--i:${i}"><div class="r"><span>${esc(x.s)}</span><em>${money(x.v)} · ${pct(x.v / catTot)}</em></div><div class="trk"><i style="width:${(x.v / maxS) * 100}%"></i></div></button>`).join('')}</div>` : ''}
    <div class="sec-h sa" style="--i:5"><h3>Semua transaksi</h3><small>${list.length} item</small></div>
    <div class="sa" style="--i:5">${list.length ? grouped(sorted(list), isIn ? '+' : null) : '<div class="empty">Tidak ada transaksi.</div>'}</div>
  </div>`;
}

const STACK_GAP = 64, OPEN_GAP = 196, ARM_GAP = 12;
function vDompet() {
  const ws = WL(), tot = totalBalance();
  const dots = () => Array.from({ length: 7 }, (_, j) => `<span style="--d:${j};--sx:${Math.round(Math.random() * 70 - 35)}px;--sy:${Math.round(-18 - Math.random() * 40)}px"></span>`).join('');
  const cards = ws.map((w, i) => {
    const on = S.wall || S.wsel === w.id;
    return `<button class="wcard${on ? ' shown' : ''}" data-a="wcard" data-id="${w.id}" style="--c:${w.color};--i:${i}">
    <div class="wc-top"><span><small>${w.group}</small>${esc(w.name)}</span><i data-lucide="${WALLET_ICON[w.group]}"></i></div>
    <div class="wc-chip"></div>
    <div class="wc-bot"><div><small>Saldo</small><b class="wc-bal"><span class="mask">${dots()}</span><span class="odo-w m" id="wb-${w.id}"></span></b></div><span class="wc-code">${w.no ? '•••• ' + esc(w.no) : esc(w.short)}</span></div></button>`;
  }).join('');
  return `<div class="inner ${S.wsel ? 'hide-sel' : ''}">
  <header class="top"><h2 class="title">Dompet</h2><button class="eye-btn${S.wall ? ' on' : ''}" data-a="wall" aria-label="${S.wall ? 'Sembunyikan semua saldo' : 'Tampilkan semua saldo'}" aria-pressed="${!!S.wall}"><i data-lucide="${S.wall ? 'eye' : 'eye-off'}"></i><span>${S.wall ? 'Sembunyikan' : 'Tampilkan'}</span></button></header>
  <div class="wtotal"><span>Total di ${ws.length} dompet</span><b id="wtot" class="m${S.wall ? '' : ' masked'}" ${S.wall ? `data-count="${tot}"` : ''}>${S.wall ? rp(tot) : 'Rp ••••••'}</b></div>
  ${store.data.settings.peekLearned ? '' : '<div class="tip" style="margin:-4px 0 12px"><i data-lucide="arrow-down"></i>tarik kartu ke bawah untuk mengintip saldonya</div>'}
  <div class="wstack" id="wstack">${cards}</div>
  <div id="wdetail" class="wdetail"></div>
  <div class="rc-entry"><button class="rc-entry-main" data-a="rcOpen"><span class="ic"><i data-lucide="scale"></i></span><span><b>Cocokkan saldo</b><small>${rcEntryNote()}</small></span><i data-lucide="chevron-right"></i></button><button class="icon-btn" data-a="rcHistory" aria-label="Riwayat pencocokan"><i data-lucide="history"></i></button></div>
  <div class="books-sec">
    <button class="btn2 dash" data-a="walletNew"><i data-lucide="plus"></i>Tambah bank atau e-wallet</button>
    ${isPersonal() ? `<div id="planSec">${planHTML()}</div><div id="invSec">${invHTML()}</div>` : ''}
  </div></div>`;
}
/** "Semua cocok 3 hari lalu" / "2 dompet belum pernah dicocokkan" under the wallet-tab button. */
function rcEntryNote() {
  const ws = WL(), never = ws.filter((w) => !rcSince(w.id)).length, last = store.data.settings.reconAll;
  if (never === ws.length) return 'Samakan catatan dengan saldo di bank & e-wallet';
  if (never) return `${never} dompet belum pernah dicocokkan`;
  return last ? `Terakhir lengkap ${dayLabel(dateOf(last), T()).toLowerCase()}` : 'Samakan catatan dengan saldo sebenarnya';
}
function walletDetail(k) {
  const mk = T().slice(0, 7), list = sorted().filter((t) => t.wallet === k || t.to === k);
  let inn = 0, out = 0;
  list.filter((t) => t.date.startsWith(mk)).forEach((t) => { if (t.type === 'in' || (t.type === 'tf' && t.to === k)) inn += t.amount; else out += t.amount; });
  const mon = BLN[Number(mk.slice(5)) - 1];
  const rl = rcLast(k), moved = rl ? rcMoved(k) : 0;
  const rcLine = `<div class="rc-status sa" style="--i:0"><i data-lucide="${rl ? (rl.gap ? 'scale' : 'check-check') : 'scale'}"></i><span>${rl ? `${rl.gap ? `Selisih ${sgn(rl.gap)} disesuaikan` : 'Cocok'} ${dayLabel(dateOf(rl.at), T()).toLowerCase()}${moved ? ` · ${moved} transaksi sesudahnya` : ''}` : 'Belum pernah dicocokkan'}</span><button class="btn2" data-a="rcOne" data-id="${k}">Cocokkan</button></div>`;
  return `${rcLine}<div class="mini-stats sa" style="--i:0;grid-template-columns:1fr 1fr">${[['in', 'Masuk', inn], ['out', 'Keluar', out]].map(([v, l, n]) => `<button class="tile ${v}" data-a="fw" data-v="${v}" data-k="${mk}" data-w="${esc(k)}"><small>${l} ${mon}<i data-lucide="chevron-right" class="fw-go"></i></small><b>${money(n)}</b></button>`).join('')}</div>
  <div class="sec-h sa" style="--i:1"><h3>Riwayat terbaru</h3><small>${list.length} transaksi</small></div>
  <div class="sa" style="--i:2">${list.length ? grouped(list.slice(0, 15)) : '<div class="empty">Belum ada transaksi di dompet ini.</div>'}</div>
  <div class="btn-row sa" style="--i:3"><button class="btn2" data-a="walletEdit" data-id="${k}"><i data-lucide="pencil"></i>Ubah dompet</button><button class="btn2" data-a="wclose"><i data-lucide="layers"></i>Ke tumpukan</button></div>`;
}
function cardEl(k) { return document.querySelector(`.wcard[data-id="${k}"]`); }
function showCard(k, delay) { setTimeout(() => { const c = cardEl(k); if (!c) return; c.classList.remove('hiding'); c.classList.add('shown'); c.classList.remove('shine'); void c.offsetWidth; c.classList.add('shine'); setOdo($('wb-' + k), bal(k)); }, delay || 0); }
function hideCard(k, delay) { setTimeout(() => { const c = cardEl(k); if (!c || S.wall || S.wsel === k || S.peekDrag === k) return; c.classList.remove('shown'); c.classList.add('hiding'); odoZero($('wb-' + k), bal(k)); }, delay || 0); }
function initCards() { WL().forEach((w) => { const el = $('wb-' + w.id); if (!el) return; if (S.wall || S.wsel === w.id) setOdo(el, bal(w), true); else odoZero(el, bal(w), true); }); }
function layoutStack(gap) {
  const st = $('wstack'); if (!st) return; const cards = [...st.children], sel = S.wsel, GAP = gap || (S.wall ? OPEN_GAP : STACK_GAP);
  if (!sel) { cards.forEach((c, i) => { c.style.transform = `translateY(${i * GAP}px)`; c.style.opacity = '1'; c.style.pointerEvents = ''; }); st.style.height = (cards.length ? (cards.length - 1) * GAP + 184 : 0) + 'px'; $('wdetail').innerHTML = ''; }
  else {
    let j = 0;
    cards.forEach((c) => { if (c.dataset.id === sel) { c.style.transform = 'translateY(0) scale(1.02)'; c.style.opacity = '1'; } else { c.style.transform = `translateY(${560 + j * 18}px) scale(.88) rotate(${j % 2 ? 3 : -3}deg)`; c.style.opacity = '0'; c.style.pointerEvents = 'none'; j++; } });
    st.style.height = '196px'; $('wdetail').innerHTML = walletDetail(sel); icons();
  }
}
let stackRaf = null;
function peekLayout(i, d) {
  const st = $('wstack'), G = S.wall ? OPEN_GAP : STACK_GAP, n = st.children.length, t = Math.min(d, 130) / 130;
  [...st.children].forEach((c, j) => {
    c.style.transition = 'none'; const y = j * G;
    if (j === i) c.style.transform = `perspective(900px) translateY(${y + d * 0.12}px) scale(${1 + t * 0.03}) rotateX(${-t * 7}deg)`;
    else c.style.transform = `translateY(${j > i ? y + d : y}px)`;
  });
  st.style.height = (n - 1) * G + 184 + (i < n - 1 ? d : d * 0.12) + 'px';
}
function bindStack() {
  const st = $('wstack'); if (!st) return;
  drag(st, {
    start(s) {
      cancelAnimationFrame(stackRaf); if (S.wsel) return false; const c = s.target.closest('.wcard'); if (!c) return false;
      s.k = c.dataset.id; s.i = [...st.children].indexOf(c); s.sc = PANELS[2].scrollTop; s.c = c;
      // At the top of the page a downward drag peeks right away. Once scrolled, a plain drag scrolls the page;
      // hold the card briefly (it lifts) and then drag down to peek.
      s.atTop = s.sc <= 4;
      if (!s.atTop) s.holdT = setTimeout(() => {
        if (s.lock) return;
        s.armed = true; c.classList.add('armed'); c.blur(); navigator.vibrate?.(8);
        peekLayout(s.i, ARM_GAP); [...st.children].forEach((x) => (x.style.transition = 'transform .5s cubic-bezier(.25,.8,.3,1)'));
      }, 300);
    },
    move(s, e) {
      if (!s.lock) { const ax = Math.abs(s.dx), ay = Math.abs(s.dy); if (ax < 6 && ay < 6) return; clearTimeout(s.holdT); s.lock = ax > ay ? 'h' : s.dy > 0 && (s.atTop || s.armed) ? 'peek' : 'scroll'; if (s.lock === 'peek') s.c.blur(); if (s.armed && s.lock !== 'peek') { s.c.classList.remove('armed'); layoutStack(); } }
      if (s.lock === 'scroll') { if (e.cancelable) e.preventDefault(); PANELS[2].scrollTop = s.sc - s.dy; }
      if (s.lock === 'peek') { if (e.cancelable) e.preventDefault(); const d = (s.armed ? ARM_GAP : 0) + rubber(Math.max(0, s.dy), 200); peekLayout(s.i, d); if (d > 60 && !s.shown) { s.shown = true; S.peekDrag = s.k; showCard(s.k); } }
    },
    end(s) {
      clearTimeout(s.holdT); s.c?.classList.remove('armed');
      if (s.armed && !s.lock) { [...st.children].forEach((c) => (c.style.transition = '')); layoutStack(); }
      if (s.lock === 'peek' || s.lock === 'scroll' || s.armed) markDragged();
      if (s.lock === 'peek') { S.peekDrag = null; [...st.children].forEach((c) => (c.style.transition = '')); layoutStack(); if (s.shown) { hideCard(s.k, 120); if (!store.data.settings.peekLearned) store.setSetting('peekLearned', true); } }
      if (s.lock === 'scroll') { let v = -s.vy * 16; const p = PANELS[2]; const step = () => { p.scrollTop += v; v *= 0.94; if (Math.abs(v) > 0.4) stackRaf = requestAnimationFrame(step); }; stackRaf = requestAnimationFrame(step); }
    },
  });
}

/* ================= share analysis ("Analisis lengkap") ================= */
/** Price history per ticker for this session (fetched when the analysis is opened). */
const SH = {};
const ANL = { range: {}, busy: {}, ask: {}, err: {} };
const anlAI = (code) => (store.data.settings.stockAI || {})[code] || null;
const lvlName = { good: 'hijau', mid: 'kuning', bad: 'merah' };
const LV_TXT = {
  pos: { good: 'Untung', mid: 'Sedikit rugi', bad: 'Rugi' },
  trend: { good: 'Tren naik', mid: 'Campuran', bad: 'Tren turun' },
  fundamental: { good: 'Kuat', mid: 'Cukup', bad: 'Perlu perhatian' },
  valuation: { good: 'Relatif murah', mid: 'Wajar', bad: 'Relatif mahal' },
  dividend: { good: 'Konsisten', mid: 'Sedang', bad: 'Kecil' },
  risk: { good: 'Rendah', mid: 'Sedang', bad: 'Tinggi' },
};
const lvl = (x) => (x === 'good' || x === 'bad' ? x : 'mid');
const pctTxt = (v, d = 1) => (v == null || !isFinite(v) ? '–' : `${v >= 0 ? '+' : '−'}${Math.abs(v * 100).toFixed(d).replace('.', ',')}%`);
const t2d = (t) => new Date(t * 1000).toISOString().slice(0, 10);
/** Text from the AI, escaped, with known terms turned into tap-to-explain buttons. */
const aiTxt = (v) => (v == null || v === '' ? '' : linkTerms(esc(String(v))));
const simpleOn = () => !!store.data.settings.anlSimple;
/** Technical or plain wording of a conclusion, by the "Bahasa sederhana" switch. */
const pick = (o) => (o ? (simpleOn() && o.simple ? o.simple : o.text || o.simple || '') : '');

/** My position in this share: what I paid, what it is worth, what it brought in, for how long. */
function anlPosition(a, last) {
  // value at the latest exchange close when the history is loaded, so every part of the analysis uses one price
  const p = position(last ? { ...a, price: last } : a, ALLTX()), txs = ALLTX().filter((t) => t.inv === a.id);
  const buys = txs.filter((t) => t.type === 'tf' && t.to === invWallet(a.id)).sort((x, y) => (x.date < y.date ? -1 : 1));
  const first = buys[0]?.date || null, days = first ? Math.max(1, Math.round((Date.parse(T()) - Date.parse(first)) / 864e5)) : 0;
  const base = p.invested || p.cost, total = base ? (p.gain + p.income + p.realized) / base : null;
  const portVal = invTotal().value + brokerCash();
  return { p, buys, first, days, total, ann: total != null ? annualised(total, days) : null, weight: portVal ? p.value / portVal : null, lots: p.units / 100, breakEven: p.avg ? p.avg / (1 - 0.003) : 0 };
}
function anlPosText(a, m) {
  const { p } = m, up = p.gain >= 0;
  return {
    text: `Memegang ${m.lots.toLocaleString('id-ID')} lot (${p.units.toLocaleString('id-ID')} lembar) dengan harga rata-rata ${rp(Math.round(p.avg))}. Nilai sekarang ${rp(Math.round(p.value))}, ${up ? 'untung' : 'rugi'} ${rp(Math.abs(Math.round(p.gain)))} (${pctTxt(p.gainPct)}).${p.income ? ` Dividen diterima ${rp(p.income)}.` : ''}${m.total != null ? ` Total imbal hasil termasuk dividen ${pctTxt(m.total)}` : ''}${m.days ? ` selama ${m.days} hari` : ''}${m.ann != null ? ` (≈${pctTxt(m.ann)} per tahun)` : ''}.${m.weight != null ? ` Porsi di portofolio ${(m.weight * 100).toFixed(0)}%.` : ''}`,
    simple: `Uang yang Anda tanam di ${a.code} sekarang bernilai ${rp(Math.round(p.value))}. Kalau dijual hari ini, Anda ${up ? 'untung' : 'rugi'} sekitar ${rp(Math.abs(Math.round(p.gain)))}${p.income ? `, dan sudah menerima dividen ${rp(p.income)}` : ''}. Harga perlu di atas ${rp(Math.round(m.breakEven))} supaya tidak rugi saat dijual.`,
  };
}
function anlTechText(t) {
  if (!t) return { text: 'Riwayat harga belum tersedia.', simple: 'Riwayat harga belum tersedia.' };
  const above = (v) => (v == null ? '' : t.price >= v ? 'di atas' : 'di bawah');
  const where = t.pos52 > 0.8 ? 'dekat puncak' : t.pos52 < 0.2 ? 'dekat dasar' : 'di tengah';
  const r1 = t.ret['1T'];
  return {
    text: `Harga ${rp(t.price)} ${above(t.ma50)} MA50${t.ma50 ? ` (${rp(Math.round(t.ma50))})` : ''} dan ${above(t.ma200)} MA200${t.ma200 ? ` (${rp(Math.round(t.ma200))})` : ''}: tren ${t.trend === 'up' ? 'naik' : t.trend === 'down' ? 'turun' : 'campuran'}.${t.cross ? ` Terjadi ${t.cross.kind === 'golden' ? 'golden cross' : 'death cross'} pada ${dayLabel(t2d(t.cross.t), T()).toLowerCase()}.` : ''} RSI ${t.rsi != null ? t.rsi.toFixed(0) : '–'}${t.rsi > 70 ? ' (jenuh beli)' : t.rsi < 30 ? ' (jenuh jual)' : ''}. Posisi di rentang 52 minggu ${(t.pos52 * 100).toFixed(0)}% (${rp(t.lo52)}–${rp(t.hi52)}). Volatilitas ${t.vol != null ? (t.vol * 100).toFixed(0) + '%' : '–'} per tahun, penurunan terdalam setahun ${pctTxt(t.dd?.dd)}.`,
    simple: `${r1 != null ? `Dalam setahun harganya ${r1 >= 0 ? 'naik' : 'turun'} ${Math.abs(r1 * 100).toFixed(0)}%. ` : ''}Sekarang harganya ${where} kisaran harga setahun terakhir. ${t.trend === 'up' ? 'Arah jangka panjangnya sedang naik.' : t.trend === 'down' ? 'Arah jangka panjangnya sedang turun.' : 'Arahnya belum jelas, kadang naik kadang turun.'} Biasanya harga saham ini bisa naik-turun sekitar ${t.vol != null ? (t.vol * 100).toFixed(0) : '–'}% dalam setahun.`,
  };
}
/** The facts the AI gets, so its valuation uses today's price. */
function anlFacts(a, t, m) {
  return t ? { harga: t.price, tanggal: t2d(t.t), tertinggi52: t.hi52, terendah52: t.lo52, ma50: t.ma50 && Math.round(t.ma50), ma200: t.ma200 && Math.round(t.ma200), rsi14: t.rsi && Math.round(t.rsi), naik1th: t.ret['1T'], ytd: t.ret.YTD, volatilitas: t.vol, hargaRataRataPemilik: Math.round(m.p.avg) } : { hargaRataRataPemilik: Math.round(m.p.avg) };
}

/** Line chart of the price with my average price and my purchases; drag to read a day. */
function anlChart(a, m, bars) {
  const rg = ANL.range[a.id] || '1T', days = { '1B': 31, '3B': 92, '1T': 366, '5T': 0 }[rg];
  const pts = series(bars, days, 150); if (pts.length < 2) return '<p class="form-note">Riwayat harga belum cukup untuk grafik.</p>';
  const W = 320, H = 150, P = 6, avg = m.p.avg;
  const vals = pts.map((b) => b[1]).concat(avg ? [avg] : []), lo = Math.min(...vals), hi = Math.max(...vals), sp = hi - lo || 1;
  const x = (i) => P + (i / (pts.length - 1)) * (W - 2 * P), y = (v) => P + (1 - (v - lo) / sp) * (H - 2 * P);
  const line = pts.map((b, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(b[1]).toFixed(1)}`).join(' ');
  const up = pts[pts.length - 1][1] >= pts[0][1], col = up ? 'var(--in)' : 'var(--out)';
  const t0 = pts[0][0], t1 = pts[pts.length - 1][0];
  const buys = m.buys.map((b) => ({ t: Date.parse(b.date) / 1000, price: b.unitPrice })).filter((b) => b.t >= t0 && b.t <= t1 + 86400 && b.price);
  const bx = (t) => P + ((t - t0) / (t1 - t0 || 1)) * (W - 2 * P);
  const chg = pts[pts.length - 1][1] / pts[0][1] - 1;
  CHARTS['c-' + a.id] = { pts, x, y, W };
  return `<div class="anl-range">${['1B', '3B', '1T', '5T'].map((k) => `<button class="${rg === k ? 'on' : ''}" data-a="anlRange" data-id="${a.id}" data-v="${k}">${k}</button>`).join('')}<span class="${up ? 'up' : 'down'}">${pctTxt(chg)}</span></div>
    <div class="anl-chart" data-chart="c-${a.id}"><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-label="Grafik harga ${esc(a.code)}">
      <defs><linearGradient id="g-${a.id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${up ? '#1E9E4F' : '#EC3B5C'}" stop-opacity=".28"/><stop offset="1" stop-color="${up ? '#1E9E4F' : '#EC3B5C'}" stop-opacity="0"/></linearGradient></defs>
      <path d="${line} L${x(pts.length - 1).toFixed(1)} ${H} L${x(0).toFixed(1)} ${H} Z" fill="url(#g-${a.id})"/>
      ${avg && avg >= lo && avg <= hi ? `<line x1="0" x2="${W}" y1="${y(avg).toFixed(1)}" y2="${y(avg).toFixed(1)}" class="anl-avg"/>` : ''}
      <path d="${line}" class="anl-line" style="stroke:${col}"/>
      ${buys.map((b) => `<circle cx="${bx(b.t).toFixed(1)}" cy="${y(b.price).toFixed(1)}" r="3.6" class="anl-buy"/>`).join('')}
      <line class="anl-scrub" x1="0" x2="0" y1="0" y2="${H}" hidden/></svg>
      <div class="anl-tip" hidden></div></div>
    <div class="anl-legend">${avg ? `<span><i class="l-avg"></i>Harga rata-rata Anda ${rp(Math.round(avg))}</span>` : ''}${buys.length ? `<span><i class="l-buy"></i>Pembelian Anda</span>` : ''}<span>geser untuk melihat harga</span></div>`;
}
const CHARTS = {};
function anlScrub(e) {
  const box = e.target.closest?.('.anl-chart'); if (!box) return;
  const c = CHARTS[box.dataset.chart]; if (!c) return;
  const r = box.getBoundingClientRect(), fx = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
  const i = Math.round(fx * (c.pts.length - 1)), b = c.pts[i], sx = c.x(i);
  const ln = box.querySelector('.anl-scrub'), tip = box.querySelector('.anl-tip');
  ln.hidden = false; ln.setAttribute('x1', sx); ln.setAttribute('x2', sx);
  tip.hidden = false; tip.innerHTML = `<b>${rp(b[1])}</b><small>${esc(dayLabel(t2d(b[0]), T()))}</small>`;
  tip.style.left = Math.max(0, Math.min(r.width - 110, (sx / c.W) * r.width - 55)) + 'px';
}
function anlScrubEnd(e) { const box = e.target.closest?.('.anl-chart'); if (!box) return; box.querySelector('.anl-scrub').hidden = true; box.querySelector('.anl-tip').hidden = true; }

const light = (key, level, label) => `<div class="anl-light ${lvl(level)}"><i></i><span><small>${label}</small><b>${LV_TXT[key][lvl(level)]}</b></span></div>`;
const kvGrid = (rows) => `<div class="anl-grid">${rows.filter(Boolean).map(([k, v, cls]) => `<div><small>${linkTerms(esc(k))}</small><b class="${cls || ''}">${v}</b></div>`).join('')}</div>`;
const concl = (o, extra = '') => { const t = pick(o); return t ? `<div class="anl-concl ${simpleOn() ? 'simple' : ''}"><i data-lucide="${simpleOn() ? 'lightbulb' : 'activity'}"></i><p>${aiTxt(t)}${extra}</p></div>` : ''; };
const sec = (a, key, icon, color, title, status, level, body) => foldHTML(`anl-${a.id}-${key}`, { icon, color, title, status: `${level ? `<span class="dot ${lvl(level)}"></span>` : ''}${status}`, cls: 'anl-sec', body });

/** The analysis inside the share's detail sheet: folded until asked for, every part folded again inside. */
function anlFold(a) {
  const ai = anlAI(a.code), h = SH[a.code];
  return foldHTML('anl-' + a.id, { icon: 'chart-line', color: '#6366F1', title: 'Analisis lengkap', status: ai ? `dianalisis ${ago(ai.at)}` : 'ringkasan, harga, fundamental, berita', cls: 'anl', body: h || ai || a.code in ANL.err || !cloudOn() ? anlBody(a) : '<div class="anl-load"><span class="spin-dot"></span>Mengambil riwayat harga…</div>' });
}
function anlBody(a) {
  const ai = anlAI(a.code), A = ai?.ai || {}, h = SH[a.code], t = h ? tech(h.bars) : null, m = anlPosition(a, t?.price);
  const pos = anlPosText(a, m), tt = anlTechText(t), asp = A.aspects || {};
  const posLv = positionLevel(m.p.gainPct), trLv = trendLevel(t), busy = ANL.busy[a.code];
  const yd = h ? dividendsByYear(h.divs).slice(0, 6) : [];
  const head = `<div class="anl-bar"><button class="anl-simple ${simpleOn() ? 'on' : ''}" data-a="anlSimple"><i data-lucide="languages"></i>Bahasa sederhana<span class="sw ${simpleOn() ? 'on' : ''}"><i></i></span></button>
    ${cloudOn() ? `<button class="anl-run" data-a="anlRun" data-id="${a.id}" ${busy ? 'disabled' : ''}><i data-lucide="${busy ? 'loader' : ai ? 'refresh-cw' : 'sparkles'}" class="${busy ? 'spin' : ''}"></i>${busy ? 'Menganalisis…' : ai ? 'Perbarui' : 'Buat analisis AI'}</button>` : ''}</div>
    ${ANL.err[a.code] ? `<p class="anl-err"><i data-lucide="triangle-alert"></i>${esc(ANL.err[a.code])}</p>` : ''}
    ${!cloudOn() ? '<p class="form-note">Analisis AI dan riwayat harga memakai cadangan online. Hubungkan dulu di Lainnya → Cadangan online.</p>' : ''}
    ${busy ? `<div class="anl-busy"><div class="anl-orbit"><i></i><i></i><i></i></div><p id="anlStep-${a.id}">Mencari laporan keuangan terbaru…</p></div>` : ''}`;
  const summary = `<div class="anl-sum"><div class="anl-lights">${light('pos', posLv, 'Posisi saya')}${light('trend', trLv, 'Tren harga')}${asp.fundamental ? light('fundamental', asp.fundamental.level, 'Fundamental') : ''}${asp.valuation ? light('valuation', asp.valuation.level, 'Valuasi') : ''}${asp.dividend ? light('dividend', asp.dividend.level, 'Dividen') : ''}${asp.risk ? light('risk', asp.risk.level, 'Risiko') : ''}</div>
    ${A.summary ? `<ul class="anl-points">${((simpleOn() && A.summary.simple?.length ? A.summary.simple : A.summary.points) || []).map((x) => `<li>${aiTxt(x)}</li>`).join('')}</ul>` : `<p class="form-note">${cloudOn() ? 'Ketuk <b>Buat analisis AI</b> untuk ringkasan fundamental, valuasi, dividen, berita, dan risiko (±20–40 detik, memakai kuota Gemini Anda).' : ''}</p>`}
    <p class="anl-disc"><i data-lucide="info"></i>Lampu menggambarkan kondisi, bukan saran beli atau jual. Keputusan tetap di tangan Anda.</p></div>`;
  const sections = [
    sec(a, 'pos', 'wallet', '#13A894', 'Posisi & imbal hasil saya', `${pctTxt(m.p.gainPct)} · ${rp(Math.round(m.p.value))}`, posLv, `${kvGrid([
      ['Jumlah', `${m.lots.toLocaleString('id-ID')} lot`], ['Harga rata-rata', rp(Math.round(m.p.avg))], ['Modal', rp(Math.round(m.p.cost))], ['Nilai sekarang', rp(Math.round(m.p.value))],
      ['Untung/rugi', `${rp(Math.round(m.p.gain))} (${pctTxt(m.p.gainPct)})`, m.p.gain >= 0 ? 'up' : 'down'], ['Dividen diterima', rp(m.p.income || 0)],
      m.p.realized ? ['Untung/rugi penjualan', rp(Math.round(m.p.realized)), m.p.realized >= 0 ? 'up' : 'down'] : null,
      ['Total imbal hasil', pctTxt(m.total), m.total >= 0 ? 'up' : 'down'], ['Per tahun', pctTxt(m.ann)], ['Lama memegang', m.days ? `${m.days} hari` : '–'],
      ['Porsi portofolio', m.weight != null ? `${(m.weight * 100).toFixed(0)}%` : '–'], ['Harga impas', rp(Math.round(m.breakEven))]])}${t ? `<p class="form-note" style="margin:0 2px 4px">Memakai harga penutupan bursa terakhir ${rp(t.price)} (${esc(dayLabel(t2d(t.t), T()).toLowerCase())}).</p>` : ''}${concl(pos)}`),
    sec(a, 'price', 'chart-line', '#3D8BFF', 'Harga & teknikal', t ? `${rp(t.price)} · 1 thn ${pctTxt(t.ret['1T'])}` : 'menunggu data', trLv, h ? `${anlChart(a, m, h.bars)}
      ${t ? kvGrid([['1 minggu', pctTxt(t.ret['1M']), t.ret['1M'] >= 0 ? 'up' : 'down'], ['1 bulan', pctTxt(t.ret['1B']), t.ret['1B'] >= 0 ? 'up' : 'down'], ['3 bulan', pctTxt(t.ret['3B']), t.ret['3B'] >= 0 ? 'up' : 'down'], ['YTD', pctTxt(t.ret.YTD), t.ret.YTD >= 0 ? 'up' : 'down'], ['1 tahun', pctTxt(t.ret['1T']), t.ret['1T'] >= 0 ? 'up' : 'down'], ['5 tahun', pctTxt(t.ret['5T']), t.ret['5T'] >= 0 ? 'up' : 'down'],
        ['52 minggu', `${rp(t.lo52)}–${rp(t.hi52)}`], ['MA50', t.ma50 ? rp(Math.round(t.ma50)) : '–'], ['MA200', t.ma200 ? rp(Math.round(t.ma200)) : '–'], ['RSI', t.rsi != null ? t.rsi.toFixed(0) : '–'], ['Volatilitas', t.vol != null ? `${(t.vol * 100).toFixed(0)}%/thn` : '–'], ['Penurunan terdalam', pctTxt(t.dd?.dd), 'down']]) : ''}
      ${concl(tt)}${A.technical ? concl(A.technical) : ''}` : '<p class="form-note">Riwayat harga belum tersedia.</p>'),
  ];
  if (ai) {
    const P = A.profile || {}, F = A.financials || {}, D = A.dividends || {};
    sections.push(
      sec(a, 'profile', 'landmark', '#0EA5E9', 'Profil perusahaan', esc([P.sector, P.marketCap].filter(Boolean).join(' · ') || P.name || ''), null, `${concl({ text: P.about, simple: P.simple })}
        ${kvGrid([P.sector && ['Sektor', esc(P.sector)], P.industry && ['Industri', esc(P.industry)], P.marketCap && ['Kapitalisasi pasar', esc(P.marketCap)], P.listed && ['Tercatat sejak', esc(String(P.listed))]])}
        ${P.segments?.length ? `<span class="anl-lab">Sumber pendapatan</span><div class="anl-list">${P.segments.map((s) => `<div><span>${esc(s.name)}</span><b>${esc(s.share || '')}</b></div>`).join('')}</div>` : ''}
        ${P.shareholders?.length ? `<span class="anl-lab">Pemegang saham utama</span><div class="anl-list">${P.shareholders.map((s) => `<div><span>${esc(s.name)}</span><b>${esc(s.pct || '')}</b></div>`).join('')}</div>` : ''}`),
      sec(a, 'fin', 'file-spreadsheet', '#6366F1', 'Laporan keuangan', esc(F.period || ''), asp.fundamental?.level, `${F.rows?.length ? `<div class="anl-table">${F.rows.map((r) => `<div><span>${aiTxt(r.label)}${r.note ? `<small>${aiTxt(r.note)}</small>` : ''}</span><b>${esc(r.value || '–')}</b><em class="${/^\s*-|turun/i.test(r.change || '') ? 'down' : 'up'}">${esc(r.change || '')}</em></div>`).join('')}</div>` : ''}${concl(F)}${concl(asp.fundamental)}`),
      sec(a, 'val', 'scale', '#F59E0B', 'Rasio, valuasi & pesaing', esc((A.ratios || []).slice(0, 2).map((r) => `${r.key} ${r.value}`).join(' · ')), asp.valuation?.level, `${A.ratios?.length ? `<div class="anl-table ratios">${A.ratios.map((r) => `<div><span>${aiTxt(r.key)}${r.context ? `<small>${aiTxt(r.context)}</small>` : ''}</span><b>${esc(r.value || '–')}</b></div>`).join('')}</div>` : ''}
        ${concl(A.valuation || asp.valuation)}
        ${A.peers?.length ? `<span class="anl-lab">Dibanding pesaing</span><div class="anl-peers"><div class="hd"><span>Saham</span><span>${linkTerms('PER')}</span><span>${linkTerms('PBV')}</span><span>${linkTerms('ROE')}</span><span>Yield</span></div><div class="row me"><span>${esc(a.code)}</span><span>${esc((A.ratios || []).find((r) => /^per$/i.test(r.key))?.value || '–')}</span><span>${esc((A.ratios || []).find((r) => /^pbv$/i.test(r.key))?.value || '–')}</span><span>${esc((A.ratios || []).find((r) => /^roe$/i.test(r.key))?.value || '–')}</span><span>${esc((A.ratios || []).find((r) => /yield/i.test(r.key))?.value || '–')}</span></div>${A.peers.map((pp) => `<div class="row"><span>${esc(pp.code || pp.name)}</span><span>${esc(pp.per || '–')}</span><span>${esc(pp.pbv || '–')}</span><span>${esc(pp.roe || '–')}</span><span>${esc(pp.yield || '–')}</span></div>`).join('')}</div>` : ''}`),
      sec(a, 'div', 'coins', '#10B981', 'Dividen', yd[0] ? `${yd[0].year}: ${rp(Math.round(yd[0].perShare))}/lembar` : esc(D.next || ''), asp.dividend?.level, `${yd.length ? `<span class="anl-lab">Dividen per lembar (data bursa)</span><div class="anl-bars">${(() => { const mx = Math.max(...yd.map((x) => x.perShare)); return yd.slice().reverse().map((x) => `<div><b>${rp(Math.round(x.perShare))}</b><i style="height:${Math.max(6, (x.perShare / mx) * 70)}px"></i><small>${x.year}</small></div>`).join(''); })()}</div>` : ''}
        ${D.rows?.length ? `<div class="anl-table">${D.rows.map((r) => `<div><span>${esc(String(r.year))}</span><b>${esc(r.perShare || '–')}</b><em>${esc([r.yield && `yield ${r.yield}`, r.payout && `payout ${r.payout}`].filter(Boolean).join(' · '))}</em></div>`).join('')}</div>` : ''}
        ${m.p.income ? `<p class="form-note">Yang sudah Anda terima: <b>${rp(m.p.income)}</b>.</p>` : ''}
        ${D.next ? `<p class="anl-next"><i data-lucide="calendar"></i>${aiTxt(D.next)}</p>` : ''}${concl(D)}`),
      sec(a, 'news', 'newspaper', '#EC4899', 'Berita & katalis', A.news?.length ? `${A.news.length} berita · terbaru ${esc(A.news[0].date || '')}` : '', asp.risk ? null : null, `${A.news?.length ? `<div class="anl-news">${A.news.map((n) => `<div><small>${esc(n.date || '')} · ${esc(n.source || '')}</small><b>${aiTxt(n.title)}</b><p>${aiTxt(n.summary)}</p></div>`).join('')}</div>` : ''}
        ${A.catalysts?.length ? `<span class="anl-lab">Yang bisa mendorong kinerja</span><ul class="anl-ul good">${A.catalysts.map((x) => `<li>${aiTxt(x)}</li>`).join('')}</ul>` : ''}`),
      sec(a, 'risk', 'triangle-alert', '#F43F5E', 'Risiko & yang perlu dipantau', `${(A.risks || []).length} risiko · ${(A.watch || []).length} hal dipantau`, asp.risk?.level, `${concl(asp.risk)}
        ${A.risks?.length ? `<span class="anl-lab">Risiko utama</span><ul class="anl-ul bad">${A.risks.map((x) => `<li>${aiTxt(x)}</li>`).join('')}</ul>` : ''}
        ${A.watch?.length ? `<span class="anl-lab">Perlu dipantau</span><ul class="anl-ul watch">${A.watch.map((x) => `<li>${aiTxt(x)}</li>`).join('')}</ul>` : ''}`),
    );
  }
  if (cloudOn()) {
    const qa = ai?.qa || [], asking = ANL.ask[a.code];
    sections.push(sec(a, 'ask', 'sparkles', '#8B5CF6', 'Tanya AI soal saham ini', qa.length ? `${qa.length} pertanyaan` : 'mis. kenapa laba turun?', null, `<div class="anl-ask"><input class="field" id="anlQ-${a.id}" maxlength="300" placeholder="Tanya apa saja tentang ${esc(a.code)}…" autocomplete="off"><button class="btn2" data-a="anlAsk" data-id="${a.id}" ${asking ? 'disabled' : ''}><i data-lucide="${asking ? 'loader' : 'send'}" class="${asking ? 'spin' : ''}"></i>${asking ? 'Berpikir…' : 'Tanya'}</button></div>
      <div class="anl-chips">${['Kenapa harganya bergerak begini?', 'Apa arti laporan keuangan terakhir?', 'Seberapa aman dividennya?', 'Apa risiko terbesarnya?'].map((q) => `<button class="chip" data-a="anlQuick" data-id="${a.id}" data-q="${esc(q)}">${esc(q)}</button>`).join('')}</div>
      ${qa.map((x) => `<div class="anl-qa"><b>${esc(x.q)}</b><p>${aiTxt(x.a).replace(/\n/g, '<br>')}</p>${x.sources?.length ? `<small>Sumber: ${x.sources.slice(0, 3).map((s) => /^https?:\/\//.test(s.url) ? `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.title)}</a>` : '').join(' · ')}</small>` : ''}</div>`).join('')}`));
  }
  if (ai) sections.push(sec(a, 'src', 'book-open', '#64748B', 'Sumber & catatan', `${(ai.sources || []).length} sumber · ${esc(String(A.asOf || ai.at || '').slice(0, 10))}`, null, `${ai.grounded === false ? '<p class="anl-err"><i data-lucide="info"></i>Analisis ini dibuat tanpa pencarian web, jadi angka bisa tidak terbaru. Coba Perbarui lagi nanti.</p>' : ''}
    ${(ai.sources || []).length ? `<div class="anl-src">${ai.sources.map((s) => /^https?:\/\//.test(s.url) ? `<a href="${esc(s.url)}" target="_blank" rel="noopener"><i data-lucide="external-link"></i>${esc(s.title)}</a>` : '').join('')}</div>` : ''}
    <p class="form-note">Dibuat ${esc(dayLabel(String(ai.at).slice(0, 10), T()).toLowerCase())} oleh ${esc((ai.model || 'Gemini').replace('gemini-', 'Gemini '))} dari sumber publik. Harga & riwayat dari Yahoo Finance (bisa tertunda). Informasi ini bukan rekomendasi beli atau jual; periksa laporan resmi di idx.co.id sebelum mengambil keputusan.</p>`));
  return `${head}${summary}<div class="anl-secs">${sections.join('')}</div>`;
}
function anlRedraw(id) { const sh = $('layer').querySelector(`.sheet[data-key="asset:${id}"]`); if (sh) { sheetKey = 'asset:' + id; sAsset(id); } }
async function anlEnsure(id) {
  const a = ASSETS().find((x) => x.id === id); if (!a || !a.code || SH[a.code] || ANL.busyH?.[a.code]) return;
  if (!cloudOn()) { anlRedraw(id); return; }
  (ANL.busyH ||= {})[a.code] = true;
  try { SH[a.code] = await cloud.stockHistory(a.code); delete ANL.err[a.code]; }
  catch (e) { ANL.err[a.code] = cloud.cloudError(e); }
  finally { ANL.busyH[a.code] = false; anlRedraw(id); }
}
const ANL_STEPS = ['Mengambil riwayat harga…', 'Mencari laporan keuangan terbaru…', 'Membandingkan dengan pesaing…', 'Membaca berita 12 bulan terakhir…', 'Menimbang risiko…', 'Menulis ringkasan dalam dua gaya bahasa…'];
async function anlRun(id) {
  const a = ASSETS().find((x) => x.id === id); if (!a?.code || ANL.busy[a.code]) return;
  ANL.busy[a.code] = true; delete ANL.err[a.code]; anlRedraw(id);
  let k = 0; const tick = setInterval(() => { const el = $('anlStep-' + id); if (el) { el.classList.remove('in'); void el.offsetWidth; el.textContent = ANL_STEPS[++k % ANL_STEPS.length]; el.classList.add('in'); } }, 3200);
  try {
    if (!SH[a.code]) { try { SH[a.code] = await cloud.stockHistory(a.code); } catch { /* the AI can still run */ } }
    const h = SH[a.code], t = h ? tech(h.bars) : null, m = anlPosition(a, t?.price);
    const res = await cloud.stockAnalysis(a.code, anlFacts(a, t, m));
    const prev = anlAI(a.code);
    store.setSetting('stockAI', { ...(store.data.settings.stockAI || {}), [a.code]: { ...res, qa: prev?.qa || [] } });
    FOLD.add(`anl-${a.id}-pos`); // after the first analysis the summary is followed by the position
    toast(`Analisis ${a.code} selesai`);
  } catch (e) { ANL.err[a.code] = cloud.cloudError(e); }
  finally { clearInterval(tick); ANL.busy[a.code] = false; anlRedraw(id); }
}
async function anlAsk(id, q) {
  const a = ASSETS().find((x) => x.id === id); if (!a?.code) return;
  const question = (q || $('anlQ-' + id)?.value || '').trim(); if (!question) { toast('Tulis pertanyaannya dulu'); return; }
  if (ANL.ask[a.code]) return;
  ANL.ask[a.code] = true; anlRedraw(id);
  const ai = anlAI(a.code), A = ai?.ai || {};
  const ctx = JSON.stringify({ ringkasan: A.summary?.points, aspek: A.aspects, rasio: (A.ratios || []).slice(0, 8), periode: A.financials?.period });
  try {
    const r = await cloud.stockAsk(a.code, question, ctx);
    const cur = anlAI(a.code) || { at: new Date().toISOString(), ai: {}, sources: [], qa: [] };
    store.setSetting('stockAI', { ...(store.data.settings.stockAI || {}), [a.code]: { ...cur, qa: [{ q: question, a: r.answer, sources: r.sources || [], at: r.at }, ...(cur.qa || [])].slice(0, 8) } });
  } catch (e) { toast(cloud.cloudError(e)); }
  finally { ANL.ask[a.code] = false; anlRedraw(id); }
}
/** A short explanation bubble under a tapped term. */
function showTerm(el) {
  document.querySelectorAll('.term-pop').forEach((x) => x.remove());
  const t = termByKey(el.dataset.t); if (!t) return;
  const host = el.closest('.sheet-body') || app(), hr = host.getBoundingClientRect(), r = el.getBoundingClientRect();
  const pop = document.createElement('div'); pop.className = 'term-pop';
  pop.innerHTML = `<b>${esc(t.name)}</b><p>${esc(t.text)}</p>`;
  host.appendChild(pop);
  const left = Math.max(8, Math.min(hr.width - pop.offsetWidth - 8, r.left - hr.left - 20));
  pop.style.left = left + 'px'; pop.style.top = r.bottom - hr.top + host.scrollTop + 6 + 'px';
}

/* ================= foldable cards ================= */
/** Folds opened in this session; every fold starts closed when the app opens. */
const FOLD = new Set();
const FOLD_ST_RE = /<span class="status ?([^"]*)"[^>]*>([^<]*)<\/span>/;
/**
 * A card that folds: coloured icon, title, short status and quick buttons stay visible; the body opens with a
 * spring and its rows appear one after another. Without `status` the first status pill of the body is used.
 */
function foldHTML(id, o) {
  const open = FOLD.has(id), m = o.status === undefined ? o.body.match(FOLD_ST_RE) : null;
  const st = o.status !== undefined ? o.status : m ? m[2] : '', cls = o.stCls !== undefined ? o.stCls : m ? m[1] : '';
  return `<div class="card fold${open ? ' open' : ''}${o.cls ? ' ' + o.cls : ''}" data-fold="${id}" style="--fc:${o.color};--i:${o.i ?? 0}">
    <div class="fold-h"><button class="fold-t" data-a="fold" data-id="${id}" aria-expanded="${open}"><span class="ic"><i data-lucide="${o.icon}"></i></span><span class="fold-tt"><b>${o.title}</b>${st ? `<small class="fold-st ${cls}">${st}</small>` : ''}</span></button>${o.actions || ''}<button class="fold-chev" data-a="fold" data-id="${id}" aria-label="Buka atau tutup ${o.title}"><i data-lucide="chevron-down"></i></button></div>
    <div class="fold-b"${open ? '' : ' hidden'}><div class="fold-in"${o.bodyId ? ` id="${o.bodyId}"` : ''}>${o.body}</div></div></div>`;
}
const foldAct = (a, icon, label, extra = '') => `<button class="fold-act" data-a="${a}" ${extra} aria-label="${label}" title="${label}"><i data-lucide="${icon}"></i></button>`;
/** Copy the body's status pill into the folded header after the body was redrawn. */
function foldSync(id) {
  const card = document.querySelector(`[data-fold="${id}"]`); if (!card) return;
  const s = card.querySelector('.fold-in .status'), t = card.querySelector('.fold-st'); if (!s || !t) return;
  t.textContent = s.textContent; t.className = 'fold-st ' + [...s.classList].filter((c) => c !== 'status').join(' ');
}
function toggleFold(id) {
  const card = document.querySelector(`[data-fold="${id}"]`); if (!card) return;
  const body = card.querySelector('.fold-b'), inner = body.firstElementChild, open = !FOLD.has(id);
  if (open) FOLD.add(id); else FOLD.delete(id);
  card.classList.toggle('open', open);
  card.querySelector('.fold-t')?.setAttribute('aria-expanded', String(open));
  body.getAnimations().forEach((x) => x.cancel()); inner.getAnimations().forEach((x) => x.cancel());
  if (open) {
    body.hidden = false; icons();
    body.querySelectorAll('.seg').forEach(placePill);
    if (reduced()) return;
    const h = inner.offsetHeight;
    // a soft spring: a little past the full height, then settle
    body.animate([{ height: '0px', opacity: 0.2 }, { height: Math.round(h * 1.035) + 'px', opacity: 1, offset: 0.7 }, { height: h + 'px', opacity: 1 }], { duration: 560, easing: 'cubic-bezier(.2,.75,.25,1)' });
    [...inner.children].forEach((c, i) => c.animate([{ opacity: 0, transform: 'translateY(-10px) scale(.98)' }, { opacity: 1, transform: 'none' }], { duration: 420, delay: 90 + Math.min(i, 8) * 55, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' }));
    card.querySelector('.fold-h .ic')?.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.22) rotate(-8deg)' }, { transform: 'scale(1)' }], { duration: 480, easing: 'cubic-bezier(.3,1.4,.5,1)' });
  } else {
    if (reduced()) { body.hidden = true; return; }
    const h = body.offsetHeight;
    inner.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(-6px)' }], { duration: 180, easing: 'ease-in', fill: 'forwards' });
    const a = body.animate([{ height: h + 'px' }, { height: '0px' }], { duration: 340, delay: 90, easing: 'cubic-bezier(.55,0,.25,1)', fill: 'forwards' });
    a.onfinish = () => { if (!FOLD.has(id)) body.hidden = true; inner.getAnimations().forEach((x) => x.cancel()); a.cancel(); };
  }
}
/** Open a hidden block (more planner notes) with the same spring and staggered rows. */
function springOpen(el) {
  el.hidden = false; icons();
  if (reduced()) return;
  const h = el.offsetHeight;
  el.animate([{ height: '0px', opacity: 0 }, { height: h + 'px', opacity: 1 }], { duration: 480, easing: 'cubic-bezier(.2,.75,.25,1)' });
  [...el.children].forEach((c, i) => c.animate([{ opacity: 0, transform: 'translateY(-10px)' }, { opacity: 1, transform: 'none' }], { duration: 380, delay: 80 + i * 60, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' }));
}

function rulesCardHTML() {
  const rs = RULES();
  return `<div class="card"><h4>Transaksi berulang ${rs.length ? `<span class="status">${rs.length} jadwal</span>` : ''}</h4>
    ${rs.length ? rs.map((r) => { const c = ruleCat(r); return `<button class="set-row" data-a="ruleEdit" data-id="${r.id}"><span class="ic" style="--c:${c.c}"><i data-lucide="${c.i}"></i></span><div class="t"><b>${esc(r.note)}</b><small>${scheduleLabel(r)} · ${r.auto ? 'otomatis' : 'tanya dulu'} · berikutnya ${dayLabel(nextAfter(r, r.last), T())}</small></div><span class="amt ${r.type}">${money(r.amount)}</span></button>`; }).join('')
    : '<p class="about" style="margin:0">Gaji, cicilan, atau langganan bisa dicatat otomatis setiap bulan. Buka transaksinya (misalnya gaji) di Beranda, lalu ketuk <b>Jadikan berulang</b>.</p>'}</div>`;
}
function vLainnya() {
  const kw = Object.entries(store.data.learned), set = store.data.settings, fk = set.fixedKeys || [], rs = RULES();
  const lockLbl = { 0: 'langsung', 60: '1 menit', 300: '5 menit' }[set.lockAfter] || `${Math.round((set.lockAfter || 60) / 60)} menit`;
  const themeLbl = { system: 'Ikuti sistem', light: 'Terang', dark: 'Gelap' }[set.theme] || 'Ikuti sistem';
  const nCats = Object.keys(CATS).filter((k) => !CATS[k].system && !CATS[k].hidden && (!CATS[k].book || CATS[k].book === BK())).length;
  let n = 0; const f = (id, o) => foldHTML(id, { ...o, i: n++ });
  return `<div class="inner">
  <header class="top"><h2 class="title">Lainnya</h2></header>
  <div class="folds">
  ${f('prof', { icon: 'user', color: '#13A894', title: 'Profil', status: esc(set.name || 'Tanpa nama'), body: `<button class="set-row" data-a="rename"><span class="ic" style="--c:#13A894"><i data-lucide="user"></i></span><div class="t"><b>${esc(set.name || 'Tanpa nama')}</b><small>Nama sapaan di Beranda · ketuk untuk mengubah</small></div><i data-lucide="chevron-right"></i></button>` })}
  ${f('rules', { icon: 'repeat', color: '#0EA5E9', title: 'Transaksi berulang', status: rs.length ? `${rs.length} jadwal` : 'Belum ada', body: rulesCardHTML() })}
  ${f('refresh', { icon: 'refresh-cw', color: '#10B981', title: 'Segarkan aplikasi', actions: foldAct('appRefresh', 'refresh-cw', 'Segarkan sekarang'), bodyId: 'rfCard', body: refreshInner() })}
  ${f('cloud', { icon: 'cloud', color: '#3D8BFF', title: 'Cadangan online', actions: cloudOn() ? foldAct('cloudSync', 'refresh-cw', 'Sinkronkan sekarang') : '', body: cloudCardHTML() })}
  ${f('partner', { icon: 'heart', color: '#EC4899', title: 'Pasangan', actions: PT.waiting.length ? foldAct('inboxOpen', 'inbox', 'Buka kiriman') : '', bodyId: 'ptCard', body: ptInner() })}
  ${location.hostname === 'localhost' ? f('fxdemo', { icon: 'sparkles', color: '#F59E0B', title: 'Demo animasi', status: 'hanya di server uji', body: `<div class="btn-row" style="margin:0"><button class="btn2" data-a="fxDemo" data-v="in"><i data-lucide="mail"></i>Terima</button><button class="btn2" data-a="fxDemo" data-v="out"><i data-lucide="send"></i>Kirim</button><button class="btn2" data-a="fxDemo" data-v="invite"><i data-lucide="heart"></i>Undangan</button></div>` }) : ''}
  ${f('backup', { icon: 'download', color: '#F59E0B', title: 'Cadangan manual', status: S.persisted ? 'Penyimpanan permanen aktif' : 'File .json', body: `<p class="about" style="margin:0 0 4px">File cadangan (.json) bisa disimpan di Files atau Google Drive dan dipulihkan di perangkat mana pun.</p>
    <div class="btn-row"><button class="btn2" data-a="backup"><i data-lucide="download"></i>Ekspor cadangan</button><button class="btn2" data-a="restore"><i data-lucide="upload"></i>Pulihkan dari file</button></div>
    <input type="file" id="restoreFile" accept="application/json,.json" hidden>` })}
  ${f('security', { icon: 'lock', color: '#8B5CF6', title: 'Keamanan', status: pinOn() ? `PIN${set.bioId ? ' + Face ID' : ''} · kunci ${lockLbl}` : 'Tidak dikunci', stCls: pinOn() ? 'good' : '', body: `<button class="set-row" data-a="pinToggle"><span class="ic" style="--c:#8B5CF6"><i data-lucide="lock"></i></span><div class="t"><b>Kunci PIN</b><small>${pinOn() ? `Aktif · PIN ${set.pinLen} digit diminta saat aplikasi dibuka` : 'Belum aktif · ketuk untuk membuat PIN'}</small></div><span class="sw ${pinOn() ? 'on' : ''}"><i></i></span></button>
    ${pinOn() ? `<button class="set-row" data-a="pinChange"><span class="ic" style="--c:#3D8BFF"><i data-lucide="key-round"></i></span><div class="t"><b>Ubah PIN</b><small>Butuh PIN lama</small></div><i data-lucide="chevron-right"></i></button>` : ''}
    ${S.bioAvail ? `<button class="set-row" data-a="bioToggle"><span class="ic" style="--c:#13A894"><i data-lucide="scan-face"></i></span><div class="t"><b>Face ID / Touch ID</b><small>${set.bioId ? 'Aktif di perangkat ini' : 'Buka dengan wajah atau sidik jari'}</small></div><span class="sw ${set.bioId ? 'on' : ''}"><i></i></span></button>` : ''}
    ${`<div class="set-row"><span class="ic" style="--c:#F0A010"><i data-lucide="hourglass"></i></span><div class="t"><b>Kunci otomatis</b><small>Setelah aplikasi ditinggal ke latar belakang</small></div></div>
    <div class="seg" id="lockSeg"><span class="pill"></span>${[[0, 'Langsung'], [60, '1 menit'], [300, '5 menit']].map(([v, l]) => `<button class="${set.lockAfter === v ? 'on' : ''}" data-a="lockAfter" data-v="${v}">${l}</button>`).join('')}</div>`}
    <p class="about" style="margin:10px 0 0">Kunci PIN mencegah orang lain membuka Do it Dip di perangkat ini. Data tetap tersimpan di perangkat dan tidak dienkripsi, jadi tetap simpan cadangan di tempat aman.</p>` })}
  ${f('receipt', { icon: 'scan-line', color: '#E04BB5', title: 'Baca struk', status: (set.receiptMode || 'ai') === 'ai' ? 'AI (Gemini)' : 'OCR di HP', body: `<div class="seg" id="rcSeg"><span class="pill"></span>${[['ai', 'AI (Gemini)', 'sparkles'], ['ocr', 'OCR di HP', 'scan-line']].map(([k, l, i]) => `<button class="${(set.receiptMode || 'ai') === k ? 'on' : ''}" data-a="receiptMode" data-v="${k}"><i data-lucide="${i}"></i>${l}</button>`).join('')}</div>
    <p class="about" style="margin:10px 0 0">${(set.receiptMode || 'ai') === 'ai' ? `Foto struk dibaca Gemini lewat cadangan online${cloudOn() ? '' : ' <b>(sambungkan cadangan online dulu)</b>'}; gratis sampai ±500 struk per hari. Kalau offline atau kuota habis, otomatis dibaca OCR di HP.` : 'Foto struk dibaca langsung di HP (Tesseract), tanpa internet setelah unduhan pertama. Lebih lambat dan kurang teliti dibanding AI.'}</p>` })}
  ${f('theme', { icon: 'palette', color: '#F97316', title: 'Tampilan', status: themeLbl, body: `<div class="seg" id="themeSeg"><span class="pill"></span>${[['system', 'Sistem', 'monitor-smartphone'], ['light', 'Terang', 'sun'], ['dark', 'Gelap', 'moon']].map(([k, l, i]) => `<button class="${set.theme === k ? 'on' : ''}" data-a="theme" data-v="${k}"><i data-lucide="${i}"></i>${l}</button>`).join('')}</div>` })}
  ${f('cats', { icon: 'tags', color: '#8B5CF6', title: 'Kategori', status: `${nCats} kategori`, body: `<button class="set-row" data-a="catsOpen"><span class="ic" style="--c:#8B5CF6"><i data-lucide="tags"></i></span><div class="t"><b>Kelola kategori</b><small>Tambah, ubah nama, ikon, warna, subkategori, atau sembunyikan</small></div><i data-lucide="chevron-right"></i></button>` })}
  ${f('memory', { icon: 'brain', color: '#06B6D4', title: 'Kata & frasa yang diingat', status: kw.length || fk.length ? `${kw.length + fk.length} ingatan` : 'Belum ada', body: `<p class="about" style="margin:0">${kw.length || fk.length ? 'Ketuk untuk melupakan satu ingatan.' : 'Belum ada. Saat mencatat lewat kalimat, ganti kategori di pratinjau; aplikasi akan mengingatnya.'}</p>
    ${kw.length ? `<div class="kw">${kw.map(([w, v]) => `<button data-a="unlearn" data-w="${esc(w)}" style="--c:${CATS[v.cat]?.c || '#94A3B8'}">${esc(w)} → ${esc(CATS[v.cat]?.n || v.cat)} · ${esc(v.sub)}<i data-lucide="x"></i></button>`).join('')}</div>` : ''}
    ${fk.length ? `<div class="kw">${fk.map((w) => `<button data-a="unfix" data-w="${esc(w)}" style="--c:#64748B"><i data-lucide="lock" style="opacity:1"></i>${esc(w)} → tetap<i data-lucide="x"></i></button>`).join('')}</div>` : ''}` })}
  ${f('data', { icon: 'database', color: '#64748B', title: 'Data', status: `${store.data.txs.length.toLocaleString('id-ID')} transaksi`, body: `<button class="set-row" data-a="excel"><span class="ic" style="--c:#1E9E4F"><i data-lucide="file-down"></i></span><div class="t"><b>Ekspor ke Excel</b><small>Ringkasan, transaksi, dan per kategori (.xlsx)</small></div><i data-lucide="chevron-right"></i></button>
    <button class="set-row danger-row" data-a="wipe"><span class="ic" style="--c:#F43F5E"><i data-lucide="trash-2"></i></span><div class="t"><b>Hapus semua data</b><small>Transaksi, dompet, dan pengaturan di perangkat ini</small></div><i data-lucide="chevron-right"></i></button>` })}
  </div>
  <p class="lainnya-foot">Do it Dip · versi ${esc(buildLabel())} · ${store.data.txs.length.toLocaleString('id-ID')} transaksi tersimpan</p></div>`;
}
function placePill(seg) { if (!seg) return; const on = seg.querySelector('button.on'), pill = seg.querySelector('.pill'); if (!on || !pill) return; pill.style.width = on.offsetWidth + 'px'; pill.style.transform = `translateX(${on.offsetLeft - 4}px)`; }

/* ================= panels: render + stacked "deck" ================= */
let PANELS = [];
const VIEWS = [vHome, vRekap, vDompet, vLainnya];
function renderPanel(i, arg) {
  const p = PANELS[i]; p.innerHTML = VIEWS[i](arg);
  if (i === 0) {
    setOdo($('odo'), S.dispTotal, true); bindHero();
    if (!store.data.settings.lpLearned) { const t = p.querySelector('.list .tx[data-id]'); if (t) t.insertAdjacentHTML('beforeend', '<span class="lp-hint"><i data-lucide="pointer"></i>Tahan</span>'); }
  }
  if (i === 1) placePill($('rkSeg'));
  if (i === 2) { layoutStack(); initCards(); bindStack(); }
  if (i === 3) { placePill($('themeSeg')); placePill($('lockSeg')); placePill($('rcSeg')); }
}
function renderAll() { checkBudgets(); for (let i = 0; i < 4; i++) renderPanel(i); icons(); }
function refresh() { S.dispTotal = heroVal(); renderAll(); setOdo($('odo'), S.dispTotal, true); if (S.drill) rerenderDrill(); renderDesk(); }
function onPhoneShown() { tabCenters = []; refresh(); requestAnimationFrame(() => { measureTabs(); moveInd(S.pos); placePill($('themeSeg')); placePill($('rcSeg')); placePill($('rkSeg')); }); }
/** AI receipt reading is used when chosen, online and signed in to the online backup (the function needs the login). */
const aiReady = () => store.data.settings.receiptMode !== 'ocr' && navigator.onLine && !!store.data.settings.cloudEmail;
function playPanel(i) {
  const p = PANELS[i]; p.classList.remove('pre'); p.classList.remove('play'); void p.offsetWidth; p.classList.add('play');
  p.querySelectorAll('[data-count]').forEach(countUp);
  if (!reduced()) p.querySelectorAll('.seg[data-len]').forEach((s, j) => { const len = Number(s.dataset.len), C = Number(s.dataset.c); s.animate([{ strokeDasharray: `0 ${C}` }, { strokeDasharray: `${len} ${C}` }], { duration: 800, delay: 150 + j * 80, easing: 'cubic-bezier(.3,.9,.3,1)', fill: 'backwards' }); });
  if (i === 3) { placePill($('themeSeg')); placePill($('lockSeg')); placePill($('rcSeg')); }
}
let tabCenters = [];
function measureTabs() { const tb = $('tabbar'), r = tb.getBoundingClientRect(); tabCenters = [...tb.querySelectorAll('.tab')].map((b) => { const q = b.getBoundingClientRect(); return q.left + q.width / 2 - r.left; }); }
function moveInd(p) {
  if (!tabCenters.length || !tabCenters[0]) measureTabs();
  const lo = Math.max(0, Math.min(3, Math.floor(p))), hi = Math.min(3, lo + 1), f = Math.max(0, Math.min(1, p - lo));
  const x = tabCenters[lo] + (tabCenters[hi] - tabCenters[lo]) * f, stretch = Math.sin(f * Math.PI), w = 54 + stretch * (Math.abs(tabCenters[hi] - tabCenters[lo]) * 0.55);
  const ind = $('ind'); ind.style.width = w + 'px'; ind.style.transform = `translateX(${x - w / 2}px) scaleY(${1 - stretch * 0.18})`;
  const near = Math.round(Math.max(0, Math.min(3, p))); document.querySelectorAll('.tab').forEach((b, i) => b.classList.toggle('on', i === near));
}
function setPos(p) {
  S.pos = p;
  for (let i = 0; i < 4; i++) {
    const d = i - p, el = PANELS[i];
    if (d >= 1 || d <= -1) { el.style.visibility = 'hidden'; el.style.transform = `translate3d(${d > 0 ? 100 : -35}%,0,0)`; el.classList.remove('peek'); continue; }
    el.style.visibility = 'visible';
    if (d <= 0) { const a = -d; el.style.transform = `translate3d(${-a * 35}%,0,0) scale(${1 - a * 0.1})`; el.style.opacity = String(1 - a * 0.55); el.style.borderRadius = a * 36 + 'px'; el.style.zIndex = '1'; el.classList.remove('peek'); }
    else { el.style.transform = `translate3d(${d * 100}%,0,0)`; el.style.opacity = '1'; el.style.borderRadius = Math.min(d * 5, 1) * 36 + 'px'; el.style.zIndex = '2'; el.classList.add('peek'); }
  }
  moveInd(p);
}
let springRaf = null;
function springTo(target, v0) {
  cancelAnimationFrame(springRaf);
  if (reduced()) { setPos(target); arrive(target); return; }
  let p = S.pos, v = v0 || 0, last = performance.now();
  const step = (now) => {
    const dt = Math.min(32, now - last) / 1000; last = now; const a = 230 * (target - p) - 26 * v; v += a * dt; p += v * dt;
    if (Math.abs(target - p) < 0.0006 && Math.abs(v) < 0.02) { setPos(target); arrive(target); return; }
    setPos(p); springRaf = requestAnimationFrame(step);
  };
  springRaf = requestAnimationFrame(step);
}
function arrive(i) { if (i !== S.idx) { const old = S.idx; S.idx = i; PANELS[old].classList.remove('play'); PANELS[old].classList.add('pre'); playPanel(i); } }
function goTab(i, v0) { i = Math.max(0, Math.min(3, i)); if (!$('drill').hidden) closeDrill(true); springTo(i, v0); }

/* ================= gestures ================= */
function drag(el, h) {
  let st = null;
  const start = (x, y, e) => { st = { x0: x, y0: y, lx: x, ly: y, lt: performance.now(), vx: 0, vy: 0, dx: 0, dy: 0, lock: null, target: e.target }; if (h.start && h.start(st, e) === false) st = null; };
  const move = (x, y, e) => { if (!st) return; const now = performance.now(), dt = Math.max(1, now - st.lt); st.vx = 0.8 * ((x - st.lx) / dt) + 0.2 * st.vx; st.vy = 0.8 * ((y - st.ly) / dt) + 0.2 * st.vy; st.lx = x; st.ly = y; st.lt = now; st.dx = x - st.x0; st.dy = y - st.y0; h.move(st, e); };
  const end = (e) => { if (!st) return; const s = st; st = null; h.end(s, e); };
  el.addEventListener('touchstart', (e) => { if (e.touches.length > 1) return; const t = e.touches[0]; start(t.clientX, t.clientY, e); }, { passive: true });
  el.addEventListener('touchmove', (e) => { const t = e.touches[0]; move(t.clientX, t.clientY, e); }, { passive: false });
  el.addEventListener('touchend', end); el.addEventListener('touchcancel', end);
  el.addEventListener('mousedown', (e) => {
    if (e.button !== 0 || (e.sourceCapabilities && e.sourceCapabilities.firesTouchEvents)) return; start(e.clientX, e.clientY, e);
    const mm = (ev) => move(ev.clientX, ev.clientY, ev), up = (ev) => { window.removeEventListener('mousemove', mm); window.removeEventListener('mouseup', up); end(ev); };
    window.addEventListener('mousemove', mm); window.addEventListener('mouseup', up);
  });
}
function markDragged() { S.justDragged = true; setTimeout(() => (S.justDragged = false), 60); }
const rubber = (x, lim) => lim * (1 - Math.exp(-x / lim));
function relPt(cx, cy) { const p = app(), r = p.getBoundingClientRect(); return { x: cx - r.left - p.clientLeft, y: cy - r.top - p.clientTop }; }
function rel(el) { const r = el.getBoundingClientRect(); return relPt(r.left + r.width / 2, r.top + r.height / 2); }

function bindTrack() {
  drag($('track'), {
    start(st) { cancelLongPress(); cancelAnimationFrame(springRaf); st.p0 = S.pos; st.W = $('track').clientWidth; },
    move(st, e) {
      if (!st.lock) {
        const ax = Math.abs(st.dx), ay = Math.abs(st.dy); if (ax < 8 && ay < 8) return; cancelLongPress();
        if (ax > ay * 1.15 && !st.target.closest('.hscroll,.ex,textarea,input')) st.lock = 'h';
        else if (st.dy > 0 && ay > ax && Math.round(S.pos) === 0 && PANELS[0].scrollTop <= 0) st.lock = 'pull';
        else { st.lock = 'v'; if (Math.abs(S.pos - Math.round(S.pos)) > 0.001) springTo(Math.round(S.pos)); }
        if (st.lock !== 'v') app().classList.add('dragging');
      }
      if (st.lock === 'h') { if (e.cancelable) e.preventDefault(); let p = st.p0 - st.dx / st.W; if (p < 0) p = -rubber(-p, 0.25); if (p > 3) p = 3 + rubber(p - 3, 0.25); setPos(p); }
      if (st.lock === 'pull') {
        if (e.cancelable) e.preventDefault(); const d = rubber(Math.max(0, st.dy), 150); st.pd = d; const inner = PANELS[0].firstElementChild; inner.style.transform = `translateY(${d}px)`; inner.style.transition = 'none';
        const pl = $('pull'); pl.style.opacity = String(Math.min(1, d / 60)); pl.style.transform = `translateX(-50%) translateY(${d * 0.25}px) scale(${0.7 + Math.min(1, d / 90) * 0.3})`;
        const ready = d > 88; pl.classList.toggle('ready', ready); $('pullTxt').textContent = ready ? 'Lepaskan untuk mencatat' : 'Tarik untuk mencatat';
      }
    },
    end(st) {
      app().classList.remove('dragging');
      if (st.lock === 'h') { markDragged(); let t = Math.round(S.pos); const v = (-st.vx * 1000) / st.W; if (Math.abs(st.vx) > 0.35) t = st.vx < 0 ? Math.floor(st.p0) + 1 : Math.ceil(st.p0) - 1; t = Math.max(0, Math.min(3, t)); if (!$('drill').hidden) closeDrill(true); springTo(t, v); }
      if (st.lock === 'pull') {
        markDragged(); const inner = PANELS[0].firstElementChild; inner.style.transition = 'transform .55s var(--spring)'; inner.style.transform = '';
        const pl = $('pull'); pl.style.transition = 'all .3s'; pl.style.opacity = '0'; setTimeout(() => { pl.style.transition = ''; pl.classList.remove('ready'); }, 300);
        if (st.pd > 88) { const r = rel(pl); openComposer('kalimat', r.x, r.y); }
      }
    },
  });
}
function bindHero() {
  const h = $('hero'); if (!h) return;
  h.addEventListener('mousemove', (e) => { if (reduced()) return; const r = h.getBoundingClientRect(), px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height; h.style.transform = `perspective(700px) rotateY(${(px - 0.5) * 12}deg) rotateX(${-(py - 0.5) * 12}deg)`; h.style.setProperty('--gx', px * 100 + '%'); h.style.setProperty('--gy', py * 100 + '%'); h.style.setProperty('--go', '1'); });
  h.addEventListener('mouseleave', () => { h.style.transform = ''; h.style.setProperty('--go', '.6'); });
}

/* ================= drill page ================= */
function openDrill(cat, x, y, flow = 'out') {
  S.drill = { cat, flow, sub: null, ox: x, oy: y }; const pg = $('drill'); pg.innerHTML = vDrill(); pg.hidden = false; pg.scrollTop = 0; pg.style.transform = ''; icons();
  pg.querySelectorAll('[data-count]').forEach(countUp);
  if (reduced()) return;
  const r = Math.hypot(Math.max(x, pg.clientWidth - x), Math.max(y, pg.clientHeight - y));
  pg.animate([{ clipPath: `circle(0px at ${x}px ${y}px)` }, { clipPath: `circle(${r}px at ${x}px ${y}px)` }], { duration: 620, easing: 'cubic-bezier(.65,0,.25,1)' });
}
function rerenderDrill() { const pg = $('drill'), st = pg.scrollTop; pg.innerHTML = vDrill(); icons(); pg.scrollTop = st; pg.querySelectorAll('.sa').forEach((e) => (e.style.animation = 'none')); }
function closeDrill(instant) {
  const pg = $('drill'); if (pg.hidden) return;
  if (instant || reduced() || !S.drill) { pg.hidden = true; S.drill = null; return; }
  const { ox, oy } = S.drill, r = Math.hypot(pg.clientWidth, pg.clientHeight);
  const a = pg.animate([{ clipPath: `circle(${r}px at ${ox}px ${oy}px)` }, { clipPath: `circle(0px at ${ox}px ${oy}px)` }], { duration: 460, easing: 'cubic-bezier(.65,0,.35,1)', fill: 'forwards' });
  onEnd(a, 460, () => { pg.hidden = true; S.drill = null; pg.style.transform = ''; a.cancel(); });
}
function bindDrill() {
  drag($('drill'), {
    start(st) { st.W = $('drill').clientWidth; },
    move(st, e) {
      if (!st.lock) { const ax = Math.abs(st.dx), ay = Math.abs(st.dy); if (ax < 8 && ay < 8) return; st.lock = st.dx > 0 && ax > ay * 1.2 ? 'h' : 'v'; }
      if (st.lock === 'h') { if (e.cancelable) e.preventDefault(); const pg = $('drill'); pg.style.transform = `translateX(${Math.max(0, st.dx)}px) scale(${1 - Math.min(0.08, (st.dx / st.W) * 0.12)})`; pg.style.borderRadius = Math.min(36, st.dx / 6) + 'px'; }
    },
    end(st) {
      if (st.lock !== 'h') return; markDragged(); const pg = $('drill');
      if (st.dx > st.W * 0.3 || st.vx > 0.5) { const a = pg.animate([{ transform: pg.style.transform }, { transform: `translateX(${st.W}px) scale(.9)` }], { duration: 280, easing: 'ease-in', fill: 'forwards' }); onEnd(a, 280, () => { pg.hidden = true; S.drill = null; pg.style.transform = ''; pg.style.borderRadius = ''; a.cancel(); }); }
      else { pg.style.transition = 'transform .4s var(--spring),border-radius .4s'; pg.style.transform = ''; pg.style.borderRadius = ''; setTimeout(() => (pg.style.transition = ''), 400); }
    },
  });
}

/* ================= composer ================= */
const MODES = [['kalimat', 'Kalimat', 'sparkles'], ['manual', 'Manual', 'keyboard'], ['struk', 'Struk', 'camera'], ['impor', 'Impor', 'file-spreadsheet']];
function composerHTML() {
  const edit = !!S.editId;
  return `<div class="co-head"><div class="co-row"><h3>${edit ? 'Ubah transaksi' : 'Catat transaksi'}</h3><button class="icon-btn" data-a="close" aria-label="Tutup"><i data-lucide="x"></i></button></div>
  ${edit ? '' : `<div class="modes" id="modes"><span class="pill"></span>${MODES.map(([k, l, i]) => `<button class="${S.mode === k ? 'on' : ''}" data-a="mode" data-mode="${k}"><i data-lucide="${i}"></i>${l}</button>`).join('')}</div>`}</div>
  <div class="co-body" id="cobody"><div id="modebody">${modeHTML()}</div></div>`;
}
const modeHTML = () => (S.mode === 'kalimat' ? mKalimat() : S.mode === 'manual' ? mManual() : S.mode === 'struk' ? mStruk() : mImpor());
function placeModePill() { const i = MODES.findIndex((m) => m[0] === S.mode), pill = document.querySelector('#modes .pill'); if (pill) pill.style.transform = `translateX(calc(${i * 100}% + ${i * 4}px))`; }
function openComposer(mode, x, y) {
  closeSheet(true); S.mode = mode; if (mode === 'manual' && !S.editId) S.m = S.m && S.m.amt ? S.m : newManual();
  const c = $('composer'); c.innerHTML = composerHTML(); c.hidden = false; icons(); placeModePill(); afterModeRender();
  S.co = { x, y };
  const focus = () => { const n = $('nl'); if (n) n.focus({ preventScroll: true }); };
  if (reduced()) { if (mode === 'kalimat') later(50, focus); return; }
  // Light on purpose (iPhone): three small circles grow with transform only (GPU-composited, tiny textures),
  // then the sheet fades/scales in from the touch point. No clip-path or border-radius animation, which forced
  // full-screen repaints every frame and could make Safari run out of memory and reload the app.
  const ph = app(), Wd = ph.clientWidth, H = ph.clientHeight, R = Math.hypot(Math.max(x, Wd - x), Math.max(y, H - y)), D = 80, k = (R * 2.1) / D, blobs = [];
  ['#BFF5E8', '#2CC4AB', '#0B7C8A'].forEach((col, i) => {
    const b = document.createElement('div'); b.className = 'splash'; b.style.cssText = `left:${x - D / 2}px;top:${y - D / 2}px;width:${D}px;height:${D}px;background:${col}`; ph.appendChild(b); blobs.push(b);
    b.animate([{ transform: 'scale(0)' }, { transform: `scale(${k.toFixed(2)})` }], { duration: 380, delay: i * 70, easing: 'cubic-bezier(.5,0,.2,1)', fill: 'both' });
  });
  sparks(x, y);
  const fab = $('fab'); if (fab) fab.animate([{ transform: 'translateY(-14px) rotate(-6deg)' }, { transform: 'translateY(-14px) rotate(135deg) scale(.6)' }], { duration: 380, easing: 'cubic-bezier(.3,1.4,.5,1)' });
  c.style.transformOrigin = `${x}px ${y}px`;
  const a = c.animate([{ opacity: 0, transform: 'scale(.94)' }, { opacity: 1, transform: 'none' }], { duration: 240, delay: 340, easing: 'ease-out', fill: 'backwards' });
  onEnd(a, 600, () => blobs.forEach((b) => b.remove()));
  [c.querySelector('.co-head'), $('modebody')].filter(Boolean).forEach((p, i) => p.animate([{ transform: 'translateY(28px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 420, delay: 420 + i * 80, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' }));
  if (mode === 'kalimat') later(700, focus);
}
function sparks(x, y) { if (reduced()) return; const ph = app(); for (let i = 0; i < 8; i++) { const s = document.createElement('span'); s.className = 'burst'; const a = (i / 8) * Math.PI * 2, r = 90 + Math.random() * 70; s.style.cssText = `left:${x}px;top:${y}px;background:#fff;width:7px;height:7px;border-radius:50%;--x:${Math.cos(a) * r}px;--y:${Math.sin(a) * r}px`; ph.appendChild(s); setTimeout(() => s.remove(), 950); } }
function closeComposer(to) {
  const c = $('composer'); if (c.hidden) return; clearTimers(); stopType();
  const done = () => { c.hidden = true; c.innerHTML = ''; S.editId = null; };
  const { x, y } = to || S.co || { x: c.clientWidth / 2, y: c.clientHeight - 40 };
  if (reduced()) { done(); return; }
  c.style.transformOrigin = `${x}px ${y}px`;
  const a = c.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(.9)' }], { duration: 260, easing: 'cubic-bezier(.5,0,.75,0)', fill: 'forwards' });
  onEnd(a, 260, () => { done(); a.cancel(); });
}
function switchMode(mode) {
  if (mode === S.mode) return; clearTimers(); stopType();
  const dir = MODES.findIndex((m) => m[0] === mode) > MODES.findIndex((m) => m[0] === S.mode) ? 1 : -1; S.mode = mode;
  if (mode === 'manual' && !S.m) S.m = newManual();
  document.querySelectorAll('#modes button').forEach((b) => b.classList.toggle('on', b.dataset.mode === mode)); placeModePill();
  const mb = $('modebody'); mb.style.setProperty('--dir', dir); mb.className = 'mode-out';
  setTimeout(() => { mb.innerHTML = modeHTML(); mb.className = 'mode-in'; icons(); afterModeRender(); $('cobody').scrollTop = 0; }, reduced() ? 0 : 150);
}
function rerenderMode() { const mb = $('modebody'); if (!mb) return; mb.className = ''; mb.innerHTML = modeHTML(); icons(); afterModeRender(); }
function afterModeRender() { document.querySelectorAll('#modebody .seg').forEach(placePill); if (S.mode === 'kalimat') { S.prevMarks = null; syncHL(); startType(); } }

/* ---------- Struk: photo → on-device OCR → editable expense ---------- */
const kwHit = (text) => { const t = ' ' + text.toLowerCase() + ' '; for (const w of t.match(/[a-z]+/g) || []) if (store.data.learned[w]) return store.data.learned[w]; const b = kwBest(t, KW); return b ? { cat: b.cat, sub: b.sub } : null; };
/** Known chain decides first (Indomaret → Belanja); then the shop name; a long item list is a shopping trip; then the item names. */
const receiptGuess = (res) => res.storeCat || kwHit(res.merchant) || (res.items.length >= 3 ? { cat: 'belanja', sub: 'Kebutuhan harian' } : kwHit(res.items.map((i) => i.name).join(' '))) || { cat: 'belanja', sub: 'Kebutuhan harian' };
/** Note from the products: "Aqua Btl 600ml", "Aqua Btl 600ml, Roti Tawar", "Aqua Btl 600ml, Roti Tawar +3". */
/** The automatic note (transaction title) of the receipt form, kept up to date until the user types their own. */
const receiptNote = (f) => receiptTitle(f.items.filter((x) => x.name.trim()), f.shop, f.cat);
function refreshNote(f) { if (f.noteEdited) return; f.note = receiptNote(f); const n = $('stNote'); if (n) n.value = f.note; }
const stSum = (f) => f.items.reduce((s, it) => s + (Number(it.amount) || 0), 0);
/** Wallet from how the receipt says it was paid (TUNAI → cash, GOPAY → GoPay, DEBIT → main bank). */
function receiptWallet(pay) {
  const d = defaults();
  if (!pay || pay === 'cash') return d.cash;
  if (pay === 'card') return d.bank;
  const w = WL().find((x) => (x.aliases || [x.name.toLowerCase()]).some((a) => a.replace(/\s/g, '') === pay));
  return w ? w.id : d.cash;
}
const PAY_LABEL = { cash: 'tunai', card: 'kartu/debit', gopay: 'GoPay', ovo: 'OVO', dana: 'DANA', shopeepay: 'ShopeePay', linkaja: 'LinkAja' };
function mStruk() {
  const s = S.struk;
  if (s.phase === 'idle') return `<div class="drop"><span class="ic" style="--c:#E04BB5"><i data-lucide="receipt"></i></span><b>Foto struk belanja</b>
    <small>${aiReady() ? 'Produk, harga, dan total dibaca oleh AI (Gemini).' : 'Produk, harga, dan total dibaca langsung di HP ini (OCR).'} Foto dari atas, terang, seluruh struk masuk bingkai, dan jari tidak menutupi tulisan.</small>
    <div class="btn-row" style="width:100%"><label class="btn2 primaryish" for="strukCam"><i data-lucide="camera"></i>Foto struk</label><label class="btn2" for="strukPick"><i data-lucide="image-plus"></i>Dari galeri</label></div>
    <input type="file" id="strukCam" accept="image/*" capture="environment" hidden><input type="file" id="strukPick" accept="image/*" hidden>
    <small class="muted">Pemakaian pertama mengunduh pembaca teks ±5 MB (perlu internet). Setelah itu jauh lebih cepat.</small></div>`;
  if (s.phase === 'reading') return `<div class="st-img"><img src="${s.img}" alt="Foto struk"><div class="scan"></div></div>
    <div class="st-prog"><div class="bar"><i id="stProg" style="width:${Math.round((s.progress || 0) * 100)}%"></i></div><span id="stLbl">${esc(s.label || 'Menyiapkan…')}</span></div>`;
  if (s.phase === 'error') return `<div class="st-img small"><img src="${s.img}" alt="Foto struk"></div><div class="err-card"><i data-lucide="triangle-alert"></i><div><b>Struk belum terbaca</b><p>${esc(s.err)}</p></div></div>
    <div class="btn-row"><button class="btn2" data-a="stRetry"><i data-lucide="rotate-ccw"></i>Foto ulang</button><button class="btn2" data-a="mode" data-mode="manual"><i data-lucide="keyboard"></i>Isi manual</button></div>`;
  const f = s.form, r = s.res, c = CATS[f.cat];
  const wchips = WL().map((w) => `<button class="chip ${f.wallet === w.id ? 'on' : ''}" data-a="stset" data-k="wallet" data-v="${w.id}"><i data-lucide="${WALLET_ICON[w.group]}"></i>${esc(w.name)}</button>`).join('');
  const banner = r.confidence === 'high'
    ? `<div class="st-check good"><i data-lucide="check"></i><span><b>Hitungannya cocok.</b> Jumlah harga produk sama dengan total struk.</span></div>`
    : r.confidence === 'medium'
      ? `<div class="st-check warn"><i data-lucide="info"></i><span><b>Total terbaca, tapi ada produk yang kurang jelas.</b> Periksa daftar di bawah, ubah atau tambahkan yang terlewat.</span></div>`
      : `<div class="st-check bad"><i data-lucide="triangle-alert"></i><span><b>Struk kurang jelas terbaca.</b> Periksa angkanya, atau foto ulang lebih dekat, dari atas, di tempat terang, tanpa jari menutupi tulisan.</span></div>`;
  return `<div class="st-done"><div class="st-img small"><img src="${s.img}" alt="Foto struk"></div><div><span class="type out">Pengeluaran</span><p class="muted" style="margin:6px 0 0">${f.items.length} produk terbaca</p><small class="st-via">${s.via === 'ai' ? `<i data-lucide="sparkles"></i>Dibaca AI · ${esc((r.model || 'Gemini').replace('gemini-', 'Gemini ').replace(/-/g, ' '))}` : `<i data-lucide="scan-line"></i>Dibaca OCR di HP${s.why ? ` · ${esc(s.why)}` : ''}`}</small></div></div>
  ${banner}
  <button class="sp-toggle ic-toggle ${f.perItem ? 'on' : ''}" data-a="icToggle"><span class="ic"><i data-lucide="tags"></i></span><span><b>Kategori per item</b><small>${f.perItem ? `${new Set(f.items.filter(icValid).map((it) => it.cat + '|' + it.sub)).size} kategori · ketuk chip untuk mengganti` : 'Barangnya beda-beda kategori? Kategorikan tiap item'}</small></span><span class="sw ${f.perItem ? 'on' : ''}"><i></i></span></button>
  <button class="sp-toggle ${f.split ? 'on' : ''}" data-a="spToggle"><span class="ic"><i data-lucide="users"></i></span><span><b>Bayar bersama</b><small>${f.split ? 'Ketuk lagi untuk kembali mengubah produk' : 'Struk ini juga berisi pesanan orang lain? Tandai item milik Anda'}</small></span><span class="sw ${f.split ? 'on' : ''}"><i></i></span></button>
  ${f.split ? spHTML(spSync(f), 'st') : f.perItem ? icHTML('st') : `<span class="lab">Produk</span>
  <div class="st-items">${f.items.map((it, i) => `<div class="st-item"><input class="field" id="sti-n-${i}" value="${esc(it.name)}" placeholder="Nama produk" autocomplete="off" aria-label="Nama produk ${i + 1}"><input class="field st-q" id="sti-q-${i}" inputmode="decimal" value="${qtyStr(it.qty || 1)}" autocomplete="off" aria-label="Jumlah produk ${i + 1}" title="Jumlah"><input class="field" id="sti-a-${i}" inputmode="numeric" value="${it.amount ? fmtN(it.amount) : ''}" placeholder="Rp0" autocomplete="off" aria-label="Harga produk ${i + 1}"><button class="icon-btn" data-a="stiDel" data-i="${i}" aria-label="Hapus produk ${i + 1}"><i data-lucide="x"></i></button></div>`).join('')}
    <button class="btn2" style="width:100%" data-a="stiAdd"><i data-lucide="plus"></i>Tambah produk yang terlewat</button></div>
  <div class="st-sum" id="stSum">${stSumHTML(f)}</div>`}
  <span class="lab">${f.split ? 'Total struk (semua orang)' : 'Total dibayar'}</span><input class="field amt-field" id="stAmt" inputmode="numeric" value="${f.amount ? fmtN(f.amount) : ''}" placeholder="Rp0" autocomplete="off">
  <span class="lab">Catatan</span><input class="field" id="stNote" maxlength="60" value="${esc(f.note)}" autocomplete="off">
  <span class="lab">Tanggal${r.date ? '' : ' <em class="from-receipt warn">· tidak terbaca, diisi hari ini</em>'}</span><input class="field" type="date" id="stDate" value="${f.date}" max="${T()}">
  ${f.perItem ? '' : `<span class="lab">Kategori</span>`}<div class="hscroll" ${f.perItem ? 'hidden' : ''}>${OUTC().map((k) => `<button class="chip cat ${f.cat === k ? 'on' : ''}" style="--c:${CATS[k].c}" data-a="stset" data-k="cat" data-v="${k}" data-lp="cat" data-cat="${k}"><i data-lucide="${CATS[k].i}"></i>${CATS[k].n}</button>`).join('')}<button class="chip add" data-a="catNewCo" data-inc="0"><i data-lucide="plus"></i>Kategori baru</button></div>
  <div class="hscroll" ${f.perItem ? 'hidden' : ''}>${subsOrd(f.cat).map((x) => subChip(f.cat, x, f.sub === x, `data-a="stset" data-k="sub" data-v="${esc(x)}"`)).join('')}${subTools(f.cat, 'st')}</div>
  <span class="lab">Dibayar pakai${r.pay ? ` <em class="from-receipt">· struk: ${PAY_LABEL[r.pay] || r.pay}</em>` : ''}</span><div class="hscroll">${wchips}</div>
  <details class="st-more"><summary>Teks mentah dari foto</summary><pre>${esc(r.lines.join('\n') || '(kosong)')}</pre></details>
  ${f.split ? spSaveBtn(f.split, f.amount, 'saveStruk') : `<button class="primary" data-a="saveStruk" ${f.amount ? '' : 'disabled'}><i data-lucide="check"></i>Simpan dari struk</button>`}
  <button class="btn2" style="width:100%;margin-top:8px;background:none" data-a="stRetry"><i data-lucide="rotate-ccw"></i>Foto struk lain</button>`;
}
/** Products vs total: the difference is usually tax, service or a discount, or a product that was missed. */
function stSumHTML(f) {
  const sum = stSum(f), diff = f.amount - sum;
  if (!f.items.length) return '';
  return `<span>Jumlah harga produk</span><b>${rp(sum)}</b>${f.amount && diff ? `<em class="${Math.abs(diff) > f.amount * 0.15 ? 'warn' : ''}">${diff > 0 ? `kurang ${rp(diff)} dari total: pajak/servis, atau produk yang belum tercatat` : `lebih ${rp(-diff)} dari total: ada diskon, atau harga yang salah baca`}</em>` : f.amount ? '<em class="ok">sama dengan total</em>' : ''}`;
}
async function startStruk(file) {
  S.struk = { phase: 'reading', img: URL.createObjectURL(file), progress: 0, label: 'Menyiapkan foto…' }; rerenderMode();
  const mine = S.struk;
  try {
    const prog = (p, l) => { mine.progress = p; mine.label = l; const b = $('stProg'), lb = $('stLbl'); if (b) b.style.width = Math.round(p * 100) + '%'; if (lb) lb.textContent = l; };
    let res = null, via = 'ocr', why = '';
    if (aiReady()) {
      const info = aiCatInfo();
      try { res = await readWithAI(file, T(), prog, (img, mime, model) => cloud.readReceipt(img, mime, model, info)); via = 'ai'; }
      catch (e) { why = cloud.cloudError(e); console.error(e); }
    } else if (store.data.settings.receiptMode !== 'ocr') why = !navigator.onLine ? 'Sedang offline' : 'Cadangan online belum tersambung';
    if (!res) { if (why) prog(0.05, why + ' — memakai OCR di HP…'); res = (await scanWithTesseract(file, T(), prog)).result; }
    if (S.struk !== mine) return;
    mine.via = via; mine.why = why;
    const g = receiptGuess(res);
    if (!res.lines.length) throw new Error('empty');
    const items = res.items.map((it) => ({ name: productLabel(it.name, it.qty), amount: it.amount, qty: it.qty, ...(it.unit ? { unit: it.unit } : {}) }));
    const shop = via === 'ai' || res.storeCat ? res.merchant || '' : '';
    items.forEach((it, i) => Object.assign(it, guessItem({ name: it.name, cat: res.items[i]?.cat, sub: res.items[i]?.sub }, g)));
    IC.pick = null; IC.cat = null; IC.sel.clear();
    const kinds = new Set(items.map((it) => it.cat + '|' + it.sub));
    const form = { amount: res.total || stSum({ items }) || 0, items, shop, cat: g.cat, perItem: kinds.size > 1 };
    S.struk = { ...mine, phase: 'done', via, why, res, form: { ...form, note: receiptNote(form), noteEdited: false, date: res.date || T(), cat: g.cat, sub: g.sub, wallet: receiptWallet(res.pay) } };
  } catch (e) {
    if (S.struk !== mine) return;
    S.struk = { ...mine, phase: 'error', err: !navigator.onLine ? 'Pemakaian pertama butuh internet untuk mengunduh pembaca teks. Sambungkan internet lalu coba lagi.' : 'Teksnya tidak terbaca. Coba foto lebih dekat, lurus, dan di tempat terang.' };
    console.error(e);
  }
  if (S.mode === 'struk' && !$('composer').hidden) rerenderMode();
}

/* ---------- Impor: bank statement file → reviewed transactions ---------- */
function impCtx() { return { source: S.imp.wallet, learned: store.data.learned, wallets: WL().map((w) => ({ id: w.id, aliases: w.aliases?.length ? w.aliases : [w.name.toLowerCase()], group: w.group })) }; }
function regroupImport() { const g = impCtx(); S.imp.rows.forEach((r) => { if (!r.manual) r.g = guessRow(r, g); r.dup = TX().some((t) => t.date === r.date && t.amount === r.amount && (t.wallet === S.imp.wallet || t.to === S.imp.wallet)); }); joinImportFees(); }
/** A "BIAYA TRANSFER" line right next to a transfer on the same day becomes that transfer's admin fee. */
function joinImportFees() {
  const rows = S.imp.rows; rows.forEach((r) => { r.feeTo = null; r.fee = 0; });
  rows.forEach((r, i) => {
    if (r.g.type !== 'out' || r.g.cat !== 'biaya' || !['Biaya transfer', 'Biaya top up', 'Tarik tunai'].includes(r.g.sub) || r.amount > 25000) return;
    for (const j of [i - 1, i + 1, i - 2, i + 2]) { const x = rows[j]; if (x && x.g.type === 'tf' && x.date === r.date && !x.fee) { x.fee = r.amount; r.feeTo = j; return; } }
  });
}
function mImpor() {
  const s = S.imp; if (!s.wallet || !WL().some((w) => w.id === s.wallet)) s.wallet = (WL().find((w) => w.group === 'Bank') || WL()[0])?.id;
  const head = `<span class="lab">Mutasi dari rekening</span><div class="hscroll">${WL().map((w) => `<button class="chip ${s.wallet === w.id ? 'on' : ''}" data-a="impWallet" data-v="${w.id}"><i data-lucide="${WALLET_ICON[w.group]}"></i>${esc(w.name)}</button>`).join('')}</div>`;
  const pickBtn = `<div class="btn-row" style="width:100%"><label class="btn2 primaryish" for="impFile"><i data-lucide="file-spreadsheet"></i>File mutasi</label><label class="btn2" for="impShot"><i data-lucide="image-plus"></i>Screenshot</label></div>
    <input type="file" id="impFile" accept=".csv,.txt,.xlsx,.pdf,text/csv,application/pdf,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" hidden><input type="file" id="impShot" accept="image/*" hidden>`;
  if (s.phase === 'idle') return head + `<div class="drop"><span class="ic" style="--c:#10B981"><i data-lucide="file-spreadsheet"></i></span><b>Impor mutasi rekening</b>
    <small><b>File mutasi:</b> CSV, Excel .xlsx, atau PDF dari aplikasi bank (biasanya menu Mutasi atau Riwayat transaksi → unduh/ekspor).<br><b>Screenshot:</b> untuk bank tanpa fitur unduh mutasi, tangkap layar riwayat transaksi di aplikasi bank.<br>Transaksi dikelompokkan otomatis dan bisa diperiksa sebelum disimpan. File hanya dibaca di HP ini.</small>${pickBtn}</div>`;
  if (s.phase === 'reading') return head + `<div class="drop"><span class="ic spin-ic" style="--c:#10B981"><i data-lucide="scan-line"></i></span><b>Membaca ${esc(s.fileName)}…</b><small id="impLbl"></small></div>`;
  if (s.phase === 'pw') return head + `<div class="drop"><span class="ic" style="--c:#F0A010"><i data-lucide="key-round"></i></span><b>File dikunci kata sandi</b>
    <small>${s.pwWrong ? '<b style="color:var(--out)">Kata sandi salah.</b> ' : ''}E-statement bank biasanya dikunci dengan tanggal lahir atau kata sandi dari email bank. Kata sandi hanya dipakai untuk membuka file ini dan tidak disimpan.</small>
    <input class="field" type="password" id="impPw" autocomplete="off" placeholder="Kata sandi file"><button class="btn2 primaryish" data-a="impPw">Buka file</button></div>`;
  if (s.phase === 'error') return head + `<div class="err-card"><i data-lucide="triangle-alert"></i><div><b>Mutasi belum terbaca</b><p>${esc(s.err)}</p></div></div>
    ${s.sample?.length ? `<details class="st-more" open><summary>Isi awal file (kirim ini ke pengembang agar formatnya didukung)</summary><pre>${esc(s.sample.join('\n'))}</pre></details>` : ''}<div style="height:10px"></div>${pickBtn}`;
  const on = s.rows.filter((r) => r.on), inn = on.filter((r) => r.g.type === 'in').reduce((a, r) => a + r.amount, 0), out = on.filter((r) => r.g.type === 'out').reduce((a, r) => a + r.amount, 0), dups = s.rows.filter((r) => r.dup).length;
  return head + `<div class="imp-sum"><div><b>${s.rows.length} transaksi terbaca</b><small>${esc(s.fileName)}${dups ? ` · ${dups} kemungkinan sudah tercatat (tidak dicentang)` : ''}</small></div>
    <div class="imp-tot"><span class="in">+${rp(inn)}</span><span class="out">−${rp(out)}</span></div></div>
    <div class="btn-row" style="margin:0 0 10px"><button class="btn2" data-a="impAll">Pilih semua</button><button class="btn2" data-a="impNone">Kosongkan</button></div>
    <div class="list imp-list">${s.rows.map((r, i) => {
      const g = r.g, lbl = g.type === 'tf' ? `Transfer → ${esc(W(g.to).name)}${r.fee ? ` · admin ${rp(r.fee)}` : ''}` : `${CATS[g.cat].n} · ${esc(g.sub)}`, col = g.type === 'tf' ? '#3D7BFF' : CATS[g.cat].c;
      return `<div class="imp-row ${r.on ? '' : 'off'}"><button class="cb ${r.on ? 'on' : ''}" data-a="impTog" data-i="${i}" aria-label="Pilih transaksi">${r.on ? '<i data-lucide="check"></i>' : ''}</button>
      <div class="mm"><small class="d">${dayLabel(r.date, T())}${r.dup ? ' · <b>sudah ada?</b>' : ''}${r.feeTo != null ? ' · <b class="fee-join">jadi biaya admin transfer di sebelahnya</b>' : ''}</small><code>${esc(r.desc)}</code>
      <button class="chip cat sm ${s.pick === i ? 'on' : ''}" style="--c:${col}" data-a="impPick" data-i="${i}">${lbl}<i data-lucide="chevron-down"></i></button></div>
      <span class="amt ${g.type}">${g.type === 'in' ? '+' : g.type === 'out' ? '−' : ''}${rp(r.amount)}</span></div>
      ${s.pick === i ? `<div class="picker">${(r.type === 'in' ? INC() : OUTC()).map((k) => `<button class="chip cat" style="--c:${CATS[k].c}" data-a="impSet" data-i="${i}" data-cat="${k}"><i data-lucide="${CATS[k].i}"></i>${CATS[k].n}</button>`).join('')}${r.type === 'out' ? WL().filter((w) => w.id !== s.wallet).map((w) => `<button class="chip" data-a="impSet" data-i="${i}" data-to="${w.id}"><i data-lucide="arrow-left-right"></i>Ke ${esc(w.name)}</button>`).join('') : ''}</div>` : ''}`;
    }).join('')}</div>
    <div style="height:12px"></div><button class="primary" data-a="impSave" ${on.length ? '' : 'disabled'}><i data-lucide="download"></i>Impor ${on.length} transaksi</button>
    <button class="btn2" style="width:100%;margin-top:8px;background:none" data-a="impReset"><i data-lucide="rotate-ccw"></i>Pilih file lain</button>`;
}
async function startImport(file, password) {
  S.imp = { ...S.imp, phase: 'reading', fileName: file.name, file, rows: [], pick: null }; rerenderMode();
  try {
    const ex = await extract(file, password, (p, l) => { const lb = $('impLbl'); if (lb) lb.textContent = `${l} ${Math.round(p * 100)}%`; }), year = Number(T().slice(0, 4));
    const rows = ex.kind === 'rows' ? rowsToStatement(ex.rows, year) : linesToStatement(ex.lines, year);
    if (!rows.length) { S.imp.phase = 'error'; S.imp.err = 'Belum ada transaksi yang bisa dibaca dari file ini. Formatnya mungkin berbeda dari yang dikenali.'; S.imp.sample = (ex.kind === 'rows' ? ex.rows.slice(0, 10).map((r) => r.join(' | ')) : ex.lines.slice(0, 14)); }
    else { S.imp.rows = rows.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0)).map((r) => ({ ...r, g: null, on: true, dup: false })); regroupImport(); S.imp.rows.forEach((r) => (r.on = !r.dup)); S.imp.phase = 'review'; }
  } catch (e) {
    if (e instanceof NeedPassword) { S.imp.phase = 'pw'; S.imp.pwWrong = e.wrong; }
    else { S.imp.phase = 'error'; S.imp.err = e?.message || 'File gagal dibaca.'; S.imp.sample = null; console.error(e); }
  }
  if (S.mode === 'impor' && !$('composer').hidden) { rerenderMode(); if (S.imp.phase === 'pw') later(100, () => $('impPw')?.focus()); }
}

/** Example sentences using the person's own wallets (shortest alias), so nobody sees someone else's bank. */
function examples() {
  const nick = (g) => { const w = WL().find((x) => x.group === g); return w ? (w.aliases || []).concat(w.name.toLowerCase()).sort((a, b) => a.length - b.length)[0] : ''; };
  const bank = nick('Bank'), ew = nick('E-wallet');
  return [`kopi susu 18rb ${ew || 'tunai'}`, 'makan siang 25rb', 'bensin 40rb tunai kemarin', bank ? `gaji 5,2jt masuk ${bank}` : 'gaji 5,2jt', ew && bank ? `topup ${ew} 100rb dari ${bank}` : '', 'token listrik 200rb', 'tarik tunai 300rb'].filter(Boolean);
}
function mKalimat() {
  return `<label class="lab" for="nl">Tulis seperti chat. Satu baris untuk satu transaksi.</label>
  <div class="nlbox"><div class="hl nlf" id="hl" aria-hidden="true"></div><textarea id="nl" class="nlf" rows="3" autocomplete="off" autocapitalize="off" spellcheck="false">${esc(S.nl)}</textarea></div>
  <div class="hl-legend"><span class="h-amt">nominal</span><span class="h-cat">kategori</span><span class="h-wal">dompet</span><span class="h-date">tanggal</span></div>
  <div class="ex hscroll">${examples().map((e) => `<button data-a="ex" data-v="${esc(e)}">+ ${esc(e)}</button>`).join('')}</div>
  <div id="preview">${pvHTML()}</div>`;
}
function syncHL() { const hl = $('hl'), nl = $('nl'); if (!hl || !nl) return; nl.style.height = 'auto'; nl.style.height = Math.max(112, nl.scrollHeight + 3) + 'px'; const r = highlightHTML(nl.value, ctx(), S.prevMarks); S.prevMarks = r.seen; hl.innerHTML = r.html; hl.scrollTop = nl.scrollTop; }
let typeT = null;
function startType() {
  stopType(); if (!$('nl')) return; let ei = 0, ci = 0, del = false;
  const tick = () => { const nl = $('nl'); if (!nl) { stopType(); return; } const EX = examples(), ex = EX[ei % EX.length]; if (!del) { ci++; if (ci > ex.length + 14) del = true; } else { ci -= 2; if (ci <= 0) { ci = 0; del = false; ei = (ei + 1) % examples().length; } } nl.placeholder = 'mis. ' + ex.slice(0, Math.min(ci, ex.length)) + (ci <= ex.length && !del ? '▍' : ''); typeT = setTimeout(tick, del ? 28 : 70); };
  tick();
}
function stopType() { clearTimeout(typeT); typeT = null; }
function nlItems() {
  return parseText(S.nl, ctx()).map((p, i) => {
    const ov = S.nlOv[i];
    if (ov && ov.raw === p.raw) { if (ov.cat && p.type !== 'tf') { p.cat = ov.cat; p.sub = ov.sub; p.type = CATS[ov.cat].inc ? 'in' : 'out'; } if (ov.wallet) p.wallet = ov.wallet; }
    if (p.type === 'tf') {
      p.note = tfNote(p);
      p.feeMem = store.routeFee(p.wallet, p.to);
      if (ov && ov.raw === p.raw && ov.fee !== undefined) { p.fee = ov.fee; p.feeSrc = 'set'; }
      else if (p.fee > 0) p.feeSrc = 'typed';
      else if (p.feeMem) { p.fee = p.feeMem; p.feeSrc = 'mem'; }
      else { p.fee = 0; p.feeSrc = ''; }
    }
    return p;
  });
}
const sigOf = (p) => ({ amt: p.amount, cat: p.cat + p.sub, wal: p.wallet + (p.to || ''), date: p.date, fee: p.fee || 0, items: (p.items || []).length });
function pvHTML() {
  const items = nlItems();
  if (!items.length) { S.lastSig = []; return `<div class="empty">Pratinjau muncul di sini saat Anda mengetik.<br>Kata yang dikenali langsung diberi warna.</div>`; }
  const ok = items.filter((p) => p.amount > 0).length;
  const html = `<div class="pv-list">${items.map((p, i) => {
    const prev = S.lastSig[i], sg = sigOf(p), pop = (k) => (prev && prev[k] !== sg[k] ? ' pop' : '');
    const tl = p.type === 'in' ? 'Pemasukan' : p.type === 'tf' ? 'Transfer' : 'Pengeluaran';
    const wchip = (id, a) => `<${a ? 'button' : 'span'} class="chip${pop('wal')}" ${a ? `data-a="pvwal" data-i="${i}"` : ''}><i data-lucide="${WALLET_ICON[W(id).group]}"></i>${esc(W(id).name)}</${a ? 'button' : 'span'}>`;
    let chips = '';
    if (p.type === 'tf') chips = `${wchip(p.wallet)}<i data-lucide="arrow-right" style="align-self:center;color:var(--ink-3)"></i>${wchip(p.to)}<button class="chip fee${pop('fee')} ${p.fee ? 'has' : ''} ${S.nlFee === i ? 'on' : ''}" data-a="pvfee" data-i="${i}"><i data-lucide="receipt"></i>${p.fee ? `admin ${rp(p.fee)}` : '+ biaya admin'}<i data-lucide="chevron-down"></i></button>`;
    else { const c = CATS[p.cat]; chips = `<button class="chip cat${pop('cat')} ${S.nlPick === i ? 'on' : ''}" style="--c:${c.c}" data-a="pvcat" data-i="${i}"><i data-lucide="${c.i}"></i>${c.n} · ${esc(p.sub)}<i data-lucide="chevron-down"></i></button>${wchip(p.wallet, true)}`; }
    chips += `<span class="chip${pop('date')}"><i data-lucide="calendar"></i>${dayLabel(p.date, T())}</span>`;
    const pkCats = () => (p.type === 'in' ? INC().concat(OUTC()) : OUTC().concat(INC())).map((k, j) => `<button class="chip cat ${k === p.cat ? 'on' : ''}" style="--c:${CATS[k].c};--i:${j}" data-a="pvset" data-i="${i}" data-cat="${k}" data-lp="cat"><i data-lucide="${CATS[k].i}"></i>${esc(CATS[k].n)}</button>`).join('') + `<button class="chip add" data-a="catNewCo" data-inc="${p.type === 'in' ? 1 : 0}"><i data-lucide="plus"></i>Kategori baru</button>`;
    const pkSubs = (k) => `<button class="chip cat on" style="--c:${CATS[k].c};--i:0" data-a="pvback"><i data-lucide="chevron-left"></i>${esc(CATS[k].n)}</button>${subsOrd(k).map((sb, j) => subChip(k, sb, k === p.cat && sb === p.sub, `style="--i:${j + 1}" data-a="pvsub" data-i="${i}" data-v="${esc(sb)}"`)).join('')}${subTools(k, 'pv', i)}`;
    const fk = S.nlFee === i && p.type === 'tf' ? `<div class="picker fee-pick"><span class="pk-lab">Biaya admin ${esc(W(p.wallet).name)} → ${esc(W(p.to).name)}</span>${feePicks(p.fee, p.feeMem).map((v) => `<button class="chip ${p.fee === v ? 'on' : ''}" data-a="pvfeeSet" data-i="${i}" data-v="${v}">${v ? rp(v) : 'Gratis'}${v && v === p.feeMem ? ' · biasa' : ''}</button>`).join('')}
      <div class="fee-in"><input class="field" id="pvFeeIn" inputmode="numeric" placeholder="Jumlah lain, mis. 4.000" autocomplete="off"><button class="btn2" data-a="pvfeeIn" data-i="${i}">Pakai</button></div>
      ${(p.fee || 0) !== (p.feeMem || 0) ? `<button class="chip add" data-a="pvfeeKeep" data-i="${i}"><i data-lucide="pin"></i>${p.fee ? `Jadikan ${rp(p.fee)} biaya biasa rute ini` : 'Rute ini biasanya gratis'}</button>` : ''}</div>` : '';
    const pk = S.nlPick === i && p.type !== 'tf' ? `<div class="picker"><span class="pk-lab">${S.nlCat && CATS[S.nlCat] ? 'Pilih subkategori' : 'Pilih kategori'}</span>${S.nlCat && CATS[S.nlCat] ? pkSubs(S.nlCat) : pkCats()}</div>` : '';
    const icOn = p.type === 'out' && (p.items || []).length > 1 && !p.split && S.nlOv[i]?.raw === p.raw && S.nlOv[i]?.per, icIts = p.type === 'out' && (p.items || []).length > 1 && !p.split ? nlIcItems(i, p) : null;
    const icBlock = icIts ? icToggleHTML(icOn, 'nlIc', i, icIts) + (icOn ? icHTML('nl' + i) : '') : '';
    return `<div class="pv${prev ? '' : ' new'}"><div class="pv-top"><span class="type ${p.type}">${tl}</span><span class="pv-amt${p.amount ? '' : ' none'}${pop('amt')}">${p.amount ? (p.type === 'in' ? '+' : '') + rp(p.amount) : 'Nominal belum terbaca'}</span></div><div class="pv-note">${esc(p.note)}</div>${p.items ? `<div class="pv-items">${p.items.map((it) => `<div><span>${p.items.length > 1 ? esc(it.name) : ''}${(it.qty || 1) !== 1 ? `<em>${qtyText(it, rp)}</em>` : ''}</span><b>${rp(it.amount)}</b></div>`).join('')}</div>` : ''}<div class="chips">${chips}</div>${pk}${fk}${icBlock}
      ${p.assumed ? `<div class="hint"><i data-lucide="info"></i>Angka tanpa satuan dibaca ribuan: ${rp(p.amount)}</div>` : ''}
      ${p.split ? `<div class="hint learned"><i data-lucide="users"></i>Bagian Anda ${rp(p.amount)} dari ${rp(p.split.total)} · bagi ${p.split.n} orang</div>` : ''}
      ${p.type === 'tf' && p.fee ? `<div class="hint learned"><i data-lucide="receipt"></i>${p.feeSrc === 'mem' ? `Biaya admin ${rp(p.fee)} diingat untuk rute ini. ` : ''}Keluar dari ${esc(W(p.wallet).name)} ${rp(p.amount + p.fee)}, masuk ${esc(W(p.to).name)} ${rp(p.amount)}</div>` : ''}
      ${p.learned ? `<div class="hint learned"><i data-lucide="brain"></i>Kategori diingat dari koreksi Anda</div>` : p.hist ? `<div class="hint learned"><i data-lucide="history"></i>Dari kebiasaan Anda: “${esc(p.hist.word)}” ${p.hist.n}× di ${esc(p.sub)}</div>` : ''}</div>`;
  }).join('')}</div>
  <button class="primary" data-a="saveNL" ${ok ? '' : 'disabled'}><i data-lucide="check"></i>Simpan ${ok > 1 ? ok + ' transaksi' : 'transaksi'}</button>`;
  S.lastSig = items.map(sigOf); return html;
}
function refreshPreview() { const pv = $('preview'); if (pv) { pv.innerHTML = pvHTML(); icons(); } }

function amtHTML() { const v = mDigits(S.m), s = fmtN(Number(v) || 0); return 'Rp' + [...s].map((ch, i) => `<span class="${i === s.length - 1 && v && S.m.justTyped ? 'dig-in' : ''}">${ch}</span>`).join(''); }
/** The quantity row (− 3 + and the unit), the two boxes price per piece / total, or the rows of several items. */
function mQtyHTML(m) {
  if (m.type === 'tf') return '';
  if (m.rows) return `<span class="lab">Barang</span><div class="mrows">${m.rows.map((r, i) => `<div class="mrow"><input class="field" id="mr-n-${i}" value="${esc(r.name)}" placeholder="Nama barang ${i + 1}" autocomplete="off" aria-label="Nama barang ${i + 1}"><div class="sp-step mq-step"><button data-a="mrq" data-i="${i}" data-d="-1" aria-label="Kurangi jumlah barang ${i + 1}"><i data-lucide="minus"></i></button><b>${qtyStr(r.qty)}</b><button data-a="mrq" data-i="${i}" data-d="1" aria-label="Tambah jumlah barang ${i + 1}"><i data-lucide="plus"></i></button></div><input class="field" id="mr-e-${i}" inputmode="numeric" value="${r.each ? fmtN(r.each) : ''}" placeholder="Harga satuan" autocomplete="off" aria-label="Harga satuan barang ${i + 1}"><button class="icon-btn" data-a="mrDel" data-i="${i}" aria-label="Hapus barang ${i + 1}"><i data-lucide="x"></i></button></div>`).join('')}
    <button class="chip add" data-a="mrAdd"><i data-lucide="plus"></i>Tambah barang</button></div>${m.type === 'out' && !m.sp?.on && m.rows.length > 1 ? icToggleHTML(!!m.perItem, 'mIc', 0, mIcItems().map((it, k) => ({ ...it, ...(m.rows[k].cat ? {} : guessItem({ name: it.name }, { cat: m.cat, sub: m.sub })) }))) + (m.perItem ? icHTML('m') : '') : ''}`;
  const q = m.qty || 1;
  return `<div class="mq"><div class="mq-top"><span class="lab">Jumlah</span><div class="sp-step mq-step"><button data-a="mq" data-d="-1" aria-label="Kurangi jumlah"><i data-lucide="minus"></i></button><input id="mqIn" inputmode="decimal" value="${qtyStr(q)}" aria-label="Jumlah barang"><button data-a="mq" data-d="1" aria-label="Tambah jumlah"><i data-lucide="plus"></i></button></div><button class="chip add" data-a="mrAdd"><i data-lucide="plus"></i>Tambah barang</button></div>
    <div class="hscroll">${Q_UNITS.map((u) => `<button class="chip ${(m.unit || 'buah') === u ? 'on' : ''}" data-a="mqUnit" data-v="${u}">${u}</button>`).join('')}</div>
    ${q !== 1 ? `<div class="mq-box" id="mqBox">${mqBoxHTML(m)}</div>` : ''}</div>`;
}
const mqBoxHTML = (m) => { const t = m.target || 'each'; return `<button class="mq-b ${t === 'each' ? 'on' : ''}" data-a="mqTarget" data-v="each"><small>Harga satuan</small><b class="m">${rp(mEach(m))}</b></button><button class="mq-b ${t === 'total' ? 'on' : ''}" data-a="mqTarget" data-v="total"><small>Total</small><b class="m">${rp(mTotal(m))}</b></button>`; };
/** After typing: the amount shown, the two boxes, and whether it can be saved (no redraw: the keyboard stays). */
function mqRefresh() {
  const m = S.m, ad = $('mamt'); if (ad) { ad.innerHTML = amtHTML(); ad.classList.toggle('zero', !Number(mDigits(m))); }
  const b = $('mqBox'); if (b) b.innerHTML = mqBoxHTML(m);
  const sv = $('saveM'); if (sv) sv.disabled = !mAmt(m);
}
/** A new quantity: the price per piece or the total stays (whichever is being filled), the other follows. */
function mSetQty(m, q) {
  const was = m.qty || 1, t = m.target || 'each';
  if (was === 1) m.each = m.amt; // (the amount typed for one piece is its price)
  m.qty = q;
  if (q === 1) m.amt = t === 'each' ? m.each || m.amt : m.amt;
  else if (t === 'each') m.amt = String(mTotal(m) || '');
  else m.each = String(mEach(m) || '');
}
/** Fee chips offered: the usual ones plus the remembered and current amounts. */
const feePicks = (cur, mem) => Array.from(new Set([...FEE_PICKS, mem || 0, cur || 0])).sort((a, b) => a - b);
const mFee = (m) => (m.fee ?? store.routeFee(m.wallet, m.to) ?? 0);
function mFeeHTML(m) {
  const mem = store.routeFee(m.wallet, m.to), fee = mFee(m);
  return `<span class="lab">Biaya admin${m.fee == null && mem ? ' <em class="lab-note">· diingat untuk rute ini</em>' : ''}</span>
  <div class="hscroll">${feePicks(fee, mem).map((v) => `<button class="chip ${fee === v && !m.feeOther ? 'on' : ''}" data-a="mfee" data-v="${v}">${v ? rp(v) : 'Gratis'}${v && v === mem ? ' · biasa' : ''}</button>`).join('')}<button class="chip ${m.feeOther ? 'on' : ''}" data-a="mfee" data-v="x"><i data-lucide="pencil"></i>Lain</button></div>
  ${m.feeOther ? `<div class="fee-in"><input class="field" id="mFeeIn" inputmode="numeric" placeholder="mis. 4.000" autocomplete="off"><button class="btn2" data-a="mfeeIn">Pakai</button></div>` : ''}
  ${fee !== (mem || 0) ? `<button class="chip add fee-keep" data-a="mfeeKeep"><i data-lucide="pin"></i>${fee ? `Jadikan ${rp(fee)} biaya biasa rute ini` : 'Rute ini biasanya gratis'}</button>` : ''}`;
}
function mManual() {
  const m = S.m, cats = m.type === 'in' ? INC() : OUTC(), amt = mAmt(m), today = T();
  const adLab = m.type === 'tf' ? 'Nominal' : m.rows ? 'Total' : (m.qty || 1) !== 1 ? (mEachMode(m) ? 'Harga satuan' : 'Total') : 'Nominal';
  const wchips = (key, sel) => WL().map((w) => `<button class="chip ${sel === w.id ? 'on' : ''}" data-a="mset" data-k="${key}" data-v="${w.id}"><i data-lucide="${WALLET_ICON[w.group]}"></i>${esc(w.name)}</button>`).join('');
  const quick = [[today, 'Hari ini'], [addDays(today, -1), 'Kemarin'], [addDays(today, -2), '2 hari lalu']];
  return `<div class="seg" id="typeSeg" style="margin-bottom:10px"><span class="pill"></span>${[['out', 'Pengeluaran'], ['in', 'Pemasukan'], ['tf', 'Transfer']].map(([k, l]) => `<button class="${m.type === k ? 'on' : ''}" data-a="mset" data-k="type" data-v="${k}">${l}</button>`).join('')}</div>
  <div class="amount-disp"><small>${adLab}</small><div class="ad ${Number(mDigits(m)) ? '' : 'zero'}" id="mamt">${amtHTML()}</div></div>
  ${mQtyHTML(m)}
  ${m.type === 'tf' ? `<span class="lab">Dari</span><div class="hscroll">${wchips('wallet', m.wallet)}</div><span class="lab">Ke</span><div class="hscroll">${wchips('to', m.to)}</div>${mFeeHTML(m)}` :
  `<span class="lab">Kategori</span><div class="hscroll">${cats.map((k) => `<button class="chip cat ${m.cat === k ? 'on' : ''}" style="--c:${CATS[k].c}" data-a="mset" data-k="cat" data-v="${k}" data-lp="cat" data-cat="${k}"><i data-lucide="${CATS[k].i}"></i>${CATS[k].n}</button>`).join('')}<button class="chip add" data-a="catNewCo" data-inc="${m.type === 'in' ? 1 : 0}"><i data-lucide="plus"></i>Kategori baru</button></div>
  <div class="hscroll">${subsOrd(m.cat).map((s) => subChip(m.cat, s, m.sub === s, `data-a="mset" data-k="sub" data-v="${esc(s)}"`)).join('')}${subTools(m.cat, 'm')}</div>
  <span class="lab">Dompet</span><div class="hscroll">${wchips('wallet', m.wallet)}</div>${m.type === 'out' && !S.editId ? mSplitHTML(m) : ''}`}
  <span class="lab">Tanggal</span><div class="hscroll">${quick.map(([d, l]) => `<button class="chip ${m.date === d ? 'on' : ''}" data-a="mset" data-k="date" data-v="${d}"><i data-lucide="calendar"></i>${l}</button>`).join('')}</div>
  <input class="field" type="date" id="mdate" value="${m.date}" max="${today}" aria-label="Tanggal transaksi">
  <input class="note-in" id="mnote" placeholder="${m.rows && m.type !== 'tf' ? 'Nama tempat (opsional), misal: warteg' : 'Catatan (opsional), misal: makan dengan tim'}" value="${esc(m.note)}" autocomplete="off">
  ${m.rows && m.type !== 'tf' ? '' : `<div class="keypad">${['1', '2', '3', '4', '5', '6', '7', '8', '9', '000', '0', 'del'].map((k) => `<button data-a="key" data-k="${k}" aria-label="${k === 'del' ? 'Hapus angka' : k}">${k === 'del' ? '<i data-lucide="delete"></i>' : k}</button>`).join('')}</div>`}
  <button class="primary" id="saveM" data-a="saveM" ${amt ? '' : 'disabled'}><i data-lucide="check"></i>${S.editId ? 'Simpan perubahan' : 'Simpan'}</button>`;
}

/* ================= saving: coin comet into the balance card ================= */
function markFresh(list) { list.forEach((t) => { t.fresh = true; setTimeout(() => { t.fresh = false; }, 2000); }); }
function celebrate(text, type, fromEl, msg) {
  const from = fromEl ? rel(fromEl) : { x: app().clientWidth / 2, y: app().clientHeight * 0.6 };
  cancelAnimationFrame(springRaf); if (S.idx !== 0) { PANELS[S.idx].classList.remove('play'); PANELS[S.idx].classList.add('pre'); S.idx = 0; }
  closeDrill(true); renderAll(); setPos(0); playPanel(0); PANELS[0].scrollTop = 0;
  const to = rel($('odo'));
  closeComposer({ x: to.x, y: to.y });
  const label = type === 'out' && /^Rp/.test(text) ? '−' + text : text;
  const land = () => { S.dispTotal = heroVal(); setOdo($('odo'), S.dispTotal); impact(to, label); toast(msg); };
  if (reduced()) { land(); return; }
  const ph = app(), f = document.createElement('div'); f.className = 'flyer ' + type; f.innerHTML = `<span class="ft">${esc(label)}</span><span class="fc">Rp</span>`; f.style.left = from.x + 'px'; f.style.top = from.y + 'px'; ph.appendChild(f);
  f.style.width = f.offsetWidth + 'px'; f.style.height = f.offsetHeight + 'px';
  f.animate([{ transform: 'translate(-50%,-50%) scale(.4)', opacity: 0 }, { transform: 'translate(-50%,-50%) scale(1.3)', opacity: 1, offset: 0.55 }, { transform: 'translate(-50%,-50%) scale(1) rotate(-4deg)', opacity: 1, offset: 0.8 }, { transform: 'translate(-50%,-50%) scale(1)', opacity: 1 }], { duration: 460, easing: 'ease-out', fill: 'forwards' });
  setTimeout(() => { f.classList.add('coin'); f.style.width = '54px'; f.style.height = '54px'; }, 430);
  setTimeout(() => { f.getAnimations().forEach((a) => a.cancel()); fly(f, from, to, land); }, 720);
}
function fly(f, from, to, done) {
  const dir = to.x >= from.x ? 1 : -1, p1 = { x: from.x - dir * 90, y: from.y - 170 }, p2 = { x: to.x + dir * 110, y: to.y - 230 };
  const B = (t, a, b, c, d) => { const u = 1 - t; return u * u * u * a + 3 * u * u * t * b + 3 * u * t * t * c + t * t * t * d; };
  const cols = ['#FFC93C', '#FFE08A', '#FFF3B0', '#7EE6D2'], t0 = performance.now(), dur = 900; let lt = 0;
  const step = (now) => {
    const k = Math.min(1, (now - t0) / dur), e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
    const x = B(e, from.x, p1.x, p2.x, to.x), y = B(e, from.y, p1.y, p2.y, to.y), sc = 1 - e * 0.5, spin = Math.cos(e * Math.PI * 5);
    // Move with transform only (no left/top → no layout per frame); sparse trail without glow shadows.
    f.style.transform = `translate(${(x - from.x).toFixed(1)}px,${(y - from.y).toFixed(1)}px) translate(-50%,-50%) scale(${(sc * Math.max(0.12, Math.abs(spin))).toFixed(3)},${sc.toFixed(3)})`;
    if (now - lt > 32) { lt = now; const s = document.createElement('span'); s.className = 'trail'; const sz = 5 + Math.random() * 7 * (1 - e * 0.4); s.style.cssText = `left:${x + (Math.random() - 0.5) * 12}px;top:${y + (Math.random() - 0.5) * 12}px;width:${sz}px;height:${sz}px;background:${cols[(Math.random() * cols.length) | 0]}`; f.parentNode.appendChild(s); setTimeout(() => s.remove(), 640); }
    if (k < 1) requestAnimationFrame(step); else { f.remove(); done(); }
  };
  requestAnimationFrame(step);
}
function impact(p, label) {
  const ph = app();
  ['', 's2'].forEach((c) => { const r = document.createElement('span'); r.className = 'shock ' + c; r.style.left = p.x + 'px'; r.style.top = p.y + 'px'; ph.appendChild(r); setTimeout(() => r.remove(), 1000); });
  const h = $('hero'); if (h && !reduced()) h.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.06,.9)', offset: 0.2 }, { transform: 'scale(.97,1.05)', offset: 0.5 }, { transform: 'scale(1.01,.99)', offset: 0.75 }, { transform: 'scale(1)' }], { duration: 700, easing: 'ease-out' });
  if (!reduced()) {
    const fl = document.createElement('div'); fl.className = 'float-lbl'; fl.textContent = label; fl.style.left = p.x + 'px'; fl.style.top = p.y - 30 + 'px'; ph.appendChild(fl);
    fl.animate([{ transform: 'translate(-50%,-20%) scale(.6)', opacity: 0 }, { transform: 'translate(-50%,-80%) scale(1.05)', opacity: 1, offset: 0.25 }, { transform: 'translate(-50%,-240%) scale(1)', opacity: 0 }], { duration: 1600, easing: 'cubic-bezier(.2,.8,.3,1)' }).onfinish = () => fl.remove();
  }
  burst(p.x, p.y);
}
function burst(x, y) {
  if (reduced()) return; const ph = app(), cols = ['#13A894', '#0B7C8A', '#FFC93C', '#7EE6D2', '#3D8BFF', '#8B5CF6'];
  for (let i = 0; i < 18; i++) { const b = document.createElement('span'); b.className = 'burst'; const a = Math.random() * Math.PI * 2, r = 60 + Math.random() * 110; b.style.cssText = `left:${x}px;top:${y}px;background:${cols[i % cols.length]};--x:${Math.cos(a) * r}px;--y:${Math.sin(a) * r - 30}px;border-radius:${i % 2 ? '50%' : '3px'};width:${6 + Math.random() * 6}px;height:${6 + Math.random() * 6}px`; ph.appendChild(b); setTimeout(() => b.remove(), 950); }
}
let toastT;
function toast(msg, undo, ms = undo ? 4500 : 2400) {
  const el = $('toast'); el.innerHTML = `<i data-lucide="sparkles"></i><span>${esc(msg)}</span>${undo ? '<button class="undo" id="undoBtn">Urungkan</button>' : ''}`; icons();
  el.classList.remove('show'); void el.offsetWidth; el.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('show'), ms);
  if (undo) $('undoBtn').onclick = () => { el.classList.remove('show'); undo(); };
  if (S.bNote) { clearTimeout(S.bNoteT); S.bNoteT = setTimeout(flushBudgetNote, ms + 200); }
}

/* ================= sheets ================= */
/** Set right before openSheet by sheets that redraw themselves (asset, goal, debt): the same sheet is then updated in
 *  place, without sliding up again and without losing the scroll position. */
let sheetKey = null;
function openSheet(title, body) {
  const L = $('layer'), key = sheetKey; sheetKey = null;
  const cur = key ? L.querySelector('.sheet') : null;
  if (cur && cur.dataset.key === key) {
    const sb = cur.querySelector('.sheet-body'), sc = sb.scrollTop;
    cur.querySelector('.sheet-h h3').textContent = title; cur.setAttribute('aria-label', title);
    sb.innerHTML = body; icons(); sb.scrollTop = sc;
    return;
  }
  L.innerHTML = `<div class="backdrop" data-a="close"></div><div class="sheet" data-key="${key || ''}" role="dialog" aria-label="${esc(title)}"><div class="grabzone"><div class="grab"></div><div class="sheet-h"><h3>${esc(title)}</h3><button class="icon-btn" data-a="close" aria-label="Tutup"><i data-lucide="x"></i></button></div></div><div class="sheet-body">${body}</div></div>`; icons();
  const sh = L.querySelector('.sheet'), bd = L.querySelector('.backdrop');
  drag(L.querySelector('.grabzone'), {
    move(st, e) { if (e.cancelable) e.preventDefault(); const y = st.dy > 0 ? st.dy : -rubber(-st.dy, 30); sh.style.animation = 'none'; sh.style.transition = 'none'; sh.style.transform = `translateY(${y}px)`; bd.style.opacity = String(1 - Math.max(0, y) / sh.offsetHeight); },
    end(st) { if (Math.abs(st.dy) > 4) markDragged(); if (st.dy > 110 || st.vy > 0.6) closeSheet(); else { sh.style.transition = 'transform .45s var(--spring)'; sh.style.transform = ''; bd.style.transition = 'opacity .3s'; bd.style.opacity = '1'; } },
  });
}
function closeSheet(instant) {
  const L = $('layer'), sh = L.querySelector('.sheet,.peek-menu'); if (!sh) { L.innerHTML = ''; return; }
  if (instant || reduced()) { L.innerHTML = ''; return; }
  if (sh.classList.contains('sheet')) { sh.style.transition = 'transform .3s cubic-bezier(.5,0,.75,0)'; sh.style.transform = 'translateY(110%)'; }
  else { sh.style.transition = 'all .2s'; sh.style.opacity = '0'; sh.style.transform = 'scale(.8)'; }
  const bd = L.querySelector('.backdrop,.peek-bg'); if (bd) { bd.style.transition = 'opacity .3s'; bd.style.opacity = '0'; }
  setTimeout(() => { if (L.contains(sh)) L.innerHTML = ''; }, 300);
}
function sTxInPlace(id) { sheetKey = 'tx:' + id; sTx(id); }
function sTx(id) {
  const t = TX().find((x) => x.id === id); if (!t) return; if (!sheetKey) sheetKey = 'tx:' + id; const c = catOf(t), w = W(t.wallet), rule = t.rec ? store.data.rules.find((r) => r.id === t.rec) : null;
  openSheet('Detail transaksi', `<div class="det-top"><span class="ic" style="--c:${c.c}"><i data-lucide="${c.i}"></i></span><div class="a" style="color:${t.type === 'in' ? 'var(--in)' : t.type === 'tf' ? 'var(--transfer)' : 'var(--ink)'}">${t.type === 'in' ? '+' : t.type === 'out' ? '−' : ''}${money(t.amount)}</div><p>${esc(t.note)}</p></div>
  <div class="card" style="padding:4px 14px">
    <div class="kv" style="border-top:0"><span>Kategori</span><b>${t.type === 'tf' ? (t.debt ? c.n : 'Transfer') : `${c.n} · ${esc(t.sub)}`}</b></div>
    <div class="kv"><span>${t.type === 'tf' ? 'Dari → Ke' : 'Dompet'}</span><b>${t.type === 'tf' ? `${esc(w.name)} → ${esc(W(t.to).name)}` : esc(w.name)}</b></div>${t.type === 'tf' && feeMap()[t.id] ? `<button class="kv kv-btn" data-a="tx" data-id="${feeMap()[t.id].id}"><span>Biaya admin</span><b>${rp(feeMap()[t.id].amount)} · ${esc(feeMap()[t.id].sub)}<i data-lucide="chevron-right"></i></b></button><div class="kv"><span>Keluar dari ${esc(w.name)}</span><b>${rp(t.amount + feeMap()[t.id].amount)}</b></div>` : ''}${t.feeOf && TX().some((x) => x.id === t.feeOf) ? `<button class="kv kv-btn" data-a="tx" data-id="${t.feeOf}"><span>Biaya untuk</span><b>${esc(TX().find((x) => x.id === t.feeOf).note)}<i data-lucide="chevron-right"></i></b></button>` : ''}
    ${t.rcpt && TX().filter((x) => x.rcpt === t.rcpt).length > 1 ? `<button class="kv kv-btn" data-a="rcptOpen" data-id="${t.rcpt}"><span>Bagian dari struk</span><b>${esc(t.rcptName || 'Struk')}<i data-lucide="chevron-right"></i></b></button>` : ''}${t.split ? `<div class="kv"><span>Bayar bersama</span><b>Bagian Anda dari ${rp(t.split.total)} · ${t.split.n} orang</b></div>` : ''}${t.from ? `<div class="kv"><span>Dikirim oleh</span><b><i data-lucide="send"></i>${esc(t.from)}</b></div>` : ''}
    <div class="kv"><span>Tanggal</span><b>${longDate(t.date)}</b></div>${t.est ? '<div class="kv"><span>Dicatat</span><b>Otomatis · perkiraan bersih</b></div>' : ''}
    <div class="kv"><span>Buku</span><b>${(BOOKS[t.book] || BOOKS.pribadi).n}</b></div>${t.type === 'out' && !t.debt && !t.inv ? `<button class="kv kv-btn" data-a="txFixed" data-id="${t.id}"><span><i data-lucide="lock"></i>Pengeluaran tetap</span><span class="sw ${t.fixed ? 'on' : ''}" role="switch" aria-checked="${!!t.fixed}"><i></i></span></button>` : ''}${t.items?.length ? `<div class="kv tx-items"><span>Produk</span><div>${t.items.map((it) => `<div><span>${esc(it.name)}${(it.qty || 1) !== 1 && !/\(\d/.test(it.name) ? `<small class="tx-q">${qtyText(it, money)}</small>` : ''}</span><b>${rp(it.amount)}</b></div>`).join('')}</div></div>` : ''}${rule ? `<div class="kv"><span>Berulang</span><b>${scheduleLabel(rule)} · ${rule.auto ? 'otomatis' : 'tanya dulu'}</b></div>` : ''}</div>
  ${t.type === 'out' && !t.split && !t.adj && !t.feeOf && !t.debt && !t.inv && !t.from ? `<button class="btn2 wide sp-open" data-a="spTx" data-id="${t.id}"><i data-lucide="users"></i>Bagi tagihan (bayar bersama)</button>` : ''}
  ${t.debt ? `<button class="btn2 wide" data-a="debt" data-id="${t.debt}"><i data-lucide="hand-coins"></i>Buka catatan utang & piutang</button>` : t.inv ? (ASSETS().some((x) => x.id === t.inv) ? `<div class="btn-row"><button class="btn2" data-a="ixEdit" data-id="${t.id}"><i data-lucide="pencil"></i>Ubah</button><button class="btn2" data-a="asset" data-id="${t.inv}"><i data-lucide="chart-candlestick"></i>Buka aset</button></div>` : '') : txButtons(t, rule)}
  ${t.debtInit ? '' : `<button class="danger" data-a="del" data-id="${t.id}">Hapus transaksi</button>`}`);
}
function txButtons(t, rule) {
  return `  <div class="btn-row"><button class="btn2" data-a="edit" data-id="${t.id}"><i data-lucide="pencil"></i>Ubah</button><button class="btn2" data-a="dup" data-id="${t.id}"><i data-lucide="copy"></i>Duplikat hari ini</button></div>
  ${rule ? `<button class="btn2 wide" data-a="ruleEdit" data-id="${rule.id}"><i data-lucide="repeat"></i>Atur jadwal berulang</button>` : `<button class="btn2 wide" data-a="ruleNew" data-id="${t.id}"><i data-lucide="repeat"></i>Jadikan berulang (gaji, cicilan, langganan)</button>`}`;
}
function bookRows(asCards) {
  const on = store.data.settings.books || ['pribadi'], cur = BK();
  const row = (k) => { const b = BOOKS[k], active = on.includes(k), here = k === cur;
    if (asCards) return `<button class="book ${here ? 'on' : active ? '' : 'off'}" data-a="${active ? 'bookGo' : 'bookOn'}" data-b="${k}"><span class="ic" style="--c:${b.c}"><i data-lucide="${b.i}"></i></span><b>${b.n}</b><small>${here ? 'Sedang dibuka' : active ? 'Ketuk untuk membuka' : 'Aktifkan'}</small></button>`;
    return `<button class="tx" data-a="${active ? 'bookGo' : 'bookOn'}" data-b="${k}"><span class="ic" style="--c:${b.c}"><i data-lucide="${b.i}"></i></span><span class="tx-main"><b>${b.n}</b><small>${active ? b.d : 'Belum aktif · ketuk untuk mengaktifkan'}</small></span>${here ? '<i data-lucide="check" style="color:var(--brand)"></i>' : active ? '<i data-lucide="chevron-right"></i>' : '<i data-lucide="plus" style="color:var(--ink-3)"></i>'}</button>`; };
  return Object.keys(BOOKS).map(row).join('');
}
function sBooks() {
  openSheet('Pilih buku', `<p class="confirm-text">Setiap buku punya catatan, rekap, dan anggaran sendiri, jadi uang pribadi tidak tercampur dengan freelance atau usaha.</p>
  <div class="list">${bookRows(false)}
    <button class="tx" data-a="toast" data-msg="Buku bersama pasangan disiapkan untuk tahap berikutnya"><span class="ic" style="--c:#8B5CF6"><i data-lucide="users"></i></span><span class="tx-main"><b>Keluarga</b><small>Untuk nanti, bersama pasangan</small></span><i data-lucide="lock" style="color:var(--ink-3)"></i></button>
  </div>`);
}
function applyBookTint() { document.documentElement.dataset.book = BK(); }
function switchBook(b) {
  if (!BOOKS[b]) return;
  closeSheet(true);
  if (b === BK()) return;
  store.setSetting('curBook', b); applyBookTint();
  S.mk = null; S.drill = null; S.wsel = null; S.bSeen = null; closeDrill(true);
  refresh(); goTab(S.idx === 2 ? 2 : 0); toast(`Buku ${BOOKS[b].n}`);
}
function activateBook(b) {
  const B = BOOKS[b]; if (!B) return;
  sConfirm(`Aktifkan buku ${B.n}?`, `Buku <b>${B.n}</b> punya catatan, rekap, dan anggaran sendiri, dengan kategori khusus (${catsFor(b, true).filter((k) => CATS[k].book).concat(catsFor(b, false).filter((k) => CATS[k].book)).map((k) => CATS[k].n).join(', ')}).<br><br>Dompet yang sudah ada dipakai bersama semua buku, jadi saldonya tetap satu. Anda juga bisa menambah dompet khusus, misalnya kas ${b === 'usaha' ? 'toko' : 'proyek'}. Di Beranda buku ini, angka besar menunjukkan <b>laba bersih bulan ini</b>.`, 'Aktifkan', () => {
    store.setSetting('books', Array.from(new Set([...(store.data.settings.books || ['pribadi']), b])));
    switchBook(b);
  });
}

function sConfirm(title, text, okLabel, fn) {
  S.confirmFn = fn;
  openSheet(title, `<p class="confirm-text">${text}</p><div class="btn-row"><button class="btn2" data-a="close">Batal</button><button class="btn2" style="color:#fff;background:var(--out)" data-a="confirmOk">${esc(okLabel)}</button></div>`);
}
function pwInner(err = '', busy = false) {
  return `<p class="confirm-text" style="margin-top:0">Untuk akun <b>${esc(store.data.settings.cloudEmail)}</b>. Kata sandi baru dipakai di semua perangkat yang tersambung.</p>
    <span class="lab">Kata sandi baru</span><input class="field" id="pwNew" type="password" autocomplete="new-password" placeholder="Minimal 8 karakter">
    <span class="lab">Ulangi kata sandi baru</span><input class="field" id="pwNew2" type="password" autocomplete="new-password" placeholder="Ketik sekali lagi">
    ${err ? `<p class="form-note" style="color:var(--out)">${esc(err)}</p>` : '<p class="form-note">Simpan di iCloud Keychain supaya terisi otomatis saat masuk di perangkat lain.</p>'}
    <button class="primary" data-a="pwSave" ${busy ? 'disabled' : ''}><i data-lucide="check"></i>${busy ? 'Menyimpan…' : 'Simpan kata sandi'}</button>`;
}
function sPassword() { sheetKey = 'pw'; openSheet('Ganti kata sandi', `<div id="pwBody">${pwInner()}</div>`); later(350, () => $('pwNew')?.focus()); }
function pwDraw(err, busy) { const b = $('pwBody'); if (!b) return; const a = $('pwNew')?.value || '', c = $('pwNew2')?.value || ''; b.innerHTML = pwInner(err, busy); icons(); $('pwNew').value = a; $('pwNew2').value = c; }
function savePassword() {
  const a = $('pwNew')?.value || '', c = $('pwNew2')?.value || '';
  if (a.length < 8) return pwDraw('Kata sandi minimal 8 karakter.');
  if (a !== c) return pwDraw('Kedua kata sandi belum sama.');
  pwDraw('', true);
  cloud.changePassword(a).then(() => { closeSheet(); toast('Kata sandi diganti'); }).catch((e) => pwDraw(cloud.cloudError(e)));
}
function sRename() {
  openSheet('Nama sapaan', `<input class="field" id="renameIn" maxlength="24" value="${esc(store.data.settings.name)}" placeholder="Nama panggilan" autocomplete="off"><button class="primary" data-a="renameSave"><i data-lucide="check"></i>Simpan</button>`);
  later(350, () => $('renameIn')?.focus());
}
let WF = null;
function sWalletForm(id) {
  const w = id ? W(id) : null;
  WF = { book: w ? (w.book || 'pribadi') : BK(), id: w ? w.id : null, name: w ? w.name : '', group: w ? w.group : 'E-wallet', color: w ? w.color : WALLET_COLORS[store.data.wallets.length % WALLET_COLORS.length], no: w?.no || '', bal: w ? bal(w) : 0, typed: false };
  const used = id ? ALLTX().filter((t) => t.wallet === id || t.to === id).length : 0, adj = id ? adjRows(ALLTX(), id) : [], adjSum = adj.reduce((s, t) => s + (t.type === 'in' ? t.amount : -t.amount), 0);
  openSheet(w ? 'Ubah dompet' : 'Tambah dompet', `
    <span class="lab">Nama</span><input class="field" id="wfName" maxlength="28" value="${esc(WF.name)}" placeholder="mis. BCA, OVO, Jenius" autocomplete="off">
    <span class="lab">Jenis</span><div class="seg" id="wfGroup" style="margin-bottom:12px"><span class="pill"></span>${['Bank', 'E-wallet', 'Tunai'].map((g) => `<button class="${WF.group === g ? 'on' : ''}" data-a="wfGroup" data-v="${g}">${g}</button>`).join('')}</div>
    ${isPersonal() && (!w || (w.book || 'pribadi') === 'pribadi') ? '' : `<span class="lab">Dipakai di</span><div class="seg" id="wfBook" style="margin-bottom:12px"><span class="pill"></span><button class="${WF.book === 'pribadi' ? 'on' : ''}" data-a="wfBook" data-v="pribadi">Semua buku</button><button class="${WF.book !== 'pribadi' ? 'on' : ''}" data-a="wfBook" data-v="${w && w.book !== 'pribadi' ? w.book : BK()}">Hanya ${BOOKS[w && w.book !== 'pribadi' ? w.book : BK()].n}</button></div>`}
    <span class="lab">Warna kartu</span><div class="swatches">${WALLET_COLORS.map((c) => `<button class="${WF.color === c ? 'on' : ''}" style="--c:${c}" data-a="wfColor" data-v="${c}" aria-label="Warna ${c}"></button>`).join('')}</div>
    <span class="lab">4 digit terakhir (opsional)</span><input class="field" id="wfNo" inputmode="numeric" maxlength="4" value="${esc(WF.no)}" placeholder="mis. 4821" autocomplete="off">
    <span class="lab">Saldo sekarang</span><input class="field" id="wfReal" inputmode="numeric" value="${WF.bal ? (WF.bal < 0 ? '−' : '') + fmtN(WF.bal) : ''}" placeholder="0" autocomplete="off">
    <p class="form-note" id="wfRealNote">${w ? 'Salah catat? Ketik uang yang benar-benar ada di dompet ini. Saldonya langsung diperbaiki tanpa menambah transaksi dan tanpa mengubah Rekap.' : 'Uang yang ada di dompet ini sekarang.'}</p>
    ${adj.length ? `<button class="btn2 wd-clean" data-a="wfClean" data-id="${w.id}"><i data-lucide="scale"></i><span><b>Hapus ${adj.length} baris Selisih saldo</b><small>${sgn(adjSum)} · hilang dari transaksi dan Rekap, saldo tetap</small></span></button>` : ''}
    <button class="primary" data-a="wfSave"><i data-lucide="check"></i>Simpan dompet</button>
    ${w ? `<button class="danger" data-a="wfDelete" data-id="${w.id}">Hapus dompet</button>${used ? `<p class="form-note" style="margin-top:6px">Dipakai di ${used} transaksi. Anda memilih dulu transaksinya dipindahkan, disimpan, atau ikut dihapus.</p>` : ''}` : ''}`);
  later(60, () => { placePill($('wfGroup')); placePill($('wfBook')); });
}
/** The balance typed in the form: digits, and a minus in front when the app's balance was below zero. */
const wfNum = (v) => (/^\s*[-−]/.test(v) ? -1 : 1) * digitsOnly(v);
/** While typing the real balance: what will happen, in one line. */
function wfRealLive(el) {
  const neg = /^\s*[-−]/.test(el.value), v = digitsOnly(el.value); el.value = (neg ? '−' : '') + (v ? fmtN(v) : ''); WF.typed = true;
  const n = $('wfRealNote'); if (!n || !WF.id) return;
  const gap = wfNum(el.value) - WF.bal;
  n.innerHTML = gap ? `Saldo di aplikasi <b class="m">${rp(WF.bal)}</b> menjadi <b class="m">${rp(wfNum(el.value))}</b> (${sgn(gap)}). Tidak dicatat sebagai transaksi; jejaknya ada di riwayat Cocokkan saldo.` : 'Sama dengan saldo di aplikasi.';
}
/* ---------- deleting a wallet that has transactions: move them, keep them, or delete them too ---------- */
let WD = null;
/** Wallets that can take over from `w` (seen in every book `w` is seen in). */
const wdOthers = (w) => store.data.wallets.filter((x) => x.id !== w.id && x.group !== 'Sekuritas' && (!x.book || x.book === 'pribadi' || x.book === w.book)).sort((a, b) => a.order - b.order);
/** Schedules that use a wallet: recurring transactions, and coupons or interest paid into it. */
const wdScheds = (id) => [...store.data.rules.filter((r) => r.wallet === id || r.to === id).map((r) => r.note), ...ASSETS().filter((a) => a.payTo === id).map((a) => a.name)];
function wdReady() {
  const n = removeInfo(ALLTX(), WD.id, WD.mode).total;
  if (n && WD.mode === 'move') return !!WD.target && (WD.merge !== null || !bal(WD.id));
  return !wdScheds(WD.id).length || !!WD.swap;
}
function sWalletDel(id, keep) {
  if (!keep || !WD || WD.id !== id) WD = { id, mode: removeInfo(ALLTX(), id, 'keep').total ? 'move' : 'all', target: '', merge: null, swap: '' };
  const w = W(id), b = bal(w), others = wdOthers(w), scheds = wdScheds(id), info = removeInfo(ALLTX(), id, WD.mode, WD.target), n = info.total, tg = WD.target ? W(WD.target) : null;
  const chips = (k, sel) => `<div class="hscroll">${others.map((x) => `<button class="chip ${sel === x.id ? 'on' : ''}" data-a="wdSet" data-k="${k}" data-v="${x.id}"><i data-lucide="${WALLET_ICON[x.group]}"></i>${esc(x.name)}</button>`).join('')}</div>`;
  const mode = (k, ic, t, sub) => `<button class="wd-mode ${WD.mode === k ? 'on' : ''}" data-a="wdSet" data-k="mode" data-v="${k}" role="radio" aria-checked="${WD.mode === k}"><i data-lucide="${ic}"></i><span><b>${t}</b><small>${sub}</small></span></button>`;
  const li = [];
  if (n && WD.mode === 'move') {
    if (tg) {
      li.push(`${n - info.between} transaksi pindah ke <b>${esc(tg.name)}</b>${info.between ? `; ${info.between} transfer antara keduanya dihapus` : ''}.`);
      if (WD.merge !== null || !b) li.push(`Saldo ${esc(tg.name)} ${WD.merge && b ? `menjadi <b class="m">${rp(bal(tg) + b)}</b>` : `tetap <b class="m">${rp(bal(tg))}</b>`}.`);
      if (scheds.length) li.push(`${scheds.length} jadwal ikut pindah ke ${esc(tg.name)}.`);
    }
  } else if (n && WD.mode === 'keep') li.push(`${n} transaksinya tetap ada di daftar dan Rekap, dengan nama “${esc(w.name)} (dihapus)”.`);
  else if (n) { const gone = removePlan(ALLTX(), store.data.wallets, id, 'all').drop.length, fees = gone - (n - info.special); li.push(`${gone} transaksi dihapus${fees > 0 ? ` (termasuk ${fees} biaya admin dari dompet lain)` : ''}; Rekap bulan-bulan lalu ikut berubah.`, `Saldo dompet lain tidak berubah${info.transfers ? `, walau ${info.transfers} transfer dengannya ikut hilang` : ''}.`); if (info.special) li.push(`${info.special} transaksi utang/investasi tetap disimpan supaya sisa utang dan aset tidak berubah.`); }
  if (b && !(n && WD.mode === 'move')) li.push(`Uang <b class="m">${rp(b)}</b> di dompet ini tidak lagi dihitung di total saldo.`);
  sheetKey = 'wdel';
  openSheet(`Hapus ${w.name}?`, `<p class="confirm-text" style="margin-top:0">Saldo di aplikasi ${money(b)}${n ? ` · dipakai di ${n} transaksi` : ' · belum ada transaksi'}.</p>
    ${n ? `<div class="wd-modes" role="radiogroup" aria-label="Transaksi di dompet ini">${mode('move', 'arrow-left-right', 'Pindahkan transaksinya', 'Ke dompet lain. Cocok kalau dompetnya salah pilih atau dobel.')}${mode('keep', 'archive', 'Hapus dompetnya saja', 'Catatan lama tetap ada di daftar dan Rekap.')}${mode('all', 'trash-2', 'Hapus beserta transaksinya', 'Catatannya ikut hilang dari Rekap.')}</div>` : ''}
    ${n && WD.mode === 'move' ? `<span class="lab">Pindah ke dompet</span>${chips('target', WD.target)}${tg && b ? `<span class="lab">Saldo ${esc(tg.name)} sesudahnya</span><div class="wd-two"><button class="${WD.merge === false ? 'on' : ''}" data-a="wdSet" data-k="merge" data-v="0"><small>Tetap</small><b class="m">${rp(bal(tg))}</b></button><button class="${WD.merge === true ? 'on' : ''}" data-a="wdSet" data-k="merge" data-v="1"><small>Digabung</small><b class="m">${rp(bal(tg) + b)}</b></button></div>` : ''}` : ''}
    ${scheds.length && !(n && WD.mode === 'move') ? `<span class="lab">Dompet pengganti untuk ${scheds.length} jadwal</span>${chips('swap', WD.swap)}<p class="form-note" style="margin-top:-4px">${esc(scheds.slice(0, 3).join(', '))}${scheds.length > 3 ? `, +${scheds.length - 3} lainnya` : ''}</p>` : ''}
    ${li.length ? `<ul class="wd-sum">${li.map((x) => `<li>${x}</li>`).join('')}</ul>` : ''}
    <button class="danger wd-go" data-a="wdGo" ${wdReady() ? '' : 'disabled'}>Hapus dompet</button>
    <p class="form-note" style="text-align:center">Bisa diurungkan selama 10 detik.</p>`);
}

/* ================= long-press peek ================= */
let lpT = null, lpEl = null;
function cancelLongPress() { clearTimeout(lpT); lpT = null; if (lpEl) { lpEl.classList.remove('pressing'); lpEl = null; } }
function startLongPress(el) { cancelLongPress(); lpEl = el; el.classList.add('pressing'); lpT = setTimeout(() => { const e = lpEl; cancelLongPress(); if (e) { S.justDragged = true; setTimeout(() => (S.justDragged = false), 400); openPeek(e); } }, 430); }
function openPeek(el) {
  if (!store.data.settings.lpLearned) store.setSetting('lpLearned', true);
  document.querySelectorAll('.lp-hint').forEach((h) => h.remove());
  const id = el.dataset.id; if (!TX().find((x) => x.id === id)) return;
  const p = app(), pr = p.getBoundingClientRect(), r = el.getBoundingClientRect(), x = r.left - pr.left - p.clientLeft, y = r.top - pr.top - p.clientTop, ph = p.clientHeight;
  const below = y + r.height + 190 < ph - 90, my = below ? y + r.height + 12 : y - 12 - 168;
  $('layer').innerHTML = `<div class="peek-bg" data-a="close"></div><div class="peek-row" style="left:${x}px;top:${y}px;width:${r.width}px">${el.outerHTML}</div>
  <div class="peek-menu" style="top:${my}px;transform-origin:${below ? 'top' : 'bottom'} center">
    <button data-a="pkDetail" data-id="${id}">Lihat detail<i data-lucide="eye"></i></button>
    <button data-a="dup" data-id="${id}">Duplikat untuk hari ini<i data-lucide="copy"></i></button>
    <button class="red" data-a="del" data-id="${id}">Hapus<i data-lucide="trash-2"></i></button></div>`;
  icons(); requestAnimationFrame(() => { const pr2 = document.querySelector('.peek-row'); if (pr2) pr2.style.transform = 'scale(1.05)'; });
}
function deleteTx(id) {
  closeSheet();
  document.querySelectorAll(`.tx[data-id="${id}"]`).forEach((r) => { r.style.maxHeight = r.offsetHeight + 'px'; void r.offsetWidth; r.classList.add('gone'); });
  setTimeout(() => {
    const t = store.deleteTx(id); if (!t) return; refresh();
    toast('Transaksi dihapus', () => { store.restoreTx(t); markFresh([t]); refresh(); });
  }, reduced() ? 0 : 340);
}

/* ================= theme (reveal measured inside the app frame) ================= */
function localPt(el) { const ph = app(); let x = el.offsetWidth / 2, y = el.offsetHeight / 2, e = el; while (e && e !== ph) { x += e.offsetLeft; y += e.offsetTop; e = e.offsetParent; } let p = el.parentElement; while (p && p !== ph) { x -= p.scrollLeft; y -= p.scrollTop; p = p.parentElement; } return { x, y }; }
function resolvedTheme() { const a = document.documentElement.getAttribute('data-theme'); if (a === 'dark' || a === 'light') return a; return window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'; }
function applyTheme(t) { if (t === 'system') document.documentElement.removeAttribute('data-theme'); else document.documentElement.setAttribute('data-theme', t); }
function setTheme(t, btn) {
  store.setSetting('theme', t);
  const done = () => { document.querySelectorAll('#themeSeg button').forEach((b) => b.classList.toggle('on', b.dataset.t === t)); placePill($('themeSeg')); };
  const before = resolvedTheme();
  if (reduced()) { applyTheme(t); done(); return; }
  const ph = app(), { x, y } = localPt(btn), sel = '.panel,.page,.co-body,.sheet-body';
  const scrolls = [...ph.querySelectorAll(sel)].map((e) => e.scrollTop);
  const snap = document.createElement('div'); snap.className = 'theme-snap force-' + before;
  [...ph.children].forEach((ch) => { if (ch.id !== 'toast' && !ch.classList.contains('theme-snap')) snap.appendChild(ch.cloneNode(true)); });
  ph.appendChild(snap);
  [...snap.querySelectorAll(sel)].forEach((e, i) => { e.scrollTop = scrolls[i] || 0; });
  snap.querySelectorAll('[id]').forEach((e) => e.removeAttribute('id'));
  applyTheme(t); done();
  if (before === resolvedTheme()) { snap.remove(); return; }
  const Wd = ph.clientWidth, H = ph.clientHeight, R = Math.hypot(Math.max(x, Wd - x), Math.max(y, H - y)) + 2, t0 = performance.now(), dur = 760;
  const step = (n) => {
    const k = Math.min(1, (n - t0) / dur), e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2, r = R * e;
    const m = `radial-gradient(circle at ${x}px ${y}px, transparent ${r.toFixed(1)}px, #000 ${(r + 1).toFixed(1)}px)`; snap.style.webkitMaskImage = m; snap.style.maskImage = m;
    if (k < 1) requestAnimationFrame(step); else snap.remove();
  };
  requestAnimationFrame(step);
}

/* ================= backup ================= */
async function exportBackup() {
  const json = JSON.stringify(store.exportAll(), null, 1), name = `do-it-dip-cadangan-${T()}.json`;
  await saveFile(new File([json], name, { type: 'application/json' }), 'Cadangan Do it Dip', 'Cadangan siap disimpan');
}
async function readBackupFile(file) {
  let obj; try { obj = JSON.parse(await file.text()); } catch { toast('File tidak bisa dibaca sebagai cadangan'); return; }
  const err = store.checkBackup(obj); if (err) { toast(err); return; }
  const n = obj.data.tx.length, when = obj.exportedAt ? longDate(obj.exportedAt.slice(0, 10)) : 'tanggal tidak diketahui';
  const go = async () => { await store.importAll(obj); afterDataReset(); toast(`Cadangan dipulihkan: ${n} transaksi`); };
  if (!store.data.settings.onboarded || TX().length === 0) { closeSheet(true); await go(); return; }
  sConfirm('Pulihkan cadangan?', `Cadangan dari ${when} berisi <b>${n} transaksi</b>. Semua data di perangkat ini akan diganti dengan isi cadangan dan tidak bisa dibatalkan. Sebaiknya ekspor cadangan data saat ini dulu.`, 'Ganti dengan cadangan', go);
}
/* ================= files (share sheet on iPhone, download on laptop) ================= */
async function saveFile(file, title, doneMsg) {
  const touch = window.matchMedia && matchMedia('(pointer: coarse)').matches;
  try {
    if (touch && navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title }); toast(doneMsg); return; }
  } catch (e) { if (e && e.name === 'AbortError') return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = file.name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000); toast('Diunduh: ' + file.name);
}

/* ================= recurring transactions ================= */
const lc1 = (s) => s.charAt(0).toLowerCase() + s.slice(1);
const RULES = () => store.data.rules.slice().sort((a, b) => (nextAfter(a, a.last) < nextAfter(b, b.last) ? -1 : 1));
const ruleCat = (r) => (r.type === 'tf' ? { n: 'Transfer', c: '#3D7BFF', i: 'arrow-left-right' } : CATS[r.cat] || CATS.lain);
const ruleMeta = (r) => (r.type === 'tf' ? `${esc(W(r.wallet).name)} → ${esc(W(r.to).name)}` : `${esc(r.sub || ruleCat(r).n)} · ${esc(W(r.wallet).name)}`);
/** Rules waiting for confirmation on Beranda: the oldest due date of each "ask first" rule. */
const dueAsk = () => RULES().filter((r) => !r.auto && (r.book || 'pribadi') === BK()).map((r) => ({ r, d: dueDates(r, T()) })).filter((x) => x.d.length);
/** Record what is due for "automatic" rules. Ids are fixed per date, so running it twice (or on two devices) never duplicates. */
function runRecurring() {
  if (!store.data.settings.onboarded) return;
  const ixn = ixMigrate() + ixRun();
  const made = [];
  for (const r of store.data.rules) {
    if (!r.auto) continue;
    const ds = dueDates(r, T()); if (!ds.length) continue;
    for (const d of ds) if (store.addTxWithId(occurrenceTx(r, d, Date.now()))) made.push(r.note);
    store.saveRule({ ...r, last: ds[ds.length - 1] });
  }
  if (made.length) { refresh(); toast(made.length === 1 ? `${made[0]} dicatat otomatis` : `${made.length} transaksi berulang dicatat otomatis`); }
  else if (ixn) refresh();
  else if ((dueAsk().length || ixDueList(false).length) && PANELS[0]) { renderPanel(0); icons(); setOdo($('odo'), S.dispTotal, true); }
}
function recordDue(id, amount) {
  const r = store.data.rules.find((x) => x.id === id); if (!r) return;
  const d = dueDates(r, T())[0]; if (!d) return;
  const t = occurrenceTx(r, d, Date.now(), amount || r.amount);
  store.addTxWithId(t); store.saveRule({ ...r, last: d });
  markFresh([t]); closeSheet(); refresh(); toast(`${r.note} dicatat · ${rp(t.amount)}`);
}
function dueCardHTML() {
  const list = dueAsk(), inv = isPersonal() ? ixDueList(false) : []; if (!list.length && !inv.length) return '';
  return `<div class="sec-h st" style="--i:4"><h3>Jatuh tempo</h3><small>${list.length ? `${list.length} menunggu dicatat` : `${inv.length} investasi`}</small></div>
  <div class="list due st" style="--i:4">${inv.map(ixDueRow).join('')}${list.map(({ r, d }) => { const c = ruleCat(r); return `<div class="tx due-row">
    <button class="due-main" data-a="dueOpen" data-id="${r.id}"><span class="ic" style="--c:${c.c}"><i data-lucide="${c.i}"></i></span><span class="tx-main"><b>${esc(r.note)}</b><small>${dayLabel(d[0], T())}${d.length > 1 ? ` · +${d.length - 1} lagi` : ''} · ${money(r.amount)}</small></span></button>
    <button class="due-go" data-a="dueRec" data-id="${r.id}" aria-label="Catat ${esc(r.note)}"><i data-lucide="check"></i>Catat</button></div>`; }).join('')}</div>`;
}
function sDue(id) {
  const r = store.data.rules.find((x) => x.id === id); if (!r) return; const d = dueDates(r, T())[0]; if (!d) return; const c = ruleCat(r);
  openSheet('Jatuh tempo', `<div class="det-top"><span class="ic" style="--c:${c.c}"><i data-lucide="${c.i}"></i></span><p>${esc(r.note)}</p><small class="rf-sub">${ruleMeta(r)} · ${longDate(d)}</small></div>
    <span class="lab">Nominal kali ini</span><input class="field" id="dueAmt" inputmode="numeric" value="${fmtN(r.amount)}" autocomplete="off">
    <p class="form-note">Ubah nominalnya kalau tagihan bulan ini berbeda. Jadwalnya tetap ${lc1(scheduleLabel(r))}.</p>
    <button class="primary" data-a="dueSave" data-id="${r.id}"><i data-lucide="check"></i>Catat</button>
    <div class="btn-row"><button class="btn2" data-a="dueSkip" data-id="${r.id}"><i data-lucide="skip-forward"></i>Lewati kali ini</button><button class="btn2" data-a="ruleEdit" data-id="${r.id}"><i data-lucide="repeat"></i>Atur jadwal</button></div>`);
}
let RF = null; // rule form: { r: draft rule, isNew, txId }
function rfInner() {
  const r = RF.r, next = nextAfter(r, r.last);
  const days = r.every === 'month'
    ? Array.from({ length: 31 }, (_, i) => i + 1).map((n) => `<button class="chip ${r.day === n ? 'on' : ''}" data-a="rfDay" data-v="${n}">${n === 31 ? 'Akhir bulan' : n}</button>`).join('')
    : HARI_P.map((h, i) => `<button class="chip ${r.day === i ? 'on' : ''}" data-a="rfDay" data-v="${i}">${h}</button>`).join('');
  return `<span class="lab">Nominal</span><input class="field" id="rfAmt" inputmode="numeric" value="${r.amount ? fmtN(r.amount) : ''}" placeholder="0" autocomplete="off">
    <span class="lab">Ulangi</span><div class="seg" id="rfEvery" style="margin-bottom:12px"><span class="pill"></span><button class="${r.every === 'month' ? 'on' : ''}" data-a="rfEvery" data-v="month">Tiap bulan</button><button class="${r.every === 'week' ? 'on' : ''}" data-a="rfEvery" data-v="week">Tiap minggu</button></div>
    <span class="lab">${r.every === 'month' ? 'Tanggal' : 'Hari'}</span><div class="hscroll" id="rfDays">${days}</div>
    <span class="lab">Saat jatuh tempo</span><div class="seg" id="rfAuto" style="margin-bottom:10px"><span class="pill"></span><button class="${r.auto ? 'on' : ''}" data-a="rfAuto" data-v="1">Catat otomatis</button><button class="${r.auto ? '' : 'on'}" data-a="rfAuto" data-v="0">Tanya dulu</button></div>
    ${r.type === 'out' ? `<button class="kv kv-btn rf-fx" data-a="rfFixed"><span><i data-lucide="lock"></i>Pengeluaran tetap<small>Tidak dihitung sebagai pengeluaran terboros</small></span><span class="sw ${r.fixed ? 'on' : ''}" role="switch" aria-checked="${!!r.fixed}"><i></i></span></button>` : ''}
    <p class="form-note">Berikutnya <b>${longDate(next)}</b>. ${r.auto ? 'Langsung dicatat saat aplikasi dibuka pada hari itu atau sesudahnya. Cocok untuk gaji dan cicilan tetap.' : 'Muncul di Beranda untuk dikonfirmasi, dan nominalnya bisa diubah. Cocok untuk listrik atau tagihan yang berubah-ubah.'}</p>
    <button class="primary" data-a="rfSave"><i data-lucide="check"></i>${RF.isNew ? 'Jadikan berulang' : 'Simpan'}</button>
    ${RF.isNew ? '' : '<button class="danger" data-a="rfDelete">Hentikan pengulangan</button><p class="form-note" style="margin-top:10px;text-align:center">Transaksi yang sudah tercatat tidak ikut terhapus.</p>'}`;
}
function rfDraw() {
  const b = $('rfBody'); if (!b) return; const sc = b.closest('.sheet-body')?.scrollTop || 0;
  b.innerHTML = rfInner(); icons(); placePill($('rfEvery')); placePill($('rfAuto'));
  const on = b.querySelector('#rfDays .chip.on'); if (on) on.parentElement.scrollLeft = on.offsetLeft - 60;
  if (b.closest('.sheet-body')) b.closest('.sheet-body').scrollTop = sc;
}
function sRuleForm(r, isNew, txId) {
  RF = { r: { ...r }, isNew, txId }; const c = ruleCat(r);
  openSheet(isNew ? 'Jadikan berulang' : 'Transaksi berulang', `<div class="rf-top"><span class="ic" style="--c:${c.c}"><i data-lucide="${c.i}"></i></span><div class="tx-main"><b>${esc(r.note)}</b><small>${ruleMeta(r)}</small></div></div><div id="rfBody">${rfInner()}</div>`);
  later(60, rfDraw);
}
function sRuleFromTx(id) {
  const t = TX().find((x) => x.id === id); if (!t) return;
  if (goneName(t.wallet) || goneName(t.to)) { toast('Dompetnya sudah dihapus. Buat jadwal dari catatan di dompet lain.'); return; }
  const r = ruleFromTx(t, store.newRuleId(), 'month', Date.now());
  if (r.last < T()) r.last = T(); // never back-fill the months between an old transaction and today
  sRuleForm(r, true, t.id);
}

/* ================= savings goals & debts ================= */
const GOAL_ICONS = ['piggy-bank', 'shield-check', 'plane', 'house', 'car', 'bike', 'graduation-cap', 'heart', 'gift', 'laptop', 'baby', 'gem'];
const GOAL_COLORS = ['#13A894', '#3D8BFF', '#8B5CF6', '#E04BB5', '#F0A010', '#F25A24', '#2E9E58', '#0B7C8A'];
const GOALS = () => store.data.goals.slice().sort((a, b) => (a.done - b.done) || (b.createdAt - a.createdAt));
const DEBTS = () => store.data.debts.slice().sort((a, b) => (debtDone(a, TX()) - debtDone(b, TX())) || (a.date < b.date ? 1 : -1));
const freeCash = () => totalBalance() - allocated(store.data.goals);
const DEBT_C = { utang: '#E11D48', piutang: '#0EA5E9' };
const debtLabel = (d) => (d.kind === 'utang' ? 'Utang ke ' : 'Piutang ke ') + d.name;
function ring(p, c, size = 52, sw = 6, inner = '') {
  const r = (size - sw) / 2, C = 2 * Math.PI * r;
  return `<span class="gring" style="width:${size}px;height:${size}px"><svg viewBox="0 0 ${size} ${size}"><circle cx="${size / 2}" cy="${size / 2}" r="${r}" stroke="color-mix(in srgb,${c} 18%,transparent)" stroke-width="${sw}" fill="none"/><circle class="gval" cx="${size / 2}" cy="${size / 2}" r="${r}" stroke="${c}" stroke-width="${sw}" fill="none" stroke-linecap="round" stroke-dasharray="${(C * p).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 ${size / 2} ${size / 2})" style="--full:${C.toFixed(1)}"/></svg>${inner}</span>`;
}
function planHTML() {
  const nw = netWorth(totalBalance(), store.data.debts, TX(), invTotal().value + brokerCash()), gs = GOALS(), ds = DEBTS(), free = freeCash();
  const show = S.wall, mask = (n) => (show ? money(n) : '<span class="m">Rp ••••••</span>');
  const goalRow = (g) => {
    const p = goalPct(g), need = monthlyNeed(g, T()), reached = goalLeft(g) === 0;
    const sub = reached ? 'Tercapai, selamat!' : need ? `Sisihkan ${short(need)}/bulan sampai ${BLN[Number(g.deadline.slice(5, 7)) - 1]} ${g.deadline.slice(0, 4)}` : `Kurang ${short(goalLeft(g))}`;
    return `<button class="goal" data-a="goal" data-id="${g.id}" style="--c:${g.color}">${ring(p, g.color, 52, 6, `<i data-lucide="${g.icon}"></i>`)}
      <span class="tx-main"><b>${esc(g.name)}</b><small>${money(goalSaved(g))} dari ${short(g.target)} · ${pct(p)}</small><small class="${reached ? 'ok' : ''}">${sub}</small></span><i data-lucide="chevron-right"></i></button>`;
  };
  const debtRow = (d) => {
    const left = debtLeft(d, TX()), paid = d.amount ? 1 - left / d.amount : 1, done = left === 0;
    const due = !done && d.due ? ` · tempo ${dayLabel(d.due, T())}` : '';
    return `<button class="tx debt-row" data-a="debt" data-id="${d.id}"><span class="ic" style="--c:${DEBT_C[d.kind]}"><i data-lucide="${d.kind === 'utang' ? 'hand-coins' : 'handshake'}"></i></span>
      <span class="tx-main"><b>${esc(d.name)}</b><small>${done ? 'Lunas' : `${d.kind === 'utang' ? 'Sisa utang' : 'Belum kembali'} dari ${short(d.amount)}${due}`}</small><span class="dbar"><i style="width:${Math.round(paid * 100)}%;background:${DEBT_C[d.kind]}"></i></span></span>
      <span class="amt ${done ? 'done' : d.kind === 'utang' ? 'out' : 'in'}">${done ? '<i data-lucide="check"></i>' : money(left)}</span></button>`;
  };
  return `<div class="sec-h"><h3>Kekayaan bersih</h3><small>aset dikurangi utang</small></div>
  <div class="card nw-card">
    <div class="nw-big ${nw.net < 0 ? 'neg' : ''}">${mask(nw.net)}</div>
    <div class="nw-rows"><span>Saldo dompet</span><b>${mask(nw.cash)}</b>${nw.invest ? `<span>Investasi (nilai sekarang)</span><b class="in">${show ? '+' : ''}${mask(nw.invest)}</b>` : ''}<span>Piutang (uang Anda di orang lain)</span><b class="in">${show ? '+' : ''}${mask(nw.receivable)}</b><span>Utang</span><b class="out">${show ? '−' : ''}${mask(nw.owed)}</b></div>
    ${show ? '' : '<p class="form-note" style="margin:8px 0 0">Ketuk ikon mata di atas untuk melihat angkanya.</p>'}</div>
  ${foldHTML('goals', { icon: 'target', color: '#10B981', title: 'Target tabungan', status: gs.length ? `${gs.length} target · saldo bebas ${short(free)}` : 'Belum ada', actions: foldAct('goalNew', 'plus', 'Tambah target tabungan'), cls: 'fold-plain',
    body: gs.length ? `<div class="goals">${gs.map(goalRow).join('')}</div><button class="fold-add" data-a="goalNew"><i data-lucide="plus"></i><span>Tambah target tabungan</span></button>`
      : '<button class="fold-add" data-a="goalNew"><i data-lucide="target"></i><span>Tambah target tabungan<small>mis. dana darurat, liburan, atau DP rumah · uangnya tetap di dompet</small></span></button>' })}
  ${foldHTML('debts', { icon: 'hand-coins', color: '#F43F5E', title: 'Utang & piutang', status: ds.length ? `${ds.filter((d) => !debtDone(d, TX())).length} belum lunas` : 'Belum ada', actions: foldAct('debtNew', 'plus', 'Catat utang atau piutang'), cls: 'fold-plain',
    body: ds.length ? `<div class="list">${ds.map(debtRow).join('')}</div><button class="fold-add" data-a="debtNew"><i data-lucide="plus"></i><span>Catat utang atau piutang</span></button>`
      : '<button class="fold-add" data-a="debtNew"><i data-lucide="hand-coins"></i><span>Catat utang atau piutang<small>pinjaman, kredit motor, paylater, atau uang yang dipinjamkan</small></span></button>' })}`;
}

const catUse = (k) => store.data.txs.filter((t) => t.cat === k).length;
function cmInner() {
  const keys = Object.keys(CATS).filter((k) => !!CATS[k].inc === CM.inc && !CATS[k].system && (!CATS[k].book || CATS[k].book === BK()));
  const row = (k) => { const c = CATS[k]; return `<button class="set-row${c.hidden ? ' cat-off' : ''}" data-a="catEdit" data-k="${k}"><span class="ic" style="--c:${c.c}"><i data-lucide="${c.i}"></i></span><div class="t"><b>${esc(c.n)}</b><small>${c.hidden ? 'Disembunyikan' : esc(c.subs.join(', '))}</small></div><i data-lucide="chevron-right"></i></button>`; };
  return `<div class="hscroll" style="margin-bottom:6px">${[[false, 'Pengeluaran', 'arrow-up-right'], [true, 'Pemasukan', 'arrow-down-left']].map(([v, l, i]) => `<button class="chip ${CM.inc === v ? 'on' : ''}" data-a="catTab" data-v="${v ? 1 : 0}"><i data-lucide="${i}"></i>${l}</button>`).join('')}</div>
    <div class="card" style="padding:4px 14px">${keys.filter((k) => !CATS[k].hidden).map(row).join('')}${keys.filter((k) => CATS[k].hidden).map(row).join('')}</div>
    <button class="btn2 dash" data-a="catNew" style="margin-top:10px"><i data-lucide="plus"></i>Kategori ${CM.inc ? 'pemasukan' : 'pengeluaran'} baru</button>
    <p class="about" style="margin:12px 0 0">Kategori yang disembunyikan tidak ditawarkan saat mencatat, tetapi transaksi lama tetap tampil seperti semula.</p>`;
}
function sCats() { sheetKey = 'cats'; openSheet('Kelola kategori', cmInner()); }
function cfInner() {
  const base = CF.k ? BASE_CATS[CF.k] : null, fixed = CF.k === 'lain' || CF.k === 'masuk_lain';
  return `<span class="lab">Nama kategori</span><input class="field" id="cfName" maxlength="24" value="${esc(CF.n)}" placeholder="mis. Hobi, Hewan peliharaan" autocomplete="off">
    <span class="lab">Ikon & warna</span><div class="hscroll">${CAT_ICONS.map((i) => `<button class="chip ${CF.i === i ? 'on' : ''}" data-a="cfIcon" data-v="${i}" aria-label="${i}"><i data-lucide="${i}"></i></button>`).join('')}</div>
    <div class="swatches">${CAT_COLORS.map((c) => `<button class="${CF.c === c ? 'on' : ''}" style="--c:${c}" data-a="cfColor" data-v="${c}" aria-label="Warna ${c}"></button>`).join('')}</div>
    <span class="lab">Subkategori${CF.k ? ' <em class="lab-note">· urut paling sering dipakai, ketuk untuk mengatur</em>' : ''}</span>
    ${CF.k ? `<div class="card sub-list">${subsOrd(CF.k).map((sb) => { const u = store.subUse(CF.k, sb), w = store.subWords(CF.k, sb); return `<button class="set-row" data-a="subOpen" data-cat="${CF.k}" data-sub="${esc(sb)}"><div class="t"><b>${esc(sb)}</b><small>${u.tx ? `${u.tx} transaksi` : 'Belum dipakai'} · ${w.own.length + w.builtIn.length} kata kunci</small></div><i data-lucide="chevron-right"></i></button>`; }).join('')}</div>`
    : `<div class="kw" style="margin:0 0 10px">${CF.subs.map((s, j) => `<button data-a="cfSubDel" data-j="${j}" style="--c:${CF.c}" aria-label="Hapus ${esc(s)}">${esc(s)}<i data-lucide="x"></i></button>`).join('') || '<span class="about">Belum ada subkategori.</span>'}</div>`}
    <div class="sub-add"><input class="field" id="cfSub" maxlength="24" placeholder="Subkategori baru" autocomplete="off"><button class="btn2" data-a="cfSubAdd"><i data-lucide="plus"></i>Tambah</button></div>
    <button class="primary" data-a="cfSave"><i data-lucide="check"></i>${CF.k ? 'Simpan' : 'Buat kategori'}</button>
    ${CF.k && !fixed ? `<button class="btn2" data-a="cfHide" style="width:100%;margin-top:8px"><i data-lucide="${CF.hidden ? 'eye' : 'eye-off'}"></i>${CF.hidden ? 'Tampilkan lagi' : 'Sembunyikan kategori'}</button>` : ''}
    ${base && ['n', 'c', 'i', 'hidden'].some((x) => catEdits()[CF.k]?.[x] !== undefined) ? '<button class="btn2" data-a="cfReset" style="width:100%;margin-top:8px"><i data-lucide="rotate-ccw"></i>Kembalikan nama, ikon & warna bawaan</button>' : ''}
    ${CF.k && !base ? '<button class="danger" data-a="cfDelete">Hapus kategori</button>' : ''}`;
}
function cfRead() { const n = $('cfName'); if (n) CF.n = n.value; }
function cfDraw() { const b = $('cfBody'); if (!b) return; const sc = b.parentElement.scrollTop; b.innerHTML = cfInner(); icons(); b.parentElement.scrollTop = sc; }
/** Where the category form was opened from: the settings list ('set') or a picker while recording ('co'). */
let CAT_FROM = 'set';
/** After a category change: back to the list, or back to the transaction being recorded. */
function catDone() { if (CAT_FROM === 'co') { closeSheet(); afterCatChange(); } else { refresh(); sCats(); } }
function afterCatChange() {
  refresh();
  if ($('composer') && !$('composer').hidden) { const sc = $('cobody')?.scrollTop; if (S.mode === 'kalimat') { refreshPreview(); syncHL(); } else rerenderMode(); if ($('cobody')) $('cobody').scrollTop = sc; }
}
function sCatForm(k, keep) {
  const c = k ? CATS[k] : null;
  if (keep && CF && CF.k === k && c) CF.subs = c.subs.slice();
  else CF = c ? { k, n: c.n, c: c.c, i: c.i, subs: c.subs.slice(), hidden: !!c.hidden, inc: !!c.inc }
    : { k: null, n: '', c: CAT_COLORS[Object.keys(CATS).length % CAT_COLORS.length], i: 'layout-grid', subs: [], hidden: false, inc: CM.inc };
  sheetKey = 'catform'; openSheet(c ? 'Ubah kategori' : 'Kategori baru', `<div id="cfBody">${cfInner()}</div>`);
  if (!c) later(350, () => $('cfName')?.focus());
}
const cleanName = (v) => v.trim().replace(/\s+/g, ' ').slice(0, 24);
function cfAddSub() {
  cfRead(); const v = cleanName($('cfSub').value);
  if (!v) return toast('Tulis nama subkategori dulu');
  if (CF.subs.some((s) => s.toLowerCase() === v.toLowerCase())) return toast('Subkategori itu sudah ada');
  if (CF.k) { store.addSub(CF.k, v); CF.subs = CATS[CF.k].subs.slice(); afterCatChange(); toast(`Subkategori “${v}” ditambahkan`); } else CF.subs.push(v);
  cfDraw(); $('cfSub')?.focus();
}

/* ================= refresh & updates ================= */
/** Build time in local time: "28 Nov 2026 16.25". */
function buildLabel() { try { const d = new Date(__BUILD__); return `${d.getDate()} ${BLN[d.getMonth()]} ${d.getFullYear()} ${pad(d.getHours())}.${pad(d.getMinutes())}`; } catch { return '-'; } }
function refreshInner() {
  return `<h4>Segarkan aplikasi <span class="status ${S.updateReady ? 'warn' : 'good'}">${S.updateReady ? 'Versi baru siap' : 'Terbaru'}</span></h4>
    <p class="about" style="margin:0 0 10px">${S.updateReady ? 'Ada versi baru Do it Dip. Ketuk Perbarui; aplikasi dimuat ulang sebentar tanpa meminta PIN lagi.' : 'Sinkronkan cadangan online, cek kiriman pasangan, perbarui harga saham, dan periksa versi terbaru, tanpa menutup aplikasi.'}</p>
    <button class="btn2 wide ${S.updateReady ? 'primaryish' : ''}" data-a="appRefresh" id="rfBtn"><i data-lucide="${S.updateReady ? 'sparkles' : 'refresh-cw'}"></i>${S.updateReady ? 'Perbarui sekarang' : 'Segarkan sekarang'}</button>
    <p class="form-note" style="margin:8px 2px 0">Versi ${esc(buildLabel())}${S.rfAt ? ` · disegarkan ${esc(dayLabel(dateOf(S.rfAt), T()).toLowerCase())} ${new Date(S.rfAt).toTimeString().slice(0, 5)}` : ''}</p>`;
}
function applyUpdate() {
  try { sessionStorage.setItem('dip-reload', String(Date.now())); } catch { /* storage blocked */ }
  const go = window.__dipUpdate; if (go) go(); else location.reload();
  setTimeout(() => location.reload(), 4000); // in case the new version does not take over by itself
}
/** A new version: a small bar above the tab bar, never in the middle of recording or a sheet. */
function showUpdateBar(n = 0) {
  if (!S.updateReady || S.updLater || document.querySelector('.upd-bar')) return;
  if (!$('composer').hidden || $('layer').innerHTML || (document.getElementById('lock') && !document.getElementById('lock').hidden)) { if (n < 60) setTimeout(() => showUpdateBar(n + 1), 3000); return; }
  const b = document.createElement('div'); b.className = 'upd-bar';
  b.innerHTML = '<span class="ic"><i data-lucide="sparkles"></i></span><span><b>Versi baru tersedia</b><small>Fitur dan perbaikan terbaru</small></span><button class="upd-go" data-a="appUpdate">Perbarui</button><button class="icon-btn" data-a="updLater" aria-label="Nanti saja"><i data-lucide="x"></i></button>';
  app().appendChild(b); icons();
}
async function waitInstalled(reg, ms) {
  const w = reg.installing; if (!w) return;
  await new Promise((res) => { const t = setTimeout(res, ms); w.addEventListener('statechange', () => { if (w.state === 'installed' || w.state === 'redundant') { clearTimeout(t); res(); } }); });
}
/** "Segarkan sekarang": data from the cloud, partner inbox, share prices, and a check for a new version. */
async function appRefresh(btn) {
  if (S.updateReady) { applyUpdate(); return; }
  const iconOnly = !!btn?.classList?.contains('fold-act');
  if (btn) { btn.disabled = true; if (iconOnly) btn.classList.add('busy'); else { btn.innerHTML = '<i data-lucide="refresh-cw" class="spin"></i>Menyegarkan…'; icons(); } }
  const reg = window.__dipSW;
  let checked = false;
  if (reg && navigator.onLine) { try { await reg.update(); await waitInstalled(reg, 8000); checked = true; } catch { /* offline or blocked: say so below */ } }
  if (reg?.waiting) { S.updateReady = true; applyUpdate(); return; }
  const jobs = [partnerPoll(true), refreshPrices(false)];
  if (cloudOn()) jobs.push(syncNow(false)); else runRecurring();
  await Promise.allSettled(jobs);
  S.rfAt = Date.now(); refresh();
  const c = $('rfCard'); if (c) { c.innerHTML = refreshInner(); icons(); foldSync('refresh'); }
  if (iconOnly) { btn.disabled = false; btn.classList.remove('busy'); }
  toast(!navigator.onLine ? 'Sedang offline · data di HP ini sudah yang terbaru' : checked || !reg ? 'Sudah versi terbaru · data disegarkan' : 'Data disegarkan · versi baru belum bisa diperiksa, coba lagi nanti');
}

/* ================= categories per receipt item ================= */
let IH = null, IHrev = -1;
function itemHist() { if (IHrev !== store.rev()) { IH = buildItemHistory(store.data.txs, store.data.settings.histFrom); IHrev = store.rev(); } return IH; }
const catOk = (c, sb) => !!CATS[c] && !CATS[c].hidden && !CATS[c].inc && !CATS[c].system && CATS[c].subs.includes(sb);
const fixSub = (c, sb) => (CATS[c] ? CATS[c].subs.find((x) => x.toLowerCase() === String(sb || '').toLowerCase()) : null);
const reEscape = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
function learnedHit(name) {
  const t = ' ' + name.toLowerCase() + ' ';
  for (const k of Object.keys(store.data.learned).sort((a, b) => b.length - a.length)) if (new RegExp('(?<![a-z0-9])' + reEscape(k).replace(/ /g, '\\s+') + '(?![a-z0-9])').test(t)) return store.data.learned[k];
  return null;
}
/** A product's category: what I corrected before > the AI (which reads my history) > my history > the word list > the receipt's. */
function guessItem(it, fallback) {
  const l = learnedHit(it.name); if (l && catOk(l.cat, l.sub)) return { cat: l.cat, sub: l.sub, src: 'learn' };
  const aiSub = it.cat ? fixSub(it.cat, it.sub) : null; if (aiSub && catOk(it.cat, aiSub)) return { cat: it.cat, sub: aiSub, src: 'ai' };
  const t = ' ' + it.name.toLowerCase() + ' ', h = histHit(t, itemHist()); if (h && catOk(h.cat, h.sub)) return { cat: h.cat, sub: h.sub, src: 'hist' };
  const b = kwBest(t, KW.filter(([, c]) => !CATS[c]?.hidden && !CATS[c]?.system)); if (b && catOk(b.cat, b.sub)) return { cat: b.cat, sub: b.sub, src: 'dict' };
  return { cat: fallback.cat, sub: fallback.sub, src: 'rcpt' };
}
/** What the AI gets to pick from: my expense categories, and products I have categorised before. */
function aiCatInfo() {
  const cats = OUTC().map((k) => `${k}: ${CATS[k].n} — ${CATS[k].subs.join('; ')}`).join('\n');
  const lrn = Object.entries(store.data.learned).filter(([, v]) => catOk(v.cat, v.sub)).slice(-80).map(([k, v]) => `${k} → ${v.cat}|${v.sub}`);
  const ih = Object.entries(itemHist()).sort((a, b) => b[1].n - a[1].n).slice(0, 40).map(([k, v]) => `${k} → ${v.cat}|${v.sub}`);
  return { cats, hints: [...lrn, ...ih].join('\n') };
}
const IC = { pick: null, cat: null, sel: new Set() };
const icItems = (c) => (c === 'st' ? S.struk.form.items : String(c).startsWith('nl') ? nlIcItems(Number(String(c).slice(2))) : c === 'm' ? mIcItems() : RC.items);
const icTotal = (c) => (c === 'st' ? S.struk.form.amount : String(c).startsWith('nl') ? nlItems()[Number(String(c).slice(2))]?.amount || 0 : c === 'm' ? mTotal(S.m) : RC.total);
/* J3: categories per item for a record of several items (sentence box and manual rows), saved like a receipt */
const NLIC = {};
/** The items of sentence line `pi` with a category each (guessed once, then kept while the line stays the same). */
function nlIcItems(pi, p = nlItems()[pi]) {
  if (!p?.items) return [];
  const key = p.raw + '|' + p.cat + '|' + p.sub, c = NLIC[pi];
  if (c && c.key === key) return c.items;
  const items = p.items.map((it) => ({ ...it, ...guessItem({ name: it.name }, { cat: p.cat, sub: p.sub }) }));
  NLIC[pi] = { key, items }; return items;
}
/** The guessed categories of the items differ (the hint "Atur per barang"). */
const icMixed = (items) => new Set(items.map((it) => it.cat)).size > 1;
/** Manual rows as items with a category (the row's own, else the form's). */
const mIcItems = () => (S.m?.rows || []).map((r) => ({ name: r.name || 'Barang', amount: r.amt ?? Math.round(r.qty * r.each), ...(r.qty !== 1 ? { qty: r.qty } : {}), ...(r.unit ? { unit: r.unit } : {}), cat: r.cat || S.m.cat, sub: r.sub || S.m.sub, src: r.src }));
/** The per-item switch on a card (with the hint when the guesses differ). */
const icToggleHTML = (on, act, i, items) => `<button class="sp-toggle ic-toggle ${on ? 'on' : ''}" data-a="${act}" data-i="${i}"><span class="ic"><i data-lucide="tags"></i></span><span><b>Kategori per barang</b><small>${on ? `${new Set(items.map((it) => it.cat + '|' + it.sub)).size} kategori · ketuk chip untuk mengganti` : icMixed(items) ? 'Barangnya beda kategori? Kategorikan tiap barang' : 'Atur kategori tiap barang'}</small></span><span class="sw ${on ? 'on' : ''}"><i></i></span></button>`;
/** Save items of several categories as one receipt (one part per category); the receipt keeps the record's title. */
function saveAsParts(items, total, base, title) {
  icLearn(items); // (corrections are remembered even when everything ends up in one category)
  const groups = groupByCat(items.filter(icValid), total);
  if (groups.length < 2) return null;
  const made = saveParts(groups, { ...base, shop: '' });
  for (const t of made) store.updateTx(t.id, { rcptName: title });
  return made;
}
const icValid = (it) => it.name.trim() && it.amount > 0;
function icRedraw(c) {
  if (String(c).startsWith('nl')) { refreshPreview(); return; }
  if (c === 'st' || c === 'm') { const sc = $('cobody').scrollTop; rerenderMode(); $('cobody').scrollTop = sc; }
  else { sheetKey = 'rcedit'; sRcEdit(true); }
}
const icChip = (it, i, c) => `<button class="chip cat sm ic-chip ${IC.pick === i ? 'on' : ''}" style="--c:${CATS[it.cat]?.c || '#94A3B8'}" data-a="icPick" data-c="${c}" data-i="${i}"><i data-lucide="${CATS[it.cat]?.i || 'tag'}"></i>${esc(it.sub || '')}<i data-lucide="chevron-down"></i></button>`;
function icPicker(c, target) {
  const lab = target === 'bulk' ? `Kategori untuk ${IC.sel.size} item` : IC.cat ? 'Pilih subkategori' : 'Pilih kategori';
  return `<div class="picker ic-picker"><span class="pk-lab">${lab}</span>${IC.cat && CATS[IC.cat]
    ? `<button class="chip cat on" style="--c:${CATS[IC.cat].c}" data-a="icBack" data-c="${c}"><i data-lucide="chevron-left"></i>${esc(CATS[IC.cat].n)}</button>${subsOrd(IC.cat).map((x) => `<button class="chip" data-a="icSub" data-c="${c}" data-v="${esc(x)}">${esc(x)}</button>`).join('')}`
    : OUTC().map((k) => `<button class="chip cat" style="--c:${CATS[k].c}" data-a="icCat" data-c="${c}" data-v="${k}"><i data-lucide="${CATS[k].i}"></i>${esc(CATS[k].n)}</button>`).join('')}</div>`;
}
/** Products grouped by category with each group's share of the total; tick several to move them together. */
function icHTML(c) {
  const items = icItems(c), idx = items.map((it, i) => i).filter((i) => icValid(items[i]));
  const groups = groupByCat(idx.map((i) => ({ ...items[i], ix: i })), icTotal(c));
  const row = (it) => { const i = it.ix, on = IC.sel.has(i);
    return `<div class="ic-row ${on ? 'sel' : ''}"><button class="ic-cb ${on ? 'on' : ''}" data-a="icSel" data-c="${c}" data-i="${i}" aria-label="Pilih ${esc(it.name)}">${on ? '<i data-lucide="check"></i>' : ''}</button>
      <div class="ic-name"><b>${esc(it.name)}</b><small>${it.qty > 1 ? `${it.qty} pcs · ` : ''}${rp(it.amount)}${it.src === 'ai' ? ' · <em>AI</em>' : it.src === 'learn' || it.src === 'hist' ? ' · <em>kebiasaan</em>' : ''}</small></div>${icChip(it, i, c)}</div>${IC.pick === i ? icPicker(c, i) : ''}`; };
  return `<div class="ic-box">${groups.map((g, gi) => `<div class="ic-grp" style="--c:${CATS[g.cat]?.c || '#94A3B8'};--i:${gi}"><div class="ic-gh"><span class="ic"><i data-lucide="${CATS[g.cat]?.i || 'tag'}"></i></span><span><b>${esc(CATS[g.cat]?.n || g.cat)}</b><small>${esc(g.sub)} · ${g.items.length} item</small></span><em class="m">${rp(g.amount)}</em></div>${g.items.map(row).join('')}</div>`).join('')}
    ${IC.sel.size ? `<div class="ic-bulk"><span><b>${IC.sel.size}</b> item dipilih</span><button class="btn2" data-a="icPick" data-c="${c}" data-i="bulk"><i data-lucide="tags"></i>Ganti kategori</button><button class="icon-btn" data-a="icClear" data-c="${c}" aria-label="Batal pilih"><i data-lucide="x"></i></button></div>${IC.pick === 'bulk' ? icPicker(c, 'bulk') : ''}` : ''}
    ${groups.length > 1 ? `<p class="form-note">Disimpan sebagai ${groups.length} catatan, satu per kategori. Pajak, servis, dan diskon dibagi sebanding, jadi totalnya tetap ${rp(icTotal(c))}.</p>` : ''}</div>`;
}
function icSet(c, cat, sub) {
  const items = c === 'm' ? S.m.rows || [] : icItems(c), targets = IC.pick === 'bulk' ? [...IC.sel] : [IC.pick];
  for (const i of targets) if (items[i]) Object.assign(items[i], { cat, sub, src: 'user' });
  IC.pick = null; IC.cat = null; if (targets.length > 1) IC.sel.clear();
  icRedraw(c);
}
/** My corrections are remembered per product for next time (and passed to the AI). */
function icLearn(items) { for (const it of items) if (it.src === 'user') { const k = itemKey(it.name); if (k) store.learn(k, it.cat, it.sub); } }
/** Save a receipt as one transaction per category, tied together. */
function saveParts(groups, base) {
  const id = 'r-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const all = groups.flatMap((g) => g.items), name = receiptTitle(all, base.shop, groups[0].cat) || 'Struk';
  return groups.map((g) => store.addTx({ date: base.date, type: 'out', cat: g.cat, sub: g.sub, amount: g.amount, wallet: base.wallet, to: null, note: receiptTitle(g.items, base.shop, g.cat) || CATS[g.cat].n, items: g.items.map((x) => ({ name: x.name, amount: x.amount, ...(x.qty && x.qty !== 1 ? { qty: x.qty } : {}), ...(x.unit ? { unit: x.unit } : {}) })), rcpt: id, rcptName: name, ...(base.split ? { split: base.split } : {}), ...(base.from ? { from: base.from } : {}) }));
}
/* a saved receipt split by category */
let RC = null;
function sRcpt(id) {
  const parts = TX().filter((t) => t.rcpt === id).sort((a, b) => b.amount - a.amount); if (!parts.length) { closeSheet(); return; }
  const tot = parts.reduce((a, x) => a + x.amount, 0), f = parts[0];
  sheetKey = 'rcpt';
  openSheet('Struk', `<div class="rc-top"><b>${esc(f.rcptName || 'Struk')}</b><small>${esc(longDate(f.date))} · ${esc(W(f.wallet).name)}${f.split ? ` · bagian Anda dari ${rp(f.split.total)}` : ''}${f.from ? ` · dari ${esc(f.from)}` : ''}</small><div class="m">−${rp(tot)}</div></div>
    ${parts.map((p, i) => `<div class="card rc-part" style="--c:${CATS[p.cat]?.c || '#94A3B8'};--i:${i}"><div class="ic-gh"><span class="ic"><i data-lucide="${CATS[p.cat]?.i || 'tag'}"></i></span><span><b>${esc(CATS[p.cat]?.n || p.cat)}</b><small>${esc(p.sub)}</small></span><em class="m">${rp(p.amount)}</em></div>
      ${(p.items || []).map((x) => `<div class="rc-it"><span>${esc(x.name)}${x.qty > 1 ? ` <em>×${x.qty}</em>` : ''}</span><b class="m">${rp(x.amount)}</b></div>`).join('')}
      <button class="rc-detail" data-a="tx" data-id="${p.id}">Detail bagian ini<i data-lucide="chevron-right"></i></button></div>`).join('')}
    <button class="btn2 wide" data-a="rcEdit" data-id="${id}"><i data-lucide="tags"></i>Atur ulang kategori item</button>
    <button class="danger" data-a="rcDel" data-id="${id}">Hapus struk</button>`);
}
function sRcEdit(keep) {
  if (!keep) {
    const parts = TX().filter((t) => t.rcpt === RC.id).sort((a, b) => b.amount - a.amount);
    RC.parts = parts; RC.total = parts.reduce((a, x) => a + x.amount, 0);
    RC.items = parts.flatMap((p) => (p.items || []).map((x) => ({ ...x, cat: p.cat, sub: p.sub, src: 'saved' })));
    IC.pick = null; IC.cat = null; IC.sel.clear();
  }
  sheetKey = 'rcedit';
  openSheet('Atur kategori item', `${icHTML('rc')}<button class="primary" data-a="rcSave"><i data-lucide="check"></i>Simpan</button>`);
}
function rcSave() {
  const p0 = RC.parts[0], groups = groupByCat(RC.items.filter(icValid), RC.total);
  icLearn(RC.items);
  const keep = { date: p0.date, wallet: p0.wallet, shop: '', split: p0.split, from: p0.from };
  RC.parts.forEach((p) => store.deleteTx(p.id));
  let made;
  if (groups.length > 1) { made = saveParts(groups, keep); for (const t of made) store.updateTx(t.id, { rcptName: p0.rcptName }); }
  else { const g = groups[0]; made = [store.addTx({ date: p0.date, type: 'out', cat: g.cat, sub: g.sub, amount: RC.total, wallet: p0.wallet, to: null, note: p0.rcptName || receiptTitle(g.items, '', g.cat), items: g.items.map((x) => ({ name: x.name, amount: x.amount, ...(x.qty && x.qty !== 1 ? { qty: x.qty } : {}), ...(x.unit ? { unit: x.unit } : {}) })), ...(p0.split ? { split: p0.split } : {}), ...(p0.from ? { from: p0.from } : {}) })]; }
  markFresh(made); closeSheet(); refresh(); toast(groups.length > 1 ? `Disimpan dalam ${groups.length} kategori` : 'Disimpan dalam 1 kategori');
}

/* ================= shared bills ("Bayar bersama") ================= */
const partner = () => store.data.settings.partner || null;
const pName = () => (partner()?.name || 'Pasangan');
const pcsOf = (l) => (l.qty > 1 && Number.isInteger(l.qty) ? l.qty : 1);
const spState = (l) => (l.shared ? 'shared' : l.me >= pcsOf(l) ? 'me' : l.pa >= pcsOf(l) ? 'pa' : l.me + l.pa === 0 ? 'friend' : 'mix');
const SP_LBL = { friend: 'Teman', me: 'Saya', shared: 'Bersama', mix: 'Campur' };
/** Keep the shared-bill lines in step with the receipt's products (edited names and prices, added or removed lines). */
function spSync(f) {
  const sp = f.split, old = sp.lines || [];
  sp.lines = f.items.map((it, ix) => ({ it, ix })).filter(({ it }) => it.name.trim() && it.amount > 0).map(({ it, ix }, i) => {
    const o = old[i] && old[i].amount === it.amount ? old[i] : {};
    return { ix, ...(f.perItem && it.cat ? { cat: it.cat, sub: it.sub } : {}), name: it.name.trim().replace(/\s*\(\d+\s*pcs\)$/i, ''), amount: it.amount, ...(it.qty ? { qty: it.qty } : {}), ...(it.unit ? { unit: it.unit } : {}), me: Math.min(o.me || 0, pcsOf(it)), pa: Math.min(o.pa || 0, pcsOf(it)), shared: !!o.shared, shMe: !!o.shMe, shPa: !!o.shPa, ...(o.n ? { n: o.n } : {}) };
  });
  return sp;
}
const newSplit = () => ({ n: 2, mode: 'prop', lines: [] });
function spTotal(c) { return c === 'st' ? S.struk.form.amount : TXS.total; }
function spOf(c) { return c === 'st' ? S.struk.form.split : TXS.sp; }
function spRedraw(c) {
  if (c === 'st') { const sc = $('cobody').scrollTop; rerenderMode(); $('cobody').scrollTop = sc; }
  else { sheetKey = 'sptx'; sSplitTx(TXS.id, true); }
}
function spHTML(sp, c) {
  const tot = spTotal(c), r = splitBill(sp.lines, tot, sp.n, sp.mode), linked = !!partner();
  const row = (l, i) => {
    const st = spState(l), q = pcsOf(l), u = unitPrice(l), mine = lineShare(l, 'me', sp.n), hers = lineShare(l, 'pa', sp.n);
    const lbl = st === 'pa' ? pName() : st === 'mix' ? (l.pa ? (l.me ? 'Campur' : `${pName()} ${l.pa}/${q}`) : `Saya ${l.me}/${q}`) : SP_LBL[st];
    let ctl = '';
    if (l.shared) ctl = `<div class="sp-ctl"><span>Dibagi</span><button data-a="spShN" data-c="${c}" data-i="${i}" data-d="-1" aria-label="Kurangi orang"><i data-lucide="minus"></i></button><b>${l.n || sp.n}</b><button data-a="spShN" data-c="${c}" data-i="${i}" data-d="1" aria-label="Tambah orang"><i data-lucide="plus"></i></button><span>orang</span>
        <button class="sp-who ${l.shMe ? 'on' : ''}" data-a="spShWho" data-c="${c}" data-i="${i}" data-w="me">${l.shMe ? '<i data-lucide="check"></i>' : ''}Saya</button>${linked ? `<button class="sp-who pa ${l.shPa ? 'on' : ''}" data-a="spShWho" data-c="${c}" data-i="${i}" data-w="pa">${l.shPa ? '<i data-lucide="check"></i>' : ''}${esc(pName())}</button>` : ''}</div>`;
    else if (q > 1 && st !== 'friend') ctl = `<div class="sp-ctl"><span>Saya</span><button data-a="spPcs" data-c="${c}" data-i="${i}" data-w="me" data-d="-1" aria-label="Kurangi"><i data-lucide="minus"></i></button><b>${l.me}</b><button data-a="spPcs" data-c="${c}" data-i="${i}" data-w="me" data-d="1" aria-label="Tambah"><i data-lucide="plus"></i></button>${linked ? `<span class="pa">${esc(pName())}</span><button data-a="spPcs" data-c="${c}" data-i="${i}" data-w="pa" data-d="-1" aria-label="Kurangi"><i data-lucide="minus"></i></button><b>${l.pa}</b><button data-a="spPcs" data-c="${c}" data-i="${i}" data-w="pa" data-d="1" aria-label="Tambah"><i data-lucide="plus"></i></button>` : ''}<span>dari ${q} pcs</span></div>`;
    return `<div class="sp-row own-${st}" style="--i:${Math.min(i, 12)}">
      <button class="sp-own" data-a="spOwn" data-c="${c}" data-i="${i}" aria-label="Ganti pemilik ${esc(l.name)}">${esc(lbl)}</button>
      <div class="sp-main"><b>${esc(l.name)}</b><small>${q > 1 ? `${q} × ${rp(Math.round(u))} = ` : ''}${rp(l.amount)}</small>${c === 'st' && S.struk.form.perItem && l.ix !== undefined ? icChip(S.struk.form.items[l.ix], l.ix, 'st') : ''}</div>
      <div class="sp-val">${mine ? `<b class="m">${rp(Math.round(mine))}</b>` : st === 'friend' ? '<b class="dim">–</b>' : ''}${hers ? `<small class="pa">${esc(pName())} ${rp(Math.round(hers))}</small>` : ''}</div>${ctl}</div>${c === 'st' && IC.pick === l.ix && l.ix !== undefined ? icPicker('st', l.ix) : ''}`;
  };
  return `<div class="sp-box">
    <div class="sp-people"><span><b>Berapa orang ikut?</b><small>untuk item yang dimakan atau dipakai bersama</small></span><div class="sp-step"><button data-a="spN" data-c="${c}" data-d="-1" aria-label="Kurangi"><i data-lucide="minus"></i></button><b>${sp.n}</b><button data-a="spN" data-c="${c}" data-d="1" aria-label="Tambah"><i data-lucide="plus"></i></button></div></div>
    <p class="sp-tip"><i data-lucide="pointer"></i>Ketuk label di kiri untuk mengganti pemilik: Teman → Saya${linked ? ` → ${esc(pName())}` : ''} → Bersama.</p>
    <div class="sp-list">${sp.lines.map(row).join('') || '<p class="form-note">Belum ada produk. Matikan Bayar bersama untuk menambah produk.</p>'}</div>
    ${r.extra ? `<div class="sp-x"><span>${r.extra > 0 ? 'Pajak, servis & biaya' : 'Diskon'} <b class="m">${r.extra > 0 ? '+' : '−'}${rp(Math.abs(r.extra))}</b></span><div class="sp-seg"><button class="${sp.mode === 'prop' ? 'on' : ''}" data-a="spMode" data-c="${c}" data-v="prop">Sebanding</button><button class="${sp.mode === 'equal' ? 'on' : ''}" data-a="spMode" data-c="${c}" data-v="equal">Rata</button></div></div>` : ''}
    <div class="sp-sum">
      <div class="me"><span>Bagian saya<small>dicatat sebagai pengeluaran Anda</small></span><b class="m">${rp(r.me)}</b></div>
      ${linked ? `<div class="pa"><span>${esc(pName())}<small>${r.pa ? 'dikirim ke Do it Dip-nya' : 'belum ada item'}</small></span><b class="m">${rp(r.pa)}</b></div>` : ''}
      <div class="fr"><span>Teman<small>tidak dicatat</small></span><b class="m">${rp(r.friends)}</b></div>
    </div>
    ${!linked && cloudOn() ? '<p class="form-note">Hubungkan akun pasangan di Lainnya → Pasangan agar bagiannya bisa dikirim langsung.</p>' : ''}</div>`;
}
function spSaveBtn(sp, total, action, extraAttr = '') {
  const r = splitBill(sp.lines, total, sp.n, sp.mode), send = r.pa && partner();
  return `<button class="primary" data-a="${action}" ${extraAttr} ${r.me || send ? '' : 'disabled'}><i data-lucide="${send ? 'send' : 'check'}"></i>${r.me ? `Simpan bagian saya ${rp(r.me)}` : 'Kirim saja'}${send ? ` & kirim ${rp(r.pa)}` : ''}</button>`;
}
function spPayload(base, r, total, n) {
  return { v: 1, kind: 'bill', note: base.note, store: base.store || '', date: base.date, cat: base.cat, sub: base.sub, amount: r.pa, items: r.paItems, total, n };
}
function saveSplitStruk(f, el) {
  const sp = spSync(f), r = splitBill(sp.lines, f.amount, sp.n, sp.mode);
  if (!r.me && !(r.pa && partner())) { toast('Tandai dulu item milik Anda'); return; }
  // the automatic title describes each person's own products ("Belanja Indomaret · 3 produk")
  const note = f.noteEdited ? (f.note || 'Belanja').trim() : receiptTitle(r.meItems, f.shop, f.cat) || 'Belanja', paNote = f.noteEdited ? note : receiptTitle(r.paItems, f.shop, f.cat) || note;
  if (f.perItem) icLearn(f.items);
  const meGroups = f.perItem ? groupByCat(r.meItems.map((x) => ({ ...x, cat: x.cat || f.cat, sub: x.sub || f.sub })), r.me) : [];
  if (r.me && meGroups.length > 1) markFresh(saveParts(meGroups, { date: f.date, wallet: f.wallet, shop: f.shop, split: { total: f.amount, n: sp.n } }));
  else if (r.me) { const g0 = meGroups[0], t = store.addTx({ date: f.date, type: 'out', cat: g0?.cat || f.cat, sub: g0?.sub || f.sub, amount: r.me, wallet: f.wallet, to: null, note, items: r.meItems.map(({ cat, sub, ...x }) => x), split: { total: f.amount, n: sp.n } }); markFresh([t]); }
  const sent = r.pa && partner() ? sendPart(spPayload({ note: paNote, store: f.shop, date: f.date, cat: f.cat, sub: f.sub }, r, f.amount, sp.n), el) : false;
  S.struk = { phase: 'idle' };
  if (r.me) celebrate(rp(r.me), 'out', el, `Bagian Anda ${rp(r.me)} tersimpan${sent ? ` · ${rp(r.pa)} dikirim ke ${pName()}` : ''}`);
  else { closeComposer(); refresh(); }
}
/* manual: split the amount equally */
function mSplitHTML(m) {
  const sp = m.sp || {}, amt = mAmt(m), n = sp.n || 2, share = Math.round(amt / n);
  return `<button class="sp-toggle ${sp.on ? 'on' : ''}" data-a="mSplit"><span class="ic"><i data-lucide="users"></i></span><span><b>Bagi rata</b><small>${sp.on ? `Bagian Anda ${rp(share)} dari ${rp(amt)}` : 'Bayar bersama: catat bagian Anda saja'}</small></span><span class="sw ${sp.on ? 'on' : ''}"><i></i></span></button>
  ${sp.on ? `<div class="sp-box sm"><div class="sp-people"><span><b>Dibagi berapa orang?</b></span><div class="sp-step"><button data-a="mSplitN" data-d="-1" aria-label="Kurangi"><i data-lucide="minus"></i></button><b>${n}</b><button data-a="mSplitN" data-d="1" aria-label="Tambah"><i data-lucide="plus"></i></button></div></div>
    ${partner() ? `<button class="sp-who pa ${sp.pa ? 'on' : ''}" data-a="mSplitPa">${sp.pa ? '<i data-lucide="check"></i>' : ''}Kirim 1 bagian (${rp(share)}) ke ${esc(pName())}</button>` : ''}</div>` : ''}`;
}
function saveSplitManual(m, amt, note, el, items) {
  const n = m.sp.n || 2, share = Math.round(amt / n);
  const t = store.addTx({ date: m.date, type: 'out', cat: m.cat, sub: m.sub, amount: share, wallet: m.wallet, to: null, note, split: { total: amt, n }, ...(items ? { items } : {}) }); markFresh([t]);
  const sent = m.sp.pa && partner() ? sendPart({ v: 1, kind: 'bill', note, store: '', date: m.date, cat: m.cat, sub: m.sub, amount: share, items: [], total: amt, n }, el) : false;
  const src = $('mamt'); S.m = null;
  celebrate(rp(share), 'out', src, `Bagian Anda ${rp(share)} dari ${rp(amt)}${sent ? ` · dikirim ke ${pName()}` : ''}`);
}
/* a transaction already saved in full: split it afterwards */
let TXS = null;
function sSplitTx(id, keep) {
  const t = TX().find((x) => x.id === id); if (!t) return;
  if (!keep || !TXS || TXS.id !== id) {
    const its = (t.items || []).filter((x) => x.amount > 0);
    const lines = its.length ? its.map((x) => ({ name: x.name, amount: x.amount, ...(x.qty ? { qty: x.qty } : {}), me: 0, pa: 0 }))
      : [{ name: t.note, amount: t.amount, me: 0, pa: 0, shared: true, shMe: true, shPa: !!partner() }];
    TXS = { id, total: t.amount, sp: { n: 2, mode: 'prop', lines } };
  }
  sheetKey = 'sptx';
  openSheet('Bagi tagihan', `<p class="confirm-text" style="margin-top:0"><b>${esc(t.note)}</b> · ${rp(t.amount)} · ${esc(dayLabel(t.date, T()))}. Setelah dibagi, yang tercatat sebagai pengeluaran Anda hanya bagian Anda.</p>${spHTML(TXS.sp, 'tx')}${spSaveBtn(TXS.sp, TXS.total, 'spTxSave')}`);
}
function saveSplitTx(el) {
  const t = TX().find((x) => x.id === TXS.id); if (!t) return;
  const sp = TXS.sp, r = splitBill(sp.lines, TXS.total, sp.n, sp.mode);
  if (!r.me) { toast('Tandai dulu bagian Anda'); return; }
  const its = (t.items || []).length ? { items: r.meItems } : {};
  const u = store.updateTx(t.id, { amount: r.me, split: { total: TXS.total, n: sp.n }, ...its }); if (u) markFresh([u]);
  const sent = r.pa && partner() ? sendPart(spPayload({ note: t.note, store: '', date: t.date, cat: t.cat, sub: t.sub }, r, TXS.total, sp.n), el) : false;
  closeSheet(); refresh(); toast(`Bagian Anda ${rp(r.me)} dari ${rp(TXS.total)}${sent ? ` · ${rp(r.pa)} dikirim ke ${pName()}` : ''}`);
}

/* ================= partner: linked account and inbox ================= */
const PT = { me: '', email: '', links: [], waiting: [], sent: [], err: '', ready: false, at: 0, shown: new Set(), invited: new Set() };
/** Queue a part of a bill for my partner and send it (kept on this device until the cloud has it). */
function sendPart(payload, el) {
  const p = partner(); if (!p) return false;
  store.setSetting('outbox', [...(store.data.settings.outbox || []), { id: 'o-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), to: p.id, payload }]);
  planeOut(el, `Terkirim ke ${esc(pName())} · ${rp(payload.amount || 0)}`); flushOutbox().then(() => partnerPoll(true));
  return true;
}
async function flushOutbox() {
  const box = store.data.settings.outbox || []; if (!box.length || !cloudOn() || !navigator.onLine) return;
  const left = [];
  for (const o of box) { try { await cloud.sendToPartner(o.to, store.data.settings.name || '', o.payload); } catch (e) { left.push(o); PT.err = cloud.cloudError(e); } }
  store.setSetting('outbox', left);
  if (left.length) toast(`${left.length} kiriman belum terkirim. Dicoba lagi nanti.`);
}
async function partnerPoll(force) {
  if (!cloudOn() || !navigator.onLine || !store.data.settings.onboarded) return;
  if (!force && Date.now() - PT.at < 20000) return;
  PT.at = Date.now();
  try {
    const { me, email, links } = await cloud.partnerLinks();
    PT.me = me; PT.email = email; PT.links = links; PT.err = '';
    const a = links.find((l) => l.status === 'active');
    const p = a ? (a.from_id === me ? { id: a.to_id, name: a.to_name || a.to_email.split('@')[0], email: a.to_email, link: a.id } : { id: a.from_id, name: a.from_name || a.from_email.split('@')[0], email: a.from_email, link: a.id }) : null;
    if (JSON.stringify(p) !== JSON.stringify(partner())) store.setSetting('partner', p);
    await flushOutbox();
    if (p) { const r = await cloud.inboxRows(); const done = new Set(store.data.settings.inboxDone || []); PT.waiting = r.waiting.filter((x) => !done.has(x.id)); PT.sent = r.sent; }
    else { PT.waiting = []; PT.sent = []; }
    PT.ready = true;
  } catch (e) { PT.err = cloud.cloudError(e); PT.ready = true; }
  ptRefreshBits();
  ptAttention();
}
function ptRefreshBits() {
  const slot = $('inboxSlot'); if (slot) { slot.innerHTML = inboxBtnHTML(); icons(); }
  const c = $('ptCard'); if (c) { c.innerHTML = ptInner(); icons(); foldSync('partner'); }
  if ($('layer').querySelector('.sheet[data-key="inbox"]')) sInbox();
}
const ptIdle = () => !$('layer').innerHTML && $('composer').hidden && $('onb').hidden && !(document.getElementById('lock') && !document.getElementById('lock').hidden) && !(document.body.classList.contains('desk') && !document.body.classList.contains('phone-open'));
/** New items or a new invitation: fly them in when nothing else is on screen. */
function ptAttention(n = 0) {
  const inv = PT.links.find((l) => l.status === 'pending' && l.from_id !== PT.me && !PT.invited.has(l.id));
  const fresh = PT.waiting.filter((x) => !PT.shown.has(x.id));
  if (!inv && !fresh.length) return;
  if (!ptIdle()) { if (n < 30) setTimeout(() => ptAttention(n + 1), 2000); return; }
  if (inv) { PT.invited.add(inv.id); inviteFx(inv, () => sInvite(inv)); return; }
  fresh.forEach((x) => PT.shown.add(x.id));
  planeIn(fresh[0], () => sInbox());
}
function inboxBtnHTML() {
  const n = PT.waiting.length; if (!n) return '';
  return `<button class="inbox-btn" data-a="inboxOpen" aria-label="${n} kiriman dari pasangan"><i data-lucide="mail"></i><span>${n}</span></button>`;
}
const initial = (s) => esc((s || '?').trim().charAt(0).toUpperCase());
function ptInner() {
  const head = (status, cls = '') => `<h4>Pasangan <span class="status ${cls}">${status}</span></h4>`;
  if (!cloudOn()) return `${head('Belum tersambung')}<p class="about" style="margin:0">Masuk ke Cadangan online dulu. Setelah itu Anda bisa terhubung dengan akun Do it Dip pasangan dan saling mengirim bagian dari struk bersama.</p>`;
  if (!PT.ready) { setTimeout(() => partnerPoll(true), 50); return `${head('Memuat…')}<p class="about" style="margin:0">Memeriksa sambungan…</p>`; }
  if (PT.err && !PT.links.length) return `${head('Gagal', 'bad')}<p class="about" style="margin:0 0 10px;color:var(--out)">${esc(PT.err)}</p><button class="btn2 wide" data-a="ptRefresh"><i data-lucide="refresh-cw"></i>Coba lagi</button>`;
  const p = partner(), me = store.data.settings.name || 'Saya';
  if (p) {
    const kind = (x) => (x.status === 'done' ? ['Diterima', 'good'] : x.status === 'declined' ? ['Ditolak', 'bad'] : ['Menunggu', 'warn']);
    return `${head('Terhubung', 'good')}
      <div class="pt-pair"><span class="pt-av">${initial(me)}</span><span class="pt-heart"><i data-lucide="heart"></i></span><span class="pt-av pa">${initial(p.name)}</span></div>
      <p class="about" style="margin:0 0 10px;text-align:center">Terhubung dengan <b>${esc(p.name)}</b> (${esc(p.email)}). Item miliknya di struk bersama bisa langsung dikirim ke Do it Dip-nya. Catatan lain tetap terpisah.</p>
      ${PT.sent.length ? `<div class="pt-sent">${PT.sent.slice(0, 5).map((x) => { const k = kind(x), pl = x.payload || {}; return `<div><i data-lucide="send"></i><span>${esc(pl.note || 'Kiriman')}<small>${esc(dayLabel(String(x.created_at).slice(0, 10), T()))}</small></span><b class="m">${rp(pl.amount || 0)}</b><em class="${k[1]}">${k[0]}</em></div>`; }).join('')}</div>` : ''}
      <div class="btn-row"><button class="btn2" data-a="inboxOpen" ${PT.waiting.length ? '' : 'disabled'}><i data-lucide="inbox"></i>Kiriman${PT.waiting.length ? ` (${PT.waiting.length})` : ''}</button><button class="btn2" data-a="ptRemove" data-id="${p.link}"><i data-lucide="x"></i>Putuskan</button></div>`;
  }
  const inn = PT.links.find((l) => l.status === 'pending' && l.from_id !== PT.me), out = PT.links.find((l) => l.status === 'pending' && l.from_id === PT.me);
  if (inn) return `${head('Undangan masuk', 'warn')}<p class="about" style="margin:0 0 10px"><b>${esc(inn.from_name || inn.from_email)}</b> (${esc(inn.from_email)}) mengajak menghubungkan Do it Dip.</p><div class="btn-row"><button class="btn2 primaryish" data-a="ptAccept" data-id="${inn.id}"><i data-lucide="heart"></i>Terima</button><button class="btn2" data-a="ptRemove" data-id="${inn.id}">Tolak</button></div>`;
  if (out) return `${head('Menunggu', 'warn')}<p class="about" style="margin:0 0 10px">Undangan terkirim ke <b>${esc(out.to_email)}</b>. Begitu pasangan membuka Do it Dip dan menerimanya, akun kalian terhubung.</p><div class="btn-row"><button class="btn2" data-a="ptRefresh"><i data-lucide="refresh-cw"></i>Periksa</button><button class="btn2" data-a="ptRemove" data-id="${out.id}">Batalkan</button></div>`;
  return `${head('Belum terhubung')}<p class="about" style="margin:0 0 10px">Hubungkan dengan akun Do it Dip pasangan. Bagian pasangan di struk bersama bisa langsung dikirim ke aplikasinya, dan pasangan tinggal menerimanya.</p>
    <div class="fee-in"><input class="field" id="ptEmail" type="email" inputmode="email" autocomplete="off" autocapitalize="none" placeholder="Email akun pasangan"><button class="btn2" data-a="ptInvite"><i data-lucide="user-plus"></i>Undang</button></div>`;
}
function sInvite(l) {
  sheetKey = 'ptinv';
  openSheet('Undangan', `<div class="pt-invite"><div class="pt-pair big"><span class="pt-av">${initial(l.from_name || l.from_email)}</span><span class="pt-heart"><i data-lucide="heart"></i></span><span class="pt-av pa">${initial(store.data.settings.name)}</span></div>
    <h2>${esc(l.from_name || l.from_email)} mengajak terhubung</h2>
    <p>Setelah terhubung, kalian bisa saling mengirim bagian dari struk bersama. Catatan keuangan lainnya tetap terpisah dan tidak saling terlihat.</p></div>
    <button class="primary" data-a="ptAccept" data-id="${l.id}"><i data-lucide="heart"></i>Terima</button><button class="btn2 wide" data-a="close">Nanti</button>`);
}
/* inbox: parts of bills sent by my partner */
let IBX = null;
function sInbox() {
  const r = PT.waiting[0];
  if (!r) { if ($('layer').querySelector('.sheet[data-key="inbox"]')) closeSheet(); return; }
  const p = r.payload || {};
  if (!IBX || IBX.id !== r.id) {
    const cat = CATS[p.cat] && !CATS[p.cat].hidden && !CATS[p.cat].inc ? p.cat : (kwHit(p.note || '')?.cat || OUTC()[0]);
    IBX = { id: r.id, cat, sub: CATS[cat].subs.includes(p.sub) ? p.sub : subsOrd(cat)[0], wallet: defaults().cash, gpick: null, gcat: null };
    const its = (Array.isArray(p.items) ? p.items : []).filter((x) => x && x.name && x.amount > 0);
    const withCat = its.map((x) => { const sb = fixSub(x.cat, x.sub); return { name: String(x.name), amount: Math.round(x.amount), ...(x.qty && x.qty !== 1 ? { qty: x.qty } : {}), ...(x.unit ? { unit: x.unit } : {}), ...(sb && catOk(x.cat, sb) ? { cat: x.cat, sub: sb } : { cat: IBX.cat, sub: IBX.sub }) }; });
    const g = its.some((x) => x.cat) ? groupByCat(withCat, Math.round(p.amount || 0)) : [];
    IBX.groups = g.length > 1 ? g : null;
  }
  const items = Array.isArray(p.items) ? p.items : [], from = r.from_name || pName();
  sheetKey = 'inbox';
  openSheet(PT.waiting.length > 1 ? `Kiriman (${PT.waiting.length})` : 'Kiriman', `<div class="ib-card" id="ibCard">
      <div class="ib-from"><span class="ib-av"><i data-lucide="send"></i></span><div><small>Dari</small><b>${esc(from)}</b></div><span class="ib-when">${esc(dayLabel(p.date || T(), T()))}</span></div>
      <div class="ib-amt m">${rp(p.amount || 0)}</div>
      <p class="ib-note">${esc(p.note || 'Bayar bersama')}${p.total ? ` · bagianmu dari ${rp(p.total)}${p.n ? `, ${p.n} orang` : ''}` : ''}</p>
      ${items.length ? `<div class="ib-items">${items.map((x) => `<div><span>${esc(x.name)}${x.qty > 1 ? ` <em>×${x.qty}</em>` : ''}</span><b class="m">${rp(x.amount || 0)}</b></div>`).join('')}</div>` : ''}</div>
    <span class="lab">Dibayar pakai</span><div class="hscroll">${WL().map((w) => `<button class="chip ${IBX.wallet === w.id ? 'on' : ''}" data-a="ibSet" data-k="wallet" data-v="${w.id}"><i data-lucide="${WALLET_ICON[w.group]}"></i>${esc(w.name)}</button>`).join('')}</div>
    ${IBX.groups ? `<span class="lab">Kategori per item <em class="lab-note">· saran dari ${esc(from)}, ketuk untuk mengganti</em></span>
      <div class="ib-groups">${IBX.groups.map((g, gi) => `<div class="ib-g" style="--c:${CATS[g.cat]?.c || '#94A3B8'}"><button class="chip cat sm ${IBX.gpick === gi ? 'on' : ''}" style="--c:${CATS[g.cat]?.c || '#94A3B8'}" data-a="ibG" data-g="${gi}"><i data-lucide="${CATS[g.cat]?.i || 'tag'}"></i>${esc(CATS[g.cat]?.n || g.cat)} · ${esc(g.sub)}<i data-lucide="chevron-down"></i></button><small>${esc(g.items.map((x) => x.name).join(', '))}</small><b class="m">${rp(g.amount)}</b></div>${IBX.gpick === gi ? `<div class="picker">${IBX.gcat ? `<button class="chip cat on" style="--c:${CATS[IBX.gcat].c}" data-a="ibGBack"><i data-lucide="chevron-left"></i>${esc(CATS[IBX.gcat].n)}</button>${subsOrd(IBX.gcat).map((x) => `<button class="chip" data-a="ibGSub" data-v="${esc(x)}">${esc(x)}</button>`).join('')}` : OUTC().map((k) => `<button class="chip cat" style="--c:${CATS[k].c}" data-a="ibGCat" data-v="${k}"><i data-lucide="${CATS[k].i}"></i>${esc(CATS[k].n)}</button>`).join('')}</div>` : ''}`).join('')}</div>`
    : `<span class="lab">Kategori</span><div class="hscroll">${OUTC().map((k) => `<button class="chip cat ${IBX.cat === k ? 'on' : ''}" style="--c:${CATS[k].c}" data-a="ibSet" data-k="cat" data-v="${k}"><i data-lucide="${CATS[k].i}"></i>${esc(CATS[k].n)}</button>`).join('')}</div>
    <div class="hscroll">${subsOrd(IBX.cat).map((x) => `<button class="chip ${IBX.sub === x ? 'on' : ''}" data-a="ibSet" data-k="sub" data-v="${esc(x)}">${esc(x)}</button>`).join('')}</div>`}
    <button class="primary" data-a="ibAccept"><i data-lucide="check"></i>Terima & catat ${rp(p.amount || 0)}</button>
    <button class="btn2 wide" data-a="ibDecline">Tolak</button>`);
}
function ibAnswer(status, el) {
  const r = PT.waiting[0]; if (!r) return;
  const p = r.payload || {}, from = r.from_name || pName();
  if (status === 'done') {
    const items = (Array.isArray(p.items) ? p.items : []).filter((x) => x && x.name && x.amount > 0).map((x) => ({ name: String(x.name), amount: Math.round(x.amount), ...(x.qty && x.qty !== 1 ? { qty: x.qty } : {}), ...(x.unit ? { unit: x.unit } : {}) }));
    const date = p.date && p.date <= T() ? p.date : T(), split = p.total ? { total: p.total, n: p.n || 2 } : null;
    if (IBX.groups) {
      // regroup: the partner may have moved two groups into the same category
      const merged = groupByCat(IBX.groups.flatMap((g) => g.items.map((x) => ({ ...x, cat: g.cat, sub: g.sub }))), Math.round(p.amount || 0));
      if (merged.length > 1) markFresh(saveParts(merged, { date, wallet: IBX.wallet, shop: p.store || '', ...(split ? { split } : {}), from }));
      else markFresh([store.addTx({ date, type: 'out', cat: merged[0].cat, sub: merged[0].sub, amount: Math.round(p.amount || 0), wallet: IBX.wallet, to: null, note: p.note || 'Bayar bersama', items, ...(split ? { split } : {}), from })]);
    } else {
      const t = store.addTx({ date, type: 'out', cat: IBX.cat, sub: IBX.sub, amount: Math.round(p.amount || 0), wallet: IBX.wallet, to: null, note: p.note || 'Bayar bersama', ...(items.length ? { items } : {}), ...(split ? { split } : {}), from });
      markFresh([t]);
    }
  }
  store.setSetting('inboxDone', [...(store.data.settings.inboxDone || []), r.id].slice(-200));
  cloud.answerInbox(r.id, status).catch(() => {});
  PT.waiting.shift(); IBX = null;
  const card = $('ibCard');
  if (status === 'done' && card) { const b = card.getBoundingClientRect(), a = app().getBoundingClientRect(); burst(b.left - a.left + b.width / 2, b.top - a.top + 40); }
  if (card && !reduced()) card.classList.add(status === 'done' ? 'ib-ok' : 'ib-no');
  setTimeout(() => { refresh(); ptRefreshBits(); if (PT.waiting.length) sInbox(); else closeSheet(); }, reduced() ? 0 : 420);
  toast(status === 'done' ? `Dicatat: ${rp(p.amount || 0)} dari ${from}` : 'Kiriman ditolak');
}
/* paper planes: short scenes over a sky (tap anywhere to skip) */
const PLANE_SVG = '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M62 32 L4 7 L19 32 Z" fill="#fff"/><path d="M62 32 L19 32 L4 57 Z" fill="#FBCFE8"/><path d="M62 32 L19 32 L27 42 Z" fill="#F472B6"/></svg>';
/** A sheet of paper that folds itself into the plane: the same three pieces move from sheet to wings. */
const foldAnim = (from, mid, to, dur) => `<animate attributeName="points" values="${from};${mid};${to}" keyTimes="0;.5;1" calcMode="spline" keySplines=".55 0 .35 1;.4 0 .2 1" dur="${dur}ms" begin="indefinite" fill="freeze"/>`;
const foldFill = (vals, dur) => `<animate attributeName="fill" values="${vals}" keyTimes="0;.5;1" dur="${dur}ms" begin="indefinite" fill="freeze"/>`;
function foldSVG(dur = 720) {
  return `<svg viewBox="0 0 64 64" aria-hidden="true" class="fold">
    <polygon points="10,6 54,6 54,58 10,58" fill="#fff"><animate attributeName="opacity" values="1;.7;0;0" keyTimes="0;.4;.7;1" dur="${dur}ms" begin="indefinite" fill="freeze"/></polygon>
    <polygon points="54,6 10,6 32,32" fill="#fff">${foldAnim('54,6 10,6 32,32', '58,18 8,9 26,32', '62,32 4,7 19,32', dur)}</polygon>
    <polygon points="54,58 32,32 10,58" fill="#fff">${foldAnim('54,58 32,32 10,58', '58,46 26,32 8,55', '62,32 19,32 4,57', dur)}${foldFill('#fff;#FDF2F8;#FBCFE8', dur)}</polygon>
    <polygon points="54,6 32,32 54,58" fill="#fff">${foldAnim('54,6 32,32 54,58', '60,26 24,32 44,46', '62,32 19,32 27,42', dur)}${foldFill('#fff;#FCE7F3;#F472B6', dur)}</polygon></svg>`;
}
const smooth = (x) => { const v = Math.max(0, Math.min(1, x)); return v * v * (3 - 2 * v); };
function bezPts(p0, p1, p2, p3, n = 28) {
  const o = [];
  for (let i = 0; i <= n; i++) { const t = i / n, u = 1 - t; o.push([u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0], u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1]]); }
  return o;
}
/** A full loop-the-loop starting and ending at the bottom of the circle: right, up, over the top, back down. */
function loopPts(cx, cy, r, n = 40) {
  return Array.from({ length: n + 1 }, (_, i) => [cx + r * Math.sin((i / n) * Math.PI * 2), cy + r * Math.cos((i / n) * Math.PI * 2)]);
}
/**
 * Fly `el` along the points and draw the trail in step. Speed follows `speed(k)` (k = share of the path flown) and
 * gravity: slower while climbing, faster while diving, so the loop feels real. The heading is smoothed and never
 * jumps, also through the top of the loop.
 */
function flyAlong(el, path, pts, o) {
  const n = pts.length, d = [0];
  for (let i = 1; i < n; i++) d.push(d[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const L = d[n - 1] || 1, sc = o.scale || (() => 1), speed = o.speed || (() => 1), g = o.gravity ?? 0.38;
  const raw = pts.map((_, i) => { const a = pts[Math.min(i + 2, n - 1)], b = pts[Math.max(i - 2, 0)]; return Math.atan2(a[1] - b[1], a[0] - b[0]) * 180 / Math.PI; });
  const ang = [raw[0]];
  for (let i = 1; i < n; i++) { let x = raw[i]; while (x - ang[i - 1] > 180) x -= 360; while (x - ang[i - 1] < -180) x += 360; ang.push(x); }
  const t = [0];
  for (let i = 1; i < n; i++) { const ds = d[i] - d[i - 1] || 0.001, dy = (pts[i][1] - pts[i - 1][1]) / ds; t.push(t[i - 1] + ds / Math.max(0.08, speed(d[i] / L) * (1 + g * dy))); }
  const T = t[n - 1] || 1, opt = { duration: o.duration, delay: o.delay || 0, easing: 'linear', fill: 'both' };
  el.animate(pts.map((p, i) => ({ transform: `translate(${p[0]}px,${p[1]}px) rotate(${ang[i]}deg) scale(${sc(d[i] / L)})`, offset: t[i] / T })), opt);
  if (path) {
    path.setAttribute('d', 'M' + pts.map((p) => p.map((v) => v.toFixed(1)).join(' ')).join(' L'));
    path.style.strokeDasharray = `${L}`;
    path.animate(pts.map((_, i) => ({ strokeDashoffset: L - d[i], offset: t[i] / T })), opt);
  }
}
function skyScene(kind, total, done) {
  const ph = app(), W = ph.clientWidth, H = ph.clientHeight;
  const sc = document.createElement('div'); sc.className = 'sky ' + kind; sc.style.setProperty('--total', total + 'ms');
  const stars = kind !== 'none' ? Array.from({ length: 28 }, () => `<i class="star" style="left:${(Math.random() * 100).toFixed(1)}%;top:${(Math.random() * 55).toFixed(1)}%;--d:${(Math.random() * 1.6).toFixed(2)}s;--s:${(1.5 + Math.random() * 2.5).toFixed(1)}px"></i>`).join('') : '';
  const clouds = [[18, 150, 7], [44, 110, 9], [70, 190, 6.5], [30, 80, 11]].map(([top, w, t], i) => `<i class="cloud" style="top:${top}%;--w:${w}px;--t:${t}s;--d:${-i * 1.7}s"></i>`).join('');
  sc.innerHTML = `<div class="sky-bg"></div>${stars}${clouds}<svg class="sky-trail" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><path/></svg><div class="sky-stage"></div><div class="sky-cap"></div><div class="sky-skip">Ketuk untuk lewati</div>`;
  ph.appendChild(sc);
  let over = false;
  const timers = [];
  const end = (instant) => {
    if (over) return; over = true; timers.forEach(clearTimeout);
    if (instant) { sc.remove(); done?.(); return; }
    sc.classList.add('bye'); setTimeout(() => { sc.remove(); done?.(); }, 480);
  };
  sc.addEventListener('click', (e) => { e.stopPropagation(); end(true); });
  const at = (ms, fn) => timers.push(setTimeout(() => { if (!over) fn(); }, ms));
  at(total - 480, () => end(false));
  return { sc, W, H, at, stage: sc.querySelector('.sky-stage'), trail: sc.querySelector('.sky-trail path'), cap: sc.querySelector('.sky-cap') };
}
const buzz = (p) => { try { navigator.vibrate?.(p); } catch { /* not supported */ } };
function sparkle(sc, x, y, n = 26, cols = ['#FDE68A', '#F9A8D4', '#fff', '#A5F3FC', '#C4B5FD']) {
  for (let i = 0; i < n; i++) {
    const s = document.createElement('i'), a = (i / n) * Math.PI * 2 + Math.random() * 0.4, r = 70 + Math.random() * 90;
    s.className = 'spark' + (i % 3 ? '' : ' star4');
    s.style.cssText = `left:${x}px;top:${y}px;--x:${Math.cos(a) * r}px;--y:${Math.sin(a) * r}px;background:${cols[i % cols.length]};animation-delay:${Math.random() * 120}ms`;
    sc.appendChild(s); setTimeout(() => s.remove(), 1400);
  }
}
/** Something from my partner arrives: night sky, the plane loops in and dives into an envelope that opens. */
function planeIn(row, done) {
  const p = row?.payload || {}, from = row?.from_name || pName();
  if (reduced()) { done(); return; }
  const T = 5000, s = skyScene('in', T, done), { W, H } = s, cx = W / 2, ey = H * 0.5;
  s.stage.innerHTML = `<div class="sky-plane">${PLANE_SVG}</div>
    <div class="sky-env" style="left:${cx}px;top:${ey}px"><div class="env-back"></div><div class="env-letter"><small>Kiriman</small><b class="m">${rp(p.amount || 0)}</b><span>dari ${esc(from)}</span></div><div class="env-front"></div><div class="env-flap"></div></div>`;
  const lx = W * 0.5, ly = H * 0.3, lr = Math.min(70, W * 0.17);
  const pts = [
    ...bezPts([-70, H * 0.12], [W * 0.3, H * 0.02], [W * 0.1, ly + 6], [lx, ly]),
    ...loopPts(lx, ly - lr, lr).slice(1),
    ...bezPts([lx, ly], [W * 0.85, ly + 6], [W * 0.8, ey - 40], [cx, ey - 8]).slice(1),
  ];
  flyAlong(s.stage.querySelector('.sky-plane'), s.trail, pts, { duration: 2900, delay: 350, speed: (k) => 1.25 - 0.25 * smooth(k / 0.2) - 0.72 * smooth((k - 0.78) / 0.22), scale: (k) => (k < 0.9 ? 0.75 + k * 0.4 : Math.max(0.05, 1.11 - (k - 0.9) * 10)) });
  s.cap.innerHTML = `<i data-lucide="send"></i>Kiriman dari <b>${esc(from)}</b> sedang terbang…`; icons();
  s.at(3250, () => { buzz([18, 40, 18]); s.sc.classList.add('opened'); s.cap.innerHTML = `<b>${esc(from)}</b> mengirim bagianmu`; });
  s.at(3650, () => { sparkle(s.sc, cx, ey - 30, 30); buzz(12); });
}
/** I send something: a sheet of paper folds into a plane, loops once and disappears into the sky. */
function planeOut(el, caption) {
  if (reduced()) return;
  const ph = app(), a = ph.getBoundingClientRect(), r = (el && el.getBoundingClientRect && el.getBoundingClientRect()) || { left: a.left + a.width / 2, top: a.top + a.height * 0.8, width: 0, height: 0 };
  const T = 3700, s = skyScene('out', T), { W, H } = s, x0 = Math.min(W - 40, Math.max(40, r.left - a.left + r.width / 2)), y0 = Math.min(H - 60, r.top - a.top + r.height / 2);
  s.stage.innerHTML = `<div class="sky-plane folding">${foldSVG(720)}</div>`;
  requestAnimationFrame(() => s.stage.querySelectorAll('animate').forEach((x) => x.beginElement?.()));
  const lx = W * 0.45, ly = Math.min(H * 0.45, y0 - 60), lr = Math.min(64, W * 0.16);
  const pts = [
    ...bezPts([x0, y0], [x0, y0 - 80], [W * 0.12, ly + 10], [lx, ly]),
    ...loopPts(lx, ly - lr, lr).slice(1),
    ...bezPts([lx, ly], [W * 0.75, ly + 4], [W * 0.82, H * 0.14], [W + 80, -90]).slice(1),
  ];
  flyAlong(s.stage.querySelector('.sky-plane'), s.trail, pts, { duration: 2400, delay: 820, speed: (k) => 0.16 + 0.84 * smooth(k / 0.24) + 0.7 * smooth((k - 0.72) / 0.28), scale: (k) => (k < 0.04 ? 1 + k * 2.5 : k < 0.72 ? 1.1 - (k - 0.04) * 0.15 : 1 - (k - 0.72) * 2.6) });
  s.at(760, () => buzz(14));
  s.at(2800, () => { s.sc.classList.add('sent'); s.cap.innerHTML = `<i data-lucide="check"></i>${caption || 'Terkirim'}`; icons(); sparkle(s.sc, W - 60, 70, 18, ['#fff', '#FDE68A', '#F9A8D4']); });
}
/** An invitation: two avatars glide together and a heart pops between them. */
function inviteFx(l, done) {
  if (reduced()) { done(); return; }
  const s = skyScene('inv', 2700, done), { W, H } = s, who = l.from_name || l.from_email;
  s.stage.innerHTML = `<div class="pinv-row" style="top:${H * 0.42}px"><span class="pt-av pinv-l">${initial(who)}</span><span class="pinv-heart"><i data-lucide="heart"></i></span><span class="pt-av pa pinv-r">${initial(store.data.settings.name)}</span></div>`;
  s.cap.innerHTML = `<b>${esc(who)}</b> mengajak terhubung`; icons();
  s.at(1000, () => { buzz([15, 60, 25]); sparkle(s.sc, W / 2, H * 0.42, 34, ['#F9A8D4', '#F472B6', '#fff', '#FDE68A']); });
}

/* ================= balance check ("Cocokkan saldo") ================= */
let R = null;
const rcLast = (id) => store.data.settings.recon?.[id] || null;
const rcSince = (id) => rcLast(id)?.at || 0;
const rcMoved = (id) => movedSince(store.data.txs, id, rcSince(id));
const sgn = (v) => (v < 0 ? '−' : '+') + rp(Math.abs(v));
/** Wallets with something new since their last check come first; quiet ones are confirmed together at the end. */
function rcPlan(only) {
  if (only) return { list: [only], rest: [] };
  const ws = [...WL(), ...BRK()].map((w) => w.id), moved = ws.filter((id) => !rcSince(id) || rcMoved(id) > 0);
  return { list: moved, rest: ws.filter((id) => !moved.includes(id)) };
}
function sRecon(opts = {}) {
  const p = rcPlan(opts.only), now = new Date();
  R = { weekly: !!opts.weekly, week: opts.week || null, only: opts.only || null, list: p.list, rest: p.rest, i: 0, step: opts.weekly ? 'intro' : p.list.length ? 'w' : 'rest', res: [], added: [], cause: null, real: null, at: now };
  sheetKey = 'recon'; openSheet(opts.only ? `Cocokkan ${W(opts.only).name}` : 'Cocokkan saldo', `<div id="rcBody" class="rc">${rcInner()}</div>`);
  rcAfter();
}
function rcDraw(anim) {
  const b = $('rcBody'); if (!b) return;
  b.innerHTML = rcInner(); icons(); b.parentElement.scrollTop = 0;
  if (anim && !reduced()) { b.classList.remove('rc-in'); void b.offsetWidth; b.classList.add('rc-in'); }
  rcAfter();
}
function rcAfter() {
  if (R.step === 'w') later(380, () => $('rcReal')?.focus());
  if (R.step === 'done' && !R.res.some((x) => x.kind === 'adj' || x.kind === 'skip')) later(350, () => { const c = document.querySelector('.rc-check'); if (c) { const r = c.getBoundingClientRect(), a = app().getBoundingClientRect(); burst(r.left - a.left + r.width / 2, r.top - a.top + r.height / 2); } });
}
function rcProg() {
  const n = R.list.length + (R.rest.length ? 1 : 0); if (n < 2) return '';
  const cur = R.step === 'rest' ? R.list.length : R.i;
  return `<div class="rc-prog">${Array.from({ length: n }, (_, j) => `<i class="${j < cur ? 'done' : j === cur ? 'now' : ''}"></i>`).join('')}</div>`;
}
const rcCauses = (gap) => gap < 0
  ? [{ k: 'x', l: 'Tidak tercatat', cat: 'selisih', sub: 'Tidak tercatat', i: 'scale' }, { k: 'adm', l: 'Biaya admin bulanan', cat: 'biaya', sub: 'Admin bulanan', i: 'receipt' }, { k: 'fee', l: 'Biaya lain', cat: 'biaya', sub: 'Biaya lain', i: 'landmark' }]
  : [{ k: 'x', l: 'Tidak tercatat', cat: 'selisih_in', sub: 'Tidak tercatat', i: 'scale' }, { k: 'bunga', l: 'Bunga', cat: 'masuk_lain', sub: 'Bunga', i: 'percent' }, { k: 'cb', l: 'Cashback', cat: 'masuk_lain', sub: 'Cashback', i: 'gift' }];
function rcInner() {
  const st = store.data.settings;
  if (R.step === 'intro') {
    const n = R.list.length, k = streak(st.reconWeeks || [], new Date());
    return `<div class="rc-intro"><div class="rc-orb"><i data-lucide="scale"></i></div>
      <h2>Minggu malam,<br>waktunya cocokkan saldo</h2>
      <p>${n ? `${n} dompet bergerak sejak terakhir dicocokkan.` : 'Tidak ada dompet yang bergerak sejak terakhir dicocokkan.'} Buka aplikasi bank & e-wallet, kira-kira ${Math.max(1, Math.ceil((n + 1) / 2))} menit.</p>
      ${n ? `<div class="rc-pills">${R.list.map((id, j) => `<span style="--c:${W(id).color};--i:${j}"><i></i>${esc(W(id).name)}</span>`).join('')}</div>` : ''}
      ${k ? `<div class="rc-streak"><i data-lucide="flame"></i>${k} minggu berturut-turut. Jangan putus!</div>` : ''}</div>
      <button class="primary" data-a="rcStart"><i data-lucide="play"></i>Mulai</button>
      <button class="btn2 wide" data-a="rcSkipWeek">Lewati minggu ini</button>`;
  }
  if (R.step === 'w') {
    const id = R.list[R.i], w = W(id), app2 = bal(id), last = rcLast(id), n = rcMoved(id);
    return `${rcProg()}
      <div class="rc-wcard" style="--c:${w.color}"><div class="rc-wtop"><span>${esc(w.group)}</span><i data-lucide="${WALLET_ICON[w.group]}"></i></div><b class="rc-wname">${esc(w.name)}</b>
        <small>Menurut Do it Dip</small><div class="rc-app m">${rp(app2)}</div>
        <small class="rc-meta">${last ? `${n} transaksi baru sejak dicocokkan ${dayLabel(dateOf(last.at), T()).toLowerCase()}` : 'Belum pernah dicocokkan'}</small></div>
      <button class="rc-same" data-a="rcSame"><span class="ck"><i data-lucide="check"></i></span><span><b>Sama</b><small>Di ${esc(w.name)} juga ${rp(app2)}</small></span></button>
      <div class="rc-or"><span>atau ketik saldo sebenarnya</span></div>
      <input class="field amt-field" id="rcReal" inputmode="numeric" placeholder="Rp0" autocomplete="off" aria-label="Saldo sebenarnya di ${esc(w.name)}">
      <div class="rc-live" id="rcLive"></div>
      <button class="primary" id="rcGo" data-a="rcCheck" disabled><i data-lucide="scale"></i>Bandingkan</button>
      <button class="rc-skip" data-a="rcSkipW">Lewati dompet ini</button>`;
  }
  if (R.step === 'gap') {
    const id = R.list[R.i], w = W(id), app2 = bal(id), gap = R.real - app2, causes = rcCauses(gap);
    if (!causes.some((c) => c.k === R.cause)) R.cause = 'x';
    const since = rcSince(id) || Date.now() - 14 * 864e5;
    const txs = sorted().filter((t) => (t.wallet === id || t.to === id) && Math.max(t.createdAt || 0, t.updatedAt || 0) > since).slice(0, 20);
    const row = (t) => { const into = t.type === 'in' || (t.type === 'tf' && t.to === id); return `<div class="rc-tx"><span>${esc(dayLabel(t.date, T()))}</span><b>${esc(t.note)}</b><em class="m ${into ? 'in' : 'out'}">${into ? '+' : '−'}${rp(t.amount)}</em></div>`; };
    return `${rcProg()}
      <div class="rc-gapbox ${gap < 0 ? 'neg' : 'pos'}" style="--c:${w.color}"><small>Selisih di ${esc(w.name)}</small><b class="m">${sgn(gap)}</b>
        <span>Catatan <em class="m">${rp(app2)}</em> · sebenarnya <em class="m">${rp(R.real)}</em></span>
        <p>${gap < 0 ? 'Uang sebenarnya lebih sedikit. Biasanya ada pengeluaran yang belum dicatat.' : 'Uang sebenarnya lebih banyak. Mungkin ada pemasukan, cashback, atau bunga yang belum dicatat.'}</p></div>
      <span class="lab">Ada yang lupa dicatat?</span>
      <div class="fee-in rc-add"><input class="field" id="rcNl" placeholder="${gap < 0 ? 'mis. parkir 2rb; kopi 18rb' : 'mis. cashback 5rb'}" autocomplete="off"><button class="btn2" data-a="rcAdd"><i data-lucide="plus"></i>Catat</button></div>
      <p class="form-note" style="margin-top:6px">Ditulis seperti biasa, otomatis dari ${esc(w.name)}. Selisihnya langsung berkurang.</p>
      ${R.added.length ? `<div class="rc-added">${R.added.map((t) => `<span><i data-lucide="check"></i>${esc(t.note)} <b class="m">${rp(t.amount)}</b></span>`).join('')}</div>` : ''}
      ${txs.length ? `<details class="rc-trace"><summary><i data-lucide="search"></i>Telusuri ${txs.length} transaksi ${esc(w.name)} ${rcSince(id) ? 'sejak terakhir cocok' : '2 minggu terakhir'}<i data-lucide="chevron-down"></i></summary><div class="rc-txs">${txs.map(row).join('')}</div></details>` : ''}
      <span class="lab">Kalau tidak ketemu, catat ${sgn(gap)} sebagai</span>
      <div class="hscroll">${causes.map((c) => `<button class="chip ${R.cause === c.k ? 'on' : ''}" data-a="rcCause" data-k="${c.k}"><i data-lucide="${c.i}"></i>${c.l}</button>`).join('')}</div>
      <p class="form-note">${R.cause === 'x' ? `Masuk kategori <b>Selisih saldo</b>: ikut total ${gap < 0 ? 'pengeluaran' : 'pemasukan'}, tapi tidak dihitung terboros dan tidak masuk anggaran.` : 'Dicatat sebagai transaksi biasa hari ini.'}</p>
      <button class="primary" data-a="rcAdjust"><i data-lucide="check"></i>Sesuaikan ${sgn(gap)}</button>
      <button class="rc-skip" data-a="rcSkipW">Lewati dompet ini</button>`;
  }
  if (R.step === 'rest') {
    return `${rcProg()}
      <div class="rc-intro rc-small"><div class="rc-orb sm"><i data-lucide="check-check"></i></div><h2>Dompet yang tenang</h2><p>Tidak ada transaksi baru sejak terakhir cocok, jadi saldonya biasanya masih sama.</p></div>
      <div class="card rc-rest">${R.rest.map((id) => `<div class="rc-rrow" style="--c:${W(id).color}"><i></i><span>${esc(W(id).name)}</span><b class="m">${rp(bal(id))}</b><button class="btn2" data-a="rcDiff" data-id="${id}">Beda</button></div>`).join('')}</div>
      <button class="primary" data-a="rcRestSame"><i data-lucide="check-check"></i>Semua sama</button>
      <button class="rc-skip" data-a="rcRestSkip">Lewati yang ini</button>`;
  }
  // done
  const ok = R.res.filter((x) => x.kind === 'same' || x.kind === 'found').length, adj = R.res.filter((x) => x.kind === 'adj'), sk = R.res.filter((x) => x.kind === 'skip').length;
  const found = R.res.filter((x) => x.kind === 'found').length, tot = adj.reduce((a, x) => a + x.gap, 0), k = streak(st.reconWeeks || [], new Date());
  const perfect = !adj.length && !sk;
  return `<div class="rc-done"><div class="rc-check ${perfect ? '' : 'soft'}"><svg viewBox="0 0 52 52"><circle cx="26" cy="26" r="24"/><path d="M15 27l7 7 15-16"/></svg></div>
    <h2>${perfect ? (ok > 1 ? 'Semua cocok!' : 'Cocok!') : 'Beres!'}</h2>
    <p>${perfect ? 'Catatan Do it Dip sama persis dengan saldo sebenarnya.' : sk && !ok && !adj.length ? 'Tidak apa-apa, bisa dicocokkan kapan saja dari tab Dompet.' : `Dompet yang dicocokkan sekarang sama dengan saldo sebenarnya.${sk ? ' Yang dilewati bisa dicocokkan kapan saja dari tab Dompet.' : ''}`}</p>
    <div class="rc-sum">${ok ? `<div><i data-lucide="check"></i><b>${ok}</b> cocok${found ? ` · ${found} setelah mencatat yang terlupa` : ''}</div>` : ''}${adj.length ? `<div><i data-lucide="scale"></i><b>${adj.length}</b> disesuaikan <em class="m">${sgn(tot)}</em></div>` : ''}${sk ? `<div><i data-lucide="skip-forward"></i><b>${sk}</b> dilewati</div>` : ''}</div>
    ${!R.only && k ? `<div class="rc-streak"><i data-lucide="flame"></i>${k} minggu berturut-turut</div>` : ''}</div>
    <button class="primary" data-a="close"><i data-lucide="check"></i>Selesai</button>
    <button class="btn2 wide" data-a="rcHistory"><i data-lucide="history"></i>Riwayat pencocokan</button>`;
}
const dateOf = (ms) => { const d = new Date(ms); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
function rcNext() {
  R.i++; R.real = null; R.added = []; R.cause = null;
  if (R.i < R.list.length) R.step = 'w';
  else if (R.rest.length) R.step = 'rest';
  else rcFinish();
  rcDraw(true);
}
function rcFinish() {
  R.step = 'done';
  if (!R.only) store.finishCheck(checkWeek(new Date()));
  refresh();
}
function rcRecord(kind, app2, real) {
  const id = R.list[R.i];
  store.logCheck(id, app2, real, kind);
  R.res.push({ id, kind, gap: real - app2 });
}
function rcLiveUpdate() {
  const el = $('rcReal'); if (!el || !R) return;
  const v = digitsOnly(el.value); el.value = v ? fmtN(v) : '';
  const id = R.list[R.i], app2 = bal(id), real = Number(v), live = $('rcLive'), go = $('rcGo');
  if (!v) { live.innerHTML = ''; live.className = 'rc-live'; go.disabled = true; go.innerHTML = '<i data-lucide="scale"></i>Bandingkan'; icons(); return; }
  const gap = real - app2; go.disabled = false;
  if (!gap) { live.className = 'rc-live ok'; live.innerHTML = '<i data-lucide="check"></i>Cocok!'; go.innerHTML = '<i data-lucide="check"></i>Cocok, lanjut'; }
  else { live.className = 'rc-live ' + (gap < 0 ? 'neg' : 'pos'); live.innerHTML = `Selisih <b class="m">${sgn(gap)}</b> · uang di ${esc(W(id).name)} lebih ${gap < 0 ? 'sedikit' : 'banyak'} dari catatan`; go.innerHTML = '<i data-lucide="search"></i>Cari selisihnya'; }
  icons();
}
function rcAdd() {
  const id = R.list[R.i], text = ($('rcNl')?.value || '').trim(); if (!text) return toast('Tulis transaksinya dulu');
  const items = parseText(text, { ...ctx(), defaults: { bank: id, cash: id } }).filter((p) => p.amount > 0);
  if (!items.length) return toast('Nominalnya belum terbaca');
  for (const p of items) {
    const t = store.addTx({ date: p.date, type: p.type, cat: p.type === 'tf' ? null : p.cat, sub: p.type === 'tf' ? null : p.sub, amount: p.amount, wallet: p.wallet, to: p.type === 'tf' ? p.to : null, note: p.type === 'tf' ? tfNote(p) : p.note });
    if (p.type === 'tf' && p.fee > 0) store.setFee(t.id, p.fee);
    R.added.push(t);
  }
  refresh();
  if (R.real - bal(id) === 0) { rcRecord('found', R.real, R.real); toast('Ketemu! Saldonya sekarang cocok'); rcNext(); return; }
  rcDraw(); toast(items.length > 1 ? `${items.length} transaksi dicatat` : `Dicatat: ${items[0].note || 'transaksi'}`);
}
function rcAdjust() {
  const id = R.list[R.i], w = W(id), app2 = bal(id), gap = R.real - app2, c = rcCauses(gap).find((x) => x.k === R.cause) || rcCauses(gap)[0];
  if (!gap) { rcRecord(R.added.length ? 'found' : 'same', app2, R.real); rcNext(); return; }
  store.addTx({ date: T(), type: gap < 0 ? 'out' : 'in', cat: c.cat, sub: c.sub, amount: Math.abs(gap), wallet: id, to: null, note: c.k === 'x' ? `Selisih saldo ${w.name}` : `${c.l} ${w.name}`, ...(c.k === 'x' ? { adj: true } : {}) });
  rcRecord('adj', app2, R.real); refresh(); rcNext();
}
function sRcHistory() {
  const g = logByMonth(store.data.settings.reconLog || []);
  const kind = (e) => e.kind === 'same' ? 'Cocok' : e.kind === 'found' ? 'Cocok setelah mencatat yang terlupa' : e.kind === 'fix' ? `Koreksi catatan: ${rp(e.app)} → ${rp(e.real)}` : `Disesuaikan ${sgn(e.gap)}`;
  sheetKey = 'rchist'; openSheet('Riwayat pencocokan', g.length ? g.map((m) => `<div class="sec-h"><h3>${monthName(m.mk)}</h3><small>${m.n}× · ${m.adjusted ? `selisih ${sgn(m.adjusted)}` : 'tanpa selisih'}</small></div>
    <div class="card rc-hist">${m.items.map((e) => `<div class="rc-hrow" style="--c:${W(e.wallet).color}"><i class="dot"></i><div><b>${esc(W(e.wallet).name)}</b><small>${esc(dayLabel(dateOf(e.at), T()))} · ${kind(e)}</small></div><em class="m">${rp(e.real)}</em></div>`).join('')}</div>`).join('')
    : '<div class="empty-card"><b>Belum ada pencocokan</b>Cocokkan saldo dompet dengan saldo di aplikasi bank & e-wallet. Hasilnya tercatat di sini.</div>');
}
/** The weekly offer: once per session, after the lock screen, when nothing else is open. */
function maybeOfferRecon() {
  if (S.rcOffered || !store.data.settings.onboarded) return;
  const key = reconDue(new Date(), store.data.settings); if (!key) return;
  if (document.body.classList.contains('desk') && !document.body.classList.contains('phone-open')) return; // the laptop shows its own banner
  const go = (n = 0) => {
    if (S.rcOffered || n > 40 || !reconDue(new Date(), store.data.settings)) return;
    if ((document.getElementById('lock') && !document.getElementById('lock').hidden) || $('layer').innerHTML || !$('composer').hidden || !$('onb').hidden) { setTimeout(() => go(n + 1), 1500); return; }
    S.rcOffered = true; sRecon({ weekly: true, week: key });
  };
  setTimeout(go, 1400);
}

/* ---- one subcategory: name, keywords, move, merge, delete ---- */
let SB = null;
const normWord = (v) => v.toLowerCase().replace(/[^a-z0-9&\- ]/g, ' ').replace(/\s+/g, ' ').trim();
const subName = (k, sb) => `${CATS[k].n} · ${sb}`;
function sbInner() {
  const { cat, sub } = SB, c = CATS[cat], u = store.subUse(cat, sub), w = store.subWords(cat, sub), only = c.subs.length < 2;
  const hist = Object.entries(histMap()).filter(([, h]) => h.cat === cat && h.sub === sub).sort((a, b) => b[1].n - a[1].n);
  const LIM = 24, bi = SB.all ? w.builtIn : w.builtIn.slice(0, LIM);
  const others = c.subs.filter((x) => x !== sub);
  const moveTo = (c.inc ? INC() : OUTC()).filter((k) => k !== cat);
  return `<div class="sb-head"><span class="ic" style="--c:${c.c}"><i data-lucide="${c.i}"></i></span><div><small>${esc(c.n)}</small><b>${esc(sub)}</b><small>${u.tx ? `${u.tx} transaksi` : 'Belum ada transaksi'}${u.rules ? ` · ${u.rules} jadwal berulang` : ''}</small></div></div>
    <span class="lab">Nama subkategori</span>
    <div class="sub-add"><input class="field" id="sbName" maxlength="24" value="${esc(sub)}" autocomplete="off"><button class="btn2" data-a="sbRename"><i data-lucide="check"></i>Ganti</button></div>
    <span class="lab">Kata kunci</span>
    <p class="form-note" style="margin-top:-2px">Kalimat yang memuat kata ini otomatis masuk ke sini. Kata yang Anda tambahkan menang atas kata bawaan.</p>
    <div class="kw sb-kw">${w.own.map((x) => `<button class="own" data-a="sbWordDel" data-w="${esc(x)}" style="--c:${c.c}" aria-label="Hapus kata ${esc(x)}">${esc(x)}<i data-lucide="x"></i></button>`).join('')}${bi.map((x) => `<button class="bi" data-a="sbWordDel" data-w="${esc(x)}" style="--c:${c.c}" aria-label="Hapus kata ${esc(x)}">${esc(x)}<i data-lucide="x"></i></button>`).join('')}${w.builtIn.length > LIM ? `<button class="more" data-a="sbAll" style="--c:${c.c}">${SB.all ? 'Ringkas' : `+${w.builtIn.length - LIM} lainnya`}</button>` : ''}${!w.own.length && !w.builtIn.length ? '<span class="about">Belum ada kata kunci.</span>' : ''}</div>
    <div class="sub-add" style="margin-top:10px"><input class="field" id="sbWord" maxlength="40" placeholder="mis. pempek, mie celor" autocomplete="off" autocapitalize="none"><button class="btn2" data-a="sbWordAdd"><i data-lucide="plus"></i>Tambah</button></div>
    ${hist.length ? `<p class="form-note sb-hist"><i data-lucide="history"></i>Dipelajari dari kebiasaan Anda: ${hist.slice(0, 12).map(([x, h]) => `<b>${esc(x)}</b> ${h.n}×`).join(', ')}</p>` : ''}
    <span class="lab">Pindahkan ke kategori lain</span>
    ${only ? '<p class="form-note">Ini satu-satunya subkategori di kategori ini, jadi tidak bisa dipindahkan.</p>' : `<div class="hscroll">${moveTo.map((k) => `<button class="chip cat" style="--c:${CATS[k].c}" data-a="sbMove" data-to="${k}"><i data-lucide="${CATS[k].i}"></i>${esc(CATS[k].n)}</button>`).join('')}</div>`}
    <span class="lab">${u.tx || u.rules ? 'Gabungkan ke subkategori lain' : 'Hapus'}</span>
    ${only ? '<p class="form-note">Kategori butuh minimal satu subkategori.</p>' : u.tx || u.rules ? `<p class="form-note" style="margin-top:-2px">Transaksi${u.rules ? ', jadwal berulang,' : ''} dan kata kuncinya pindah ke subkategori pilihan, lalu “${esc(sub)}” dihapus.</p><div class="hscroll">${others.map((x) => `<button class="chip" data-a="sbMerge" data-to="${esc(x)}"><i data-lucide="merge"></i>${esc(x)}</button>`).join('')}</div>` : '<button class="danger" data-a="sbDelete" style="margin-top:0">Hapus subkategori</button>'}
    <button class="btn2 wide" data-a="sbBack" style="margin-top:14px"><i data-lucide="${SB.from === 'cat' ? 'chevron-left' : 'check'}"></i>${SB.from === 'cat' ? `Kembali ke ${esc(c.n)}` : 'Selesai'}</button>`;
}
function sSub(cat, sub, from) {
  if (!CATS[cat] || !CATS[cat].subs.includes(sub)) return;
  SB = { cat, sub, from: from || SB?.from || 'co', all: false };
  sheetKey = 'sub'; openSheet('Atur subkategori', `<div id="sbBody">${sbInner()}</div>`);
}
function sbDraw() { const b = $('sbBody'); if (!b || !CATS[SB.cat]?.subs.includes(SB.sub)) return; const sc = b.parentElement.scrollTop; b.innerHTML = sbInner(); icons(); b.parentElement.scrollTop = sc; }
function sbAfter(msg) { afterCatChange(); if (msg) toast(msg); }
function sbRename() {
  const v = cleanName($('sbName')?.value || ''), { cat, sub } = SB;
  if (!v) return toast('Nama tidak boleh kosong');
  if (v === sub) return toast('Namanya masih sama');
  const clash = CATS[cat].subs.find((x) => x !== sub && x.toLowerCase() === v.toLowerCase());
  const go = (to) => { const n = store.moveSub(cat, sub, cat, to, CATS[cat].subs.indexOf(sub)); SB.sub = to; sSub(cat, to); sbAfter(clash ? `Digabung ke “${to}”${n ? ` · ${n} transaksi` : ''}` : `Diganti jadi “${to}”${n ? ` · ${n} transaksi ikut` : ''}`); };
  if (clash) return sConfirm('Gabungkan subkategori?', `“${esc(clash)}” sudah ada di ${esc(CATS[cat].n)}. Semua transaksi dan kata kunci “${esc(sub)}” akan masuk ke “${esc(clash)}”.`, 'Gabungkan', () => go(clash));
  go(v);
}
function sbWordAdd() {
  const raw = $('sbWord')?.value || '', words = raw.split(',').map(normWord).filter((x) => x.length >= 2);
  if (!words.length) return toast('Tulis kata kuncinya dulu');
  const moved = [];
  for (const x of words) { const was = store.addWord(x, SB.cat, SB.sub); if (was) moved.push(`“${x}” dipindah dari ${subName(was.cat, was.sub)}`); }
  sbDraw(); $('sbWord')?.focus(); syncHL(); refreshPreview();
  toast(moved.length ? moved.join(' · ') : words.length > 1 ? `${words.length} kata kunci ditambahkan` : `“${words[0]}” ditambahkan`);
}
function sbMove(to) {
  const { cat, sub } = SB, clash = CATS[to].subs.includes(sub);
  sConfirm(`Pindahkan ke ${CATS[to].n}?`, `“${esc(sub)}” beserta transaksi, jadwal berulang, dan kata kuncinya pindah ke <b>${esc(CATS[to].n)}</b>.${clash ? ` Di sana sudah ada “${esc(sub)}”, jadi keduanya digabung.` : ''}`, 'Pindahkan', () => {
    const n = store.moveSub(cat, sub, to, sub); SB.cat = to;
    sSub(to, sub);
    sbAfter(`Dipindah ke ${CATS[to].n}${n ? ` · ${n} transaksi` : ''}`);
  });
}
function sbMerge(to) {
  const { cat, sub } = SB, u = store.subUse(cat, sub);
  sConfirm(`Gabungkan ke “${to}”?`, `${u.tx} transaksi${u.rules ? `, ${u.rules} jadwal berulang,` : ''} dan kata kunci “${esc(sub)}” pindah ke “${esc(to)}”, lalu “${esc(sub)}” dihapus.`, 'Gabungkan', () => {
    store.moveSub(cat, sub, cat, to); sSub(cat, to); sbAfter(`Digabung ke “${to}”`);
  });
}
function sbDelete() {
  const { cat, sub } = SB;
  sConfirm('Hapus subkategori?', `“${esc(sub)}” belum dipakai transaksi mana pun. Kata kuncinya ikut ke “${esc(CATS[cat].subs.find((x) => x !== sub))}”.`, 'Hapus', () => {
    store.removeSub(cat, sub);
    if (SB.from === 'cat') sCatForm(cat, true); else closeSheet();
    sbAfter(`“${sub}” dihapus`);
  });
}

/* ---- "+ Sub baru" from a picker: add it and use it for the transaction being recorded ---- */
let SN = null;
function sSubNew(cat, where, i) {
  SN = { cat, where, i: Number(i) };
  sheetKey = 'subnew'; openSheet('Subkategori baru', `<p class="confirm-text" style="margin-top:0">Di kategori <b>${esc(CATS[cat].n)}</b>. Langsung dipakai untuk transaksi ini.</p>
    <span class="lab">Nama</span><input class="field" id="snName" maxlength="24" placeholder="mis. Sarapan, Skincare, Servis AC" autocomplete="off">
    <span class="lab">Kata kunci (opsional)</span><input class="field" id="snWords" maxlength="80" placeholder="pisahkan dengan koma: bubur, lontong" autocomplete="off" autocapitalize="none">
    <button class="primary" data-a="subNewSave"><i data-lucide="check"></i>Tambah & pakai</button>`);
  later(350, () => $('snName')?.focus());
}
function subNewSave() {
  const { cat, where, i } = SN, v = cleanName($('snName')?.value || '');
  if (!v) return toast('Tulis nama subkategori dulu');
  const sub = CATS[cat].subs.find((x) => x.toLowerCase() === v.toLowerCase()) || v;
  if (!CATS[cat].subs.includes(sub)) store.addSub(cat, sub);
  for (const x of ($('snWords')?.value || '').split(',').map(normWord).filter((w) => w.length >= 2)) store.addWord(x, cat, sub);
  closeSheet();
  if (where === 'pv') { S.nlCat = null; pvApply(i, cat, sub); }
  else if (where === 'm') { S.m.cat = cat; S.m.sub = sub; }
  else if (where === 'st' && S.struk?.form) { S.struk.form.cat = cat; S.struk.form.sub = sub; refreshNote(S.struk.form); }
  afterCatChange(); if (where !== 'pv') toast(`“${sub}” ditambahkan dan dipakai`);
}
/** Use a category for one line of the sentence box and remember its words for next time. */
function pvApply(i, cat, sub) {
  const p = nlItems()[i]; if (!p || !cat || !sub) return;
  S.nlOv[i] = { ...(S.nlOv[i] || {}), raw: p.raw, cat, sub }; S.nlPick = null; S.nlCat = null;
  const key = learnKey(p.note);
  if (key) {
    // a phrase replaces what was remembered for its single words ("sewa" alone was too broad)
    if (key.includes(' ')) for (const w of key.split(' ')) if (store.data.learned[w]) store.unlearn(w);
    store.learn(key, cat, sub); toast(`Diingat: “${key}” → ${CATS[cat].n} · ${sub}`);
  }
  refreshPreview(); syncHL();
}
function cfSave() {
  cfRead(); const pend = cleanName($('cfSub')?.value || ''); if (pend && !CF.subs.some((s) => s.toLowerCase() === pend.toLowerCase())) { if (CF.k) store.addSub(CF.k, pend); else CF.subs.push(pend); }
  if (CF.k && CATS[CF.k]) CF.subs = CATS[CF.k].subs.slice();
  const n = CF.n.trim().replace(/\s+/g, ' ');
  if (!n) return toast('Isi nama kategori dulu');
  if (Object.keys(CATS).some((k) => k !== CF.k && CATS[k].n.toLowerCase() === n.toLowerCase())) return toast('Nama kategori itu sudah dipakai');
  if (!CF.subs.length) CF.subs = ['Lainnya'];
  const e = { ...catEdits() }, base = CF.k ? BASE_CATS[CF.k] : null;
  if (base) {
    const x = {};
    if (n !== base.n) x.n = n; if (CF.c !== base.c) x.c = CF.c; if (CF.i !== base.i) x.i = CF.i;
    if (CF.subs.join('|') !== base.subs.join('|')) x.subs = CF.subs.slice();
    if (CF.hidden) x.hidden = true;
    if (Object.keys(x).length) e[CF.k] = x; else delete e[CF.k];
  } else e[CF.k || 'c-' + Date.now().toString(36)] = { custom: true, n, c: CF.c, i: CF.i, subs: CF.subs.slice(), ...(CF.inc ? { inc: true } : {}), ...(CF.hidden ? { hidden: true } : {}) };
  const made = CF.k ? null : Object.keys(e).find((k) => !CATS[k]);
  store.setCatEdits(e); catDone(); toast(CF.k ? 'Kategori disimpan' : `Kategori “${n}” dibuat`);
  // a category made while recording is used right away
  if (made && CAT_FROM === 'co') { const sub = CATS[made].subs[0];
    if (S.mode === 'manual') { S.m.cat = made; S.m.sub = sub; } else if (S.mode === 'struk' && S.struk?.form) { S.struk.form.cat = made; S.struk.form.sub = sub; } else if (S.nlPick !== null) { pvApply(S.nlPick, made, sub); }
    afterCatChange(); }
}

/* ---- goal sheets ---- */
let GF = null;
function gfInner() {
  return `<span class="lab">Nama target</span><input class="field" id="gfName" maxlength="28" value="${esc(GF.name)}" placeholder="mis. Dana darurat, Liburan Bali" autocomplete="off">
    <span class="lab">Ikon & warna</span><div class="hscroll">${GOAL_ICONS.map((i) => `<button class="chip ${GF.icon === i ? 'on' : ''}" data-a="gfIcon" data-v="${i}" aria-label="${i}"><i data-lucide="${i}"></i></button>`).join('')}</div>
    <div class="swatches">${GOAL_COLORS.map((c) => `<button class="${GF.color === c ? 'on' : ''}" style="--c:${c}" data-a="gfColor" data-v="${c}" aria-label="Warna ${c}"></button>`).join('')}</div>
    <span class="lab">Jumlah yang dituju</span><input class="field" id="gfTarget" inputmode="numeric" value="${GF.target ? fmtN(GF.target) : ''}" placeholder="0" autocomplete="off">
    ${GF.hint ? `<p class="form-note" style="margin-top:-4px">${GF.hint}</p>` : ''}
    <span class="lab">Tenggat (opsional)</span><input class="field" type="date" id="gfDeadline" value="${GF.deadline}" min="${T()}">
    <button class="primary" data-a="gfSave"><i data-lucide="check"></i>${GF.id ? 'Simpan' : 'Buat target'}</button>
    ${GF.id ? '<button class="danger" data-a="gfDelete">Hapus target</button>' : ''}`;
}
function gfDraw() { const b = $('gfBody'); if (!b) return; b.innerHTML = gfInner(); icons(); }
function sGoalForm(id) {
  const g = id ? store.data.goals.find((x) => x.id === id) : null;
  // suggest an emergency fund of 6 months of average spending (last 3 full months)
  const mk = T().slice(0, 7), avg = [1, 2, 3].map((i) => stats(TX(), addMonths(mk, -i)).out).reduce((s, v) => s + v, 0) / 3;
  GF = g ? { id: g.id, name: g.name, icon: g.icon, color: g.color, target: g.target, deadline: g.deadline, hint: '' }
    : { id: null, name: '', icon: 'piggy-bank', color: GOAL_COLORS[store.data.goals.length % GOAL_COLORS.length], target: 0, deadline: '', hint: avg > 0 ? `Patokan dana darurat: 6× pengeluaran rata-rata (${short(avg)}/bulan) ≈ <b>${short(Math.round(avg * 6 / 100000) * 100000)}</b>.` : '' };
  openSheet(g ? 'Ubah target' : 'Target tabungan baru', `<div id="gfBody">${gfInner()}</div>`);
  if (!g) later(350, () => $('gfName')?.focus());
}
function sGoal(id) {
  const g = store.data.goals.find((x) => x.id === id); if (!g) return;
  const p = goalPct(g), need = monthlyNeed(g, T()), eta = etaMonths(g, T()), left = goalLeft(g);
  const log = g.log.slice().reverse().slice(0, 8);
  sheetKey = 'goal:' + id;
  openSheet(g.name, `<div class="det-top">${ring(p, g.color, 120, 11, `<i data-lucide="${g.icon}"></i><b class="gpct">${pct(p)}</b>`)}<div class="a">${money(goalSaved(g))}</div><p>dari ${money(g.target)}</p></div>
    <div class="card" style="padding:4px 14px">
      <div class="kv" style="border-top:0"><span>Kurang</span><b>${money(left)}</b></div>
      ${g.deadline ? `<div class="kv"><span>Tenggat</span><b>${longDate(g.deadline)}</b></div>` : ''}
      ${need ? `<div class="kv"><span>Perlu disisihkan</span><b>${money(need)}/bulan</b></div>` : ''}
      ${left && eta ? `<div class="kv"><span>Dengan laju 3 bulan terakhir</span><b>tercapai ±${eta} bulan lagi</b></div>` : ''}
      <div class="kv"><span>Saldo bebas (belum disisihkan)</span><b>${money(freeCash())}</b></div></div>
    <span class="lab">Nominal</span><input class="field" id="gAmt" inputmode="numeric" placeholder="${need ? fmtN(need) : '0'}" autocomplete="off">
    <div class="btn-row"><button class="btn2" data-a="gTake" data-id="${g.id}"><i data-lucide="arrow-up-right"></i>Ambil</button><button class="btn2 go" data-a="gPut" data-id="${g.id}"><i data-lucide="piggy-bank"></i>Sisihkan</button></div>
    <p class="form-note">Menyisihkan tidak memindahkan uang antar dompet, hanya menandai bagian saldo yang sudah punya tujuan.</p>
    ${log.length ? `<div class="sec-h"><h3>Riwayat</h3></div><div class="list">${log.map((e) => `<div class="tx"><span class="ic" style="--c:${e.amount > 0 ? g.color : '#94A3B8'}"><i data-lucide="${e.amount > 0 ? 'arrow-down-left' : 'arrow-up-right'}"></i></span><span class="tx-main"><b>${e.amount > 0 ? 'Disisihkan' : 'Diambil'}</b><small>${dayLabel(e.date, T())}</small></span><span class="amt ${e.amount > 0 ? 'in' : 'out'}">${e.amount > 0 ? '+' : '−'}${money(Math.abs(e.amount))}</span></div>`).join('')}</div>` : ''}
    <button class="btn2 wide" data-a="goalEdit" data-id="${g.id}" style="margin-top:12px"><i data-lucide="pencil"></i>Ubah target</button>`);
}
function goalMove(id, sign) {
  const g = store.data.goals.find((x) => x.id === id); if (!g) return;
  const raw = Number(digitsOnly($('gAmt')?.value || '')) || (sign > 0 ? monthlyNeed(g, T()) : 0);
  if (!raw) { toast('Isi nominalnya dulu'); $('gAmt')?.focus(); return; }
  if (sign > 0 && raw > freeCash()) { toast(`Melebihi saldo bebas (${rp(freeCash())})`); return; }
  if (sign < 0 && raw > goalSaved(g)) { toast(`Maksimal ${rp(goalSaved(g))}`); return; }
  const was = goalLeft(g);
  store.saveGoal({ ...g, log: [...g.log, { date: T(), amount: sign * raw }] });
  const ng = store.data.goals.find((x) => x.id === id);
  if (sign > 0 && was > 0 && goalLeft(ng) === 0) { closeSheet(); refresh(); toast(`Target ${g.name} tercapai! 🎉`); if (!reduced()) burst(app().clientWidth / 2, app().clientHeight / 3); return; }
  sGoal(id); refresh(); toast(sign > 0 ? `${rp(raw)} disisihkan untuk ${g.name}` : `${rp(raw)} diambil dari ${g.name}`);
}

/* ---- debt sheets ---- */
let DF = null;
function dfInner() {
  const isNew = !DF.id, u = DF.kind === 'utang';
  return `${isNew ? `<div class="seg" id="dfKind" style="margin-bottom:12px"><span class="pill"></span><button class="${u ? 'on' : ''}" data-a="dfKind" data-v="utang">Saya berutang</button><button class="${u ? '' : 'on'}" data-a="dfKind" data-v="piutang">Orang berutang</button></div>` : ''}
    <span class="lab">${u ? 'Berutang ke' : 'Siapa yang berutang'}</span><input class="field" id="dfName" maxlength="28" value="${esc(DF.name)}" placeholder="${u ? 'mis. Budi, Kredit motor, SPayLater' : 'mis. Andi'}" autocomplete="off">
    <span class="lab">Jumlah ${u ? 'utang' : 'piutang'}</span><input class="field" id="dfAmt" inputmode="numeric" value="${DF.amount ? fmtN(DF.amount) : ''}" placeholder="0" autocomplete="off">
    ${isNew ? `<span class="lab">${u ? 'Uangnya masuk ke' : 'Uangnya keluar dari'}</span><div class="hscroll">${WL().map((w) => `<button class="chip ${DF.wallet === w.id ? 'on' : ''}" data-a="dfWallet" data-v="${w.id}"><i data-lucide="${WALLET_ICON[w.group]}"></i>${esc(w.name)}</button>`).join('')}<button class="chip ${DF.wallet ? '' : 'on'}" data-a="dfWallet" data-v=""><i data-lucide="x"></i>${u ? 'Tidak ada (kredit/paylater)' : 'Tidak ada (jasa/barang)'}</button></div>
    <p class="form-note" style="margin-top:-4px">${DF.wallet ? (u ? 'Saldo dompet bertambah, tapi tidak dihitung sebagai pemasukan. Pembayarannya juga tidak dihitung pengeluaran (belanjanya sudah tercatat sendiri).' : 'Saldo dompet berkurang, tapi tidak dihitung sebagai pengeluaran. Uang yang kembali juga tidak dihitung pemasukan.') : (u ? 'Tidak ada uang yang masuk (misalnya beli motor secara kredit), jadi setiap cicilan dihitung sebagai pengeluaran Tagihan · Cicilan.' : 'Tidak ada uang yang keluar (misalnya jasa yang belum dibayar), jadi saat dibayar dihitung sebagai pemasukan.')}</p>
    <span class="lab">Tanggal</span><input class="field" type="date" id="dfDate" value="${DF.date}" max="${T()}">` : ''}
    <span class="lab">Cicilan per bulan (opsional)</span><input class="field" id="dfMonthly" inputmode="numeric" value="${DF.monthly ? fmtN(DF.monthly) : ''}" placeholder="0" autocomplete="off">
    <span class="lab">Jatuh tempo (opsional)</span><input class="field" type="date" id="dfDue" value="${DF.due}">
    <input class="note-in" id="dfNote" placeholder="Catatan (opsional)" value="${esc(DF.note)}" autocomplete="off">
    <button class="primary" data-a="dfSave"><i data-lucide="check"></i>${isNew ? 'Simpan' : 'Simpan perubahan'}</button>
    ${isNew ? '' : '<button class="danger" data-a="dfDelete">Hapus catatan ini</button>'}`;
}
function dfDraw() { const b = $('dfBody'); if (!b) return; b.innerHTML = dfInner(); icons(); placePill($('dfKind')); }
function dfRead() {
  DF.name = ($('dfName')?.value || '').trim(); DF.amount = Number(digitsOnly($('dfAmt')?.value || '')) || 0;
  DF.monthly = Number(digitsOnly($('dfMonthly')?.value || '')) || 0; DF.due = $('dfDue')?.value || ''; DF.note = ($('dfNote')?.value || '').trim();
  if ($('dfDate')?.value) DF.date = $('dfDate').value > T() ? T() : $('dfDate').value;
}
function sDebtForm(id) {
  const d = id ? store.data.debts.find((x) => x.id === id) : null;
  DF = d ? { ...d } : { id: null, kind: 'utang', name: '', amount: 0, date: T(), due: '', monthly: 0, wallet: defaults().bank, note: '' };
  openSheet(d ? 'Ubah catatan' : 'Utang atau piutang', `<div id="dfBody">${dfInner()}</div>`);
  later(60, () => placePill($('dfKind'))); if (!d) later(350, () => $('dfName')?.focus());
}
let PF = null; // payment form
function sDebt(id) {
  const d = store.data.debts.find((x) => x.id === id); if (!d) return;
  const left = debtLeft(d, TX()), paid = debtPaid(d, TX()), u = d.kind === 'utang', list = sorted(TX().filter((t) => t.debt === d.id));
  PF = { id, wallet: PF?.id === id ? PF.wallet : ixHasW(d.wallet) ? d.wallet : defaults().bank };
  const sug = Math.min(d.monthly || left, left);
  sheetKey = 'debt:' + id;
  openSheet(debtLabel(d).replace(/^(Utang|Piutang) ke /, u ? 'Utang ke ' : 'Piutang: '), `<div class="det-top"><span class="ic" style="--c:${DEBT_C[d.kind]}"><i data-lucide="${u ? 'hand-coins' : 'handshake'}"></i></span>
      <div class="a" style="color:${left ? (u ? 'var(--out)' : 'var(--in)') : 'var(--ink)'}">${left ? money(left) : 'Lunas'}</div><p>${left ? (u ? 'sisa yang harus dibayar' : 'belum dikembalikan') : `${u ? 'sudah dibayar' : 'sudah kembali'} semua`}</p>
      <span class="dbar big"><i style="width:${d.amount ? Math.round((paid / d.amount) * 100) : 100}%;background:${DEBT_C[d.kind]}"></i></span></div>
    <div class="card" style="padding:4px 14px">
      <div class="kv" style="border-top:0"><span>Jumlah awal</span><b>${money(d.amount)}</b></div>
      <div class="kv"><span>${u ? 'Sudah dibayar' : 'Sudah kembali'}</span><b>${money(paid)}</b></div>
      <div class="kv"><span>Mulai</span><b>${longDate(d.date)}</b></div>
      ${d.due ? `<div class="kv"><span>Jatuh tempo</span><b>${longDate(d.due)}</b></div>` : ''}
      ${d.monthly ? `<div class="kv"><span>Cicilan</span><b>${money(d.monthly)}/bulan${left ? ` · ±${Math.ceil(left / d.monthly)} bulan lagi` : ''}</b></div>` : ''}
      <div class="kv"><span>Uang</span><b>${d.wallet ? `${u ? 'masuk ke' : 'keluar dari'} ${esc(W(d.wallet).name)}` : (u ? 'kredit, cicilan = pengeluaran' : 'jasa/barang, pembayaran = pemasukan')}</b></div>
      ${d.note ? `<div class="kv"><span>Catatan</span><b>${esc(d.note)}</b></div>` : ''}</div>
    ${left ? `<span class="lab">${u ? 'Bayar' : 'Terima'} sekarang</span><input class="field" id="pfAmt" inputmode="numeric" value="${fmtN(sug)}" autocomplete="off">
    <span class="lab">${u ? 'Dibayar dari' : 'Masuk ke'}</span><div class="hscroll">${WL().map((w) => `<button class="chip ${PF.wallet === w.id ? 'on' : ''}" data-a="pfWallet" data-v="${w.id}"><i data-lucide="${WALLET_ICON[w.group]}"></i>${esc(w.name)}</button>`).join('')}</div>
    <input class="field" type="date" id="pfDate" value="${T()}" max="${T()}" aria-label="Tanggal">
    <button class="primary" data-a="pfSave" data-id="${d.id}"><i data-lucide="check"></i>${u ? 'Catat pembayaran' : 'Catat uang kembali'}</button>` : ''}
    ${list.length ? `<div class="sec-h"><h3>Riwayat</h3><small>${list.length} transaksi</small></div>${grouped(list)}` : ''}
    <div class="btn-row" style="margin-top:12px"><button class="btn2" data-a="debtEdit" data-id="${d.id}"><i data-lucide="pencil"></i>Ubah</button></div>`);
}

/* ================= budgets ================= */
const BUDGETS = () => (isPersonal() ? store.data.settings.budgets : store.data.settings.bookBudgets?.[BK()]) || {};
function saveBudgets(b) { if (isPersonal()) store.setSetting('budgets', b); else store.setSetting('bookBudgets', { ...(store.data.settings.bookBudgets || {}), [BK()]: b }); }
const hasBudgets = () => Object.values(BUDGETS()).some((v) => v > 0);
/** Average spending per category over the last 3 full months (only months with data). */
function lastMonthsByCat() {
  const mk = T().slice(0, 7);
  return [1, 2, 3].map((i) => stats(TX(), addMonths(mk, -i)).byCat).filter((m) => Object.keys(m).length);
}
function bdBar(l) { return `<span class="bd-bar lv${l.level}"><i style="width:${Math.min(100, l.used * 100).toFixed(1)}%"></i>${l.pace > 0 && l.pace < 1 ? `<em style="left:${(l.pace * 100).toFixed(1)}%"></em>` : ''}</span>`; }
function budgetCardHTML(mk, st) {
  if (!hasBudgets()) return `<button class="card row-card" data-a="budget"><span class="ic" style="--c:#F0A010"><i data-lucide="target"></i></span><span><b>Anggaran</b><small>Belum diatur · batasi pengeluaran per kategori</small></span><i data-lucide="chevron-right"></i></button>`;
  const s = budgetSummary(BUDGETS(), st.byCat, mk, T()), cur = isCurMonth(mk), tot = { level: levelOf(s.spent, s.limit), used: s.used, pace: s.pace };
  return `<div class="card"><h4>Anggaran <button class="h-link" data-a="budget">Atur</button></h4>
    <div class="bd-total"><div><small>${s.left >= 0 ? (cur ? 'Sisa bulan ini' : 'Tersisa') : 'Lewat anggaran'}</small><b class="${s.left < 0 ? 'neg' : ''}">${money(Math.abs(s.left))}</b></div>
      <small>${money(s.spent)} dari ${money(s.limit)}${cur && s.perDay ? `<br>±${short(s.perDay)}/hari sampai akhir bulan` : ''}</small></div>
    ${bdBar(tot)}
    <div class="bd-list">${s.lines.map((l) => { const c = CATS[l.cat]; return `<button class="bd-row" data-a="drill" data-cat="${l.cat}"><span class="ic" style="--c:${c.c}"><i data-lucide="${c.i}"></i></span><span class="bd-main"><span class="bd-top"><b>${c.n}</b><span class="${l.level === 2 ? 'neg' : ''}">${l.left >= 0 ? `sisa ${short(l.left)}` : `lewat ${short(-l.left)}`}</span></span>${bdBar(l)}<small>${short(l.spent)} dari ${short(l.limit)}${cur && l.ahead && l.level < 2 ? ' · lebih cepat dari jadwal' : ''}</small></span></button>`; }).join('')}</div>
    ${cur ? '<p class="form-note" style="margin:10px 0 0">Garis tipis di batang = posisi hari ini dalam bulan. Batang yang melewatinya berarti belanja lebih cepat dari jadwal.</p>' : ''}</div>`;
}
function budgetMiniHTML() {
  if (!hasBudgets()) return '';
  const mk = T().slice(0, 7), s = budgetSummary(BUDGETS(), stats(TX(), mk).byCat, mk, T());
  const hot = s.lines.filter((l) => l.level > 0), tot = { level: levelOf(s.spent, s.limit), used: s.used, pace: s.pace };
  return `<button class="card bd-mini st" style="--i:3" data-a="tab" data-t="1"><span class="bd-top"><small>Anggaran ${BLN[Number(mk.slice(5)) - 1]}</small><small>${hot.length ? `${hot.length} kategori ${hot.some((l) => l.level === 2) ? 'perlu perhatian' : 'hampir habis'}` : 'semua aman'}</small></span>
    <span class="bd-top"><b class="${s.left < 0 ? 'neg' : ''}">${s.left >= 0 ? 'Sisa ' : 'Lewat '}${money(Math.abs(s.left))}</b>${s.perDay ? `<small>±${short(s.perDay)}/hari</small>` : ''}</span>${bdBar(tot)}</button>`;
}
let BF = null;
function bfTotal() {
  const tot = Object.values(BF).reduce((s, v) => s + (v || 0), 0), months = lastMonthsByCat().length, mk = T().slice(0, 7);
  const inc = [1, 2, 3].map((i) => stats(TX(), addMonths(mk, -i)).inc).filter((v) => v > 0), avgInc = inc.length ? inc.reduce((a, b) => a + b, 0) / inc.length : 0;
  return `Total <b>${rp(tot)}</b>/bulan${avgInc ? ` · ${pct(tot / avgInc)} dari pemasukan rata-rata (${short(avgInc)})` : ''}${avgInc && tot > avgInc ? ' — melebihi pemasukan' : ''}${!months ? '' : ''}`;
}
function sBudget() {
  BF = { ...BUDGETS() };
  const hist = lastMonthsByCat(), avg = suggestBudgets(hist);
  openSheet('Anggaran bulanan', `<p class="confirm-text" style="margin-bottom:10px">Batas pengeluaran per kategori setiap bulan. Kosongkan kategori yang tidak ingin dibatasi.</p>
    ${hist.length ? `<button class="btn2 wide" data-a="bfSuggest" style="margin:0 0 12px"><i data-lucide="sparkles"></i>Isi dari rata-rata ${hist.length} bulan terakhir</button>` : ''}
    <div class="bf-list">${OUTC().map((k) => `<label class="bf-row"><span class="ic" style="--c:${CATS[k].c}"><i data-lucide="${CATS[k].i}"></i></span><span class="tx-main"><b>${CATS[k].n}</b><small>${avg[k] ? `rata-rata ±${short(avg[k])}` : 'belum ada riwayat'}</small></span><input class="field bf-in" id="bf-${k}" inputmode="numeric" placeholder="—" value="${BF[k] ? fmtN(BF[k]) : ''}" autocomplete="off"></label>`).join('')}</div>
    <p class="form-note" id="bfTotal">${bfTotal()}</p>
    <button class="primary" data-a="bfSave"><i data-lucide="check"></i>Simpan anggaran</button>`);
}
/** Tell the user once when a category passes 80% or its limit this month. */
function checkBudgets(announce = true) {
  const mk = T().slice(0, 7), s = budgetSummary(BUDGETS(), stats(TX(), mk).byCat, mk, T());
  const fresh = !S.bSeen || S.bSeenMk !== mk;
  const al = announce && !fresh ? newAlerts(S.bSeen, s.lines) : [];
  S.bSeen = Object.fromEntries(s.lines.map((l) => [l.cat, l.level])); S.bSeenMk = mk;
  if (al.length) { const l = al[0], n = CATS[l.cat].n; S.bNote = l.level === 2 ? `${n} lewat anggaran ${rp(-l.left)}` : `${n} sudah ${pct(l.used)} dari anggaran · sisa ${rp(l.left)}`; clearTimeout(S.bNoteT); S.bNoteT = setTimeout(flushBudgetNote, 3200); }
}
/** The budget warning waits for the save confirmation toast instead of being covered by it. */
function flushBudgetNote() {
  if (!S.bNote) return; const m = S.bNote; S.bNote = null; toast(m);
}

/* ================= investments ================= */
const ASSETS = () => store.data.assets;
const ALLTX = () => store.data.txs;
const invTotal = () => portfolio(ASSETS(), ALLTX());
const invShown = () => store.data.settings.investTypes || ALL_TYPES;
const signed = (n) => (n > 0 ? '+' : n < 0 ? '−' : '') + rp(Math.abs(n));
const pctSigned = (x) => (x === null ? '' : ` (${x >= 0 ? '+' : '−'}${(Math.abs(x) * 100).toFixed(1).replace('.', ',')}%)`);
/** "1.523,45" / "152,3456" / "5600" → number (Indonesian decimals; a lone dot followed by 3 digits is a thousands dot). */
const num = (v) => parseDec(String(v ?? ''));
const priceTxt = (n) => 'Rp' + Number(n || 0).toLocaleString('id-ID', { maximumFractionDigits: n && n < 100 ? 4 : 2 });
function invHTML() {
  const show = S.wall, mask = (h) => (show ? h : '<span class="m">Rp ••••••</span>');
  const shown = invShown(), all = ASSETS();
  const rows = all.filter((a) => shown.includes(a.type)).map((a) => ({ a, p: position(a, ALLTX()) })).sort((x, y) => (y.p.units > 0) - (x.p.units > 0) || y.p.value - x.p.value);
  const tot = portfolio(rows.map((r) => r.a), ALLTX());
  const hiddenN = all.length - rows.length;
  const stale = all.filter((a) => a.type === 'saham' && a.code).length > 0;
  const row = ({ a, p }) => { const t = ASSET_TYPES[a.type];
    return `<button class="tx inv-row${p.units ? '' : ' closed'}" data-a="asset" data-id="${a.id}"><span class="ic" style="--c:${t.c}"><i data-lucide="${t.i}"></i></span>
      <span class="tx-main"><b>${esc(a.name)}</b><small>${ixT(a.type) ? ixRowSub(a, p) : p.units ? `${unitsLabel(a, p.units)} · ${priceTxt(a.price)}` : 'Sudah dijual semua'}</small></span>
      <span class="inv-val"><b class="m">${mask(rp(p.value))}</b>${p.units && show ? (a.type === 'deposito' ? (p.income ? `<small class="up">+${rp(p.income)} bunga</small>` : '') : Math.round(p.gain) || !ixT(a.type) ? `<small class="${p.gain >= 0 ? 'up' : 'down'}">${signed(p.gain)}${pctSigned(p.gainPct)}</small>` : '') : ''}</span></button>`; };
  return `<div class="sec-h"><h3>Investasi</h3><span class="sec-acts">${all.length ? `<small>${rows.filter((r) => r.p.units).length} aset aktif${hiddenN ? ` · ${hiddenN} disembunyikan` : ''}</small>` : ''}${all.length ? `<button class="sec-btn" data-a="invAtur" aria-label="Atur jenis investasi"><i data-lucide="sliders-horizontal"></i>Atur</button>` : ''}</span></div>
  ${all.length ? `<div class="card nw-card">
    <div class="nw-big">${mask(money(tot.value))}</div>
    <div class="nw-rows"><span>Modal yang ditanam</span><b>${mask(money(tot.cost))}</b><span>Untung/rugi berjalan</span><b class="${tot.gain >= 0 ? 'in' : 'out'}">${mask(`<span class="m">${signed(tot.gain)}${pctSigned(tot.gainPct)}</span>`)}</b>
      ${tot.realized ? `<span>Untung/rugi dari penjualan</span><b class="${tot.realized >= 0 ? 'in' : 'out'}">${mask(`<span class="m">${signed(tot.realized)}</span>`)}</b>` : ''}${tot.income ? `<span>Dividen, kupon, bunga</span><b class="in">${mask(`<span class="m">+${rp(tot.income)}</span>`)}</b>` : ''}</div></div>` : ''}

  ${ixDueHTML()}
  ${brkHTML(show, mask)}
  ${rows.length ? `<div class="list">${rows.map(row).join('')}</div>` : all.length ? '<div class="empty-card">Semua aset ada di jenis yang sedang disembunyikan.</div>' : '<div class="empty-card"><b>Belum ada investasi</b>Catat saham, reksadana, obligasi/SBN, emas, atau deposito. Membeli tidak dihitung pengeluaran: uangnya berpindah dari dompet menjadi aset.</div>'}
  ${hiddenN && rows.length ? `<p class="form-note" style="margin:8px 2px 0">${hiddenN} aset di jenis yang disembunyikan tidak ikut dihitung di kartu ini (tetap masuk kekayaan bersih).</p>` : ''}
  <div class="btn-row" style="margin-top:10px"><button class="btn2 dash" style="margin:0" data-a="assetNew"><i data-lucide="plus"></i>Tambah aset</button>${stale ? `<button class="btn2 dash" style="margin:0" data-a="invPrices" id="invPricesBtn"><i data-lucide="refresh-cw"></i>Perbarui harga saham</button>` : ''}</div>`;
}
/** Cash at securities companies: what was transferred there and not spent on shares yet. */
function brkHTML(show, mask) {
  const bs = BRK();
  if (!bs.length) return `<div class="brk-cta"><span class="ic" style="--c:#0EA5E9"><i data-lucide="chart-candlestick"></i></span><div><b>Beli saham lewat sekuritas?</b><small>Catat kas di sekuritas (mis. IPOT), supaya uang yang belum dibelikan saham tetap tercatat dan saldo bank tetap pas.</small></div><button class="btn2 primaryish" data-a="brkNew"><i data-lucide="plus"></i>Hubungkan sekuritas</button></div>`;
  return `<div class="brk-list">${bs.map((w) => { const n = ASSETS().filter((a) => a.broker === w.id).length;
    return `<div class="brk-card" style="--c:${w.color}"><div class="brk-top"><span class="ic"><i data-lucide="chart-candlestick"></i></span><div><b>Kas ${esc(w.name)}</b><small>belum dibelikan${n ? ` · ${n} aset` : ''}</small></div><b class="m">${mask(rp(bal(w)))}</b><button class="icon-btn" data-a="brkEdit" data-id="${w.id}" aria-label="Ubah ${esc(w.name)}"><i data-lucide="pencil"></i></button></div>
      <div class="btn-row"><button class="btn2" data-a="brkMove" data-id="${w.id}" data-v="in"><i data-lucide="arrow-down-to-line"></i>Isi kas</button><button class="btn2" data-a="brkMove" data-id="${w.id}" data-v="out"><i data-lucide="arrow-up-from-line"></i>Tarik ke bank</button></div></div>`; }).join('')}
    <button class="brk-add" data-a="brkNew"><i data-lucide="plus"></i>Tambah sekuritas lain</button></div>`;
}
/* connect / edit a securities company */
const BRK_NAMES = ['IPOT', 'Ajaib', 'Stockbit', 'Bibit', 'Mirae Asset', 'BIONS', 'MOST', 'Pluang'];
const BRK_ALIAS = { ipot: ['ipot', 'indo premier', 'indopremier'], 'mirae asset': ['mirae'], most: ['most', 'mandiri sekuritas'], bions: ['bions', 'bni sekuritas'] };
let BF2 = null;
function bfInner() {
  const w = BF2.id ? W(BF2.id) : null, used = BF2.id ? ALLTX().filter((t) => t.wallet === BF2.id || t.to === BF2.id).length : 0;
  return `<span class="lab">Nama sekuritas</span><div class="hscroll">${BRK_NAMES.map((n) => `<button class="chip ${BF2.name === n ? 'on' : ''}" data-a="brkPick" data-v="${n}">${n}</button>`).join('')}</div>
    <input class="field" id="brkName" maxlength="20" value="${esc(BF2.name)}" placeholder="atau ketik nama lain" autocomplete="off">
    <span class="lab">${w ? 'Saldo awal kas' : 'Kas di aplikasi sekuritas saat ini'}</span><input class="field amt-field" id="brkInit" inputmode="numeric" value="${BF2.init ? fmtN(BF2.init) : ''}" placeholder="Rp0" autocomplete="off">
    <p class="form-note" style="margin-top:-4px">${w ? 'Saldo kas sebelum transaksi pertama yang dicatat di aplikasi ini.' : 'Lihat angka kas/RDN di aplikasi sekuritas, lalu isi di sini. Mulai sekarang, transfer ke sekuritas dicatat sebagai Isi kas, dan pembelian saham dibayar dari kas ini.'}</p>
    ${!w && ASSETS().some((a) => a.type === 'saham' && !a.broker) ? `<label class="bf-assign"><input type="checkbox" id="brkAssign" checked> Semua saham saya dibeli lewat sekuritas ini</label>` : ''}
    <button class="primary" data-a="brkSave"><i data-lucide="check"></i>${w ? 'Simpan' : 'Hubungkan'}</button>
    ${w ? (used ? `<p class="form-note">Kas ini sudah punya ${used} transaksi, jadi tidak bisa dihapus.</p>` : '<button class="danger" data-a="brkDel">Hapus sekuritas ini</button>') : ''}`;
}
function sBrkForm(id) {
  const w = id ? W(id) : null;
  BF2 = { id: id || null, name: w ? w.name : BRK().length ? '' : 'IPOT', init: w ? w.init : 0 };
  sheetKey = 'brk'; openSheet(w ? `Ubah ${w.name}` : 'Hubungkan sekuritas', `<div id="brkBody">${bfInner()}</div>`);
}
function bfSave() {
  const name = ($('brkName')?.value || BF2.name || '').trim().replace(/\s+/g, ' '), init = Number(digitsOnly($('brkInit')?.value || '')) || 0;
  if (!name) { toast('Isi nama sekuritasnya'); return; }
  const low = name.toLowerCase(), old = BF2.id ? W(BF2.id) : null;
  if (BRK().some((w) => w.id !== BF2.id && w.name.toLowerCase() === low)) { toast('Sekuritas itu sudah ada'); return; }
  const aliases = Array.from(new Set([low, `kas ${low}`, `rdn ${low}`, ...(BRK_ALIAS[low] || []), ...(BRK().length || old ? [] : ['rdn', 'sekuritas'])]));
  const w = old ? { ...old, name, short: name.slice(0, 4).toUpperCase(), init, aliases } : { id: store.newWalletId(), name, short: name.slice(0, 4).toUpperCase(), group: 'Sekuritas', color: ['#0EA5E9', '#6366F1', '#16A34A', '#F59E0B'][BRK().length % 4], init, order: 90 + BRK().length, aliases, book: 'pribadi' };
  store.saveWallet(w);
  if (!old && $('brkAssign')?.checked) for (const a of ASSETS()) if (a.type === 'saham' && !a.broker) store.saveAsset({ ...a, broker: w.id });
  closeSheet(); refresh(); toast(old ? 'Sekuritas disimpan' : `Kas ${name} tercatat ${rp(init)}`);
}
/* move money in or out of a securities cash account */
let BM = null;
function bmInner() {
  const k = W(BM.id), others = WL(), mem = BM.wallet ? store.routeFee(BM.dir === 'in' ? BM.wallet : BM.id, BM.dir === 'in' ? BM.id : BM.wallet) : null;
  return `<p class="confirm-text" style="margin-top:0">${BM.dir === 'in' ? `Uang yang Anda transfer ke rekening dana (RDN) ${esc(k.name)}.` : `Uang yang Anda tarik dari ${esc(k.name)} kembali ke rekening Anda.`} Kas ${esc(k.name)} sekarang <b>${rp(bal(k))}</b>.</p>
    <span class="lab">Jumlah</span><input class="field amt-field" id="brkAmt" inputmode="numeric" placeholder="Rp0" autocomplete="off" value="${BM.amt ? fmtN(BM.amt) : ''}">
    <span class="lab">${BM.dir === 'in' ? 'Dari' : 'Ke'}</span><div class="hscroll">${others.map((w) => `<button class="chip ${BM.wallet === w.id ? 'on' : ''}" data-a="brkWal" data-v="${w.id}"><i data-lucide="${WALLET_ICON[w.group]}"></i>${esc(w.name)}</button>`).join('')}</div>
    <span class="lab">Biaya admin transfer (opsional)${mem ? ' <em class="lab-note">· biasa untuk rute ini</em>' : ''}</span><input class="field" id="brkFee" inputmode="numeric" placeholder="Rp0" autocomplete="off" value="${BM.fee ?? mem ?? ''}">
    <span class="lab">Tanggal</span><input class="field" type="date" id="brkDate" value="${BM.date || T()}" max="${T()}">
    <button class="primary" data-a="brkMoveSave"><i data-lucide="check"></i>${BM.dir === 'in' ? 'Catat isi kas' : 'Catat penarikan'}</button>`;
}
function sBrkMove(id, dir, amt = 0) {
  BM = { id, dir, wallet: dir === 'in' ? defaults().bank : defaults().bank, amt, fee: null, date: T(), back: null };
  sheetKey = 'bm'; openSheet(dir === 'in' ? `Isi kas ${W(id).name}` : `Tarik dari ${W(id).name}`, `<div id="brkMoveBody">${bmInner()}</div>`);
  later(350, () => $('brkAmt')?.focus());
}
function bmRead() { BM.amt = Number(digitsOnly($('brkAmt')?.value || '')) || 0; const f = $('brkFee')?.value; BM.fee = f === '' || f === undefined ? null : Number(digitsOnly(f)) || 0; BM.date = $('brkDate')?.value || T(); }
function bmSave() {
  bmRead(); const k = W(BM.id);
  if (!BM.amt) { toast('Isi jumlahnya dulu'); return; }
  if (!BM.wallet) { toast(BM.dir === 'in' ? 'Pilih dompet asalnya' : 'Pilih rekening tujuannya'); return; }
  if (BM.dir === 'out' && BM.amt > bal(k)) { toast(`Kas ${k.name} hanya ${rp(bal(k))}`); return; }
  const from = BM.dir === 'in' ? BM.wallet : BM.id, to = BM.dir === 'in' ? BM.id : BM.wallet, date = BM.date > T() ? T() : BM.date;
  const t = store.addTx({ date, type: 'tf', cat: null, sub: null, amount: BM.amt, wallet: from, to, note: tfNote({ note: 'Transfer', wallet: from, to }) });
  const fee = BM.fee ?? store.routeFee(from, to) ?? 0;
  if (fee > 0) { store.setFee(t.id, fee); if (store.routeFee(from, to) == null) store.rememberFee(from, to, fee); }
  markFresh([t]); const back = BM.back; closeSheet(); refresh();
  toast(BM.dir === 'in' ? `Kas ${k.name} bertambah ${rp(BM.amt)}` : `${rp(BM.amt)} ditarik ke ${W(to).name}`);
  if (back) later(320, () => { IF = { ...IF, wallet: back.broker }; sAsset(back.id); });
}
/** Which investment types are shown (moved out of the Dompet tab into a small sheet). */
function sInvTypes() {
  const shown = invShown();
  sheetKey = 'invtypes';
  openSheet('Jenis investasi', `<p class="confirm-text" style="margin-top:0">Pilih jenis yang ditampilkan di Dompet. Yang disembunyikan tidak dihapus dan tetap masuk kekayaan bersih.</p><div class="inv-types inv-types-sheet">${addTypes().map((k) => `<button class="chip cat ${shown.includes(k) ? 'on' : 'off'}" style="--c:${ASSET_TYPES[k].c}" data-a="invType" data-v="${k}" aria-pressed="${shown.includes(k)}"><i data-lucide="${shown.includes(k) ? 'eye' : 'eye-off'}"></i>${ASSET_TYPES[k].n}</button>`).join('')}</div>`);
}
function redrawInv() { const el = $('invSec'); if (el) { el.innerHTML = invHTML(); icons(); } const ps = $('planSec'); if (ps) { ps.innerHTML = planHTML(); icons(); } }

let AF = null;
function afInner() {
  const t = ASSET_TYPES[AF.type];
  const head = AF.id ? '' : `<span class="lab">Jenis</span><div class="hscroll">${addTypes().map((k) => `<button class="chip cat ${AF.type === k ? 'on' : ''}" style="--c:${ASSET_TYPES[k].c}" data-a="afType" data-v="${k}"><i data-lucide="${ASSET_TYPES[k].i}"></i>${ASSET_TYPES[k].n}</button>`).join('')}</div>`;
  if (ixT(AF.type)) return head + ixfInner();
  return `${head}
    ${AF.type === 'saham' ? `<span class="lab">Kode saham</span><input class="field" id="afCode" maxlength="6" value="${esc(AF.code)}" placeholder="mis. BBCA" autocomplete="off" autocapitalize="characters" style="text-transform:uppercase">
    <span class="lab">Nama (opsional)</span><input class="field" id="afName" maxlength="32" value="${esc(AF.name !== AF.code ? AF.name : '')}" placeholder="mis. Bank Central Asia" autocomplete="off">`
    : `<span class="lab">Nama</span><input class="field" id="afName" maxlength="32" value="${esc(AF.name)}" placeholder="${t.hint}" autocomplete="off">`}
    <span class="lab">Harga sekarang per ${t.lot ? 'lembar' : t.unit}${AF.type === 'saham' ? ' (kosongkan untuk diambil otomatis)' : ''}</span><input class="field" id="afPrice" inputmode="decimal" value="${AF.price ? String(AF.price).replace('.', ',') : ''}" placeholder="0" autocomplete="off">
    ${BRK().length ? `<span class="lab">Dibeli lewat</span><div class="hscroll">${BRK().map((w) => `<button class="chip ${AF.broker === w.id ? 'on' : ''}" data-a="afBroker" data-v="${w.id}"><i data-lucide="chart-candlestick"></i>${esc(w.name)}</button>`).join('')}<button class="chip ${!AF.broker ? 'on' : ''}" data-a="afBroker" data-v=""><i data-lucide="wallet"></i>Langsung dari dompet</button></div>` : ''}
    <button class="primary" data-a="afSave"><i data-lucide="check"></i>${AF.id ? 'Simpan' : 'Tambah aset'}</button>
    ${AF.id ? '<button class="danger" data-a="afDelete">Hapus aset ini</button>' : ''}`;
}
function afRead() { if (ixT(AF.type)) { ixGrab(AF, 'afBody'); return; } AF.name = ($('afName')?.value || '').trim(); AF.code = ($('afCode')?.value || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, ''); AF.price = num($('afPrice')?.value); }
function afDraw() { ixDraw('afBody', afInner()); if (ixT(AF.type)) ixfPrev(); }
function sAssetForm(id) {
  const a = id ? ASSETS().find((x) => x.id === id) : null;
  const t0 = addTypes().find((k) => invShown().includes(k)) || 'saham';
  AF = a ? { ...a, ...ixfState(ixT(a.type) ? a : null) } : { id: null, type: t0, name: '', code: '', price: 0, broker: t0 === 'saham' ? BRK()[0]?.id || '' : '', ...ixfState(null) };
  openSheet(a ? (ixT(a.type) ? `Ubah ${ASSET_TYPES[a.type].n.split(' ')[0].toLowerCase()}` : 'Ubah aset') : 'Aset investasi baru', `<div id="afBody">${afInner()}</div>`);
  if (ixT(AF.type)) ixfPrev();
  if (!a) later(350, () => ($('afCode') || $('afName') || $('ixfCode') || $('ixfName'))?.focus());
}
let IF = null; // trade form: { id, mode: 'buy' | 'sell' | 'income', wallet }
function sAsset(id) {
  const a = ASSETS().find((x) => x.id === id); if (!a) return;
  if (ixT(a.type)) { sIxAsset(id); return; }
  const t = ASSET_TYPES[a.type], p = position(a, ALLTX()), list = sorted(ALLTX().filter((x) => x.inv === a.id));
  const brk = a.broker && W(a.broker).group === 'Sekuritas' ? W(a.broker) : null;
  if (!IF || IF.id !== id) IF = { id, mode: 'buy', wallet: brk ? brk.id : defaults().bank };
  if (IF.mode === 'sell' && !p.units) IF.mode = 'buy';
  const m = IF.mode, lotNote = t.lot ? ` (1 lot = ${t.lot} lembar)` : '';
  const wchips = (extra, only) => `<div class="hscroll">${(only || [...(brk ? [brk] : []), ...WL()]).map((w) => `<button class="chip ${IF.wallet === w.id ? 'on' : ''}" data-a="ifWallet" data-v="${w.id}"><i data-lucide="${WALLET_ICON[w.group]}"></i>${w.group === 'Sekuritas' ? `Kas ${esc(w.name)} · ${rp(bal(w))}` : esc(w.name)}</button>`).join('')}${extra || ''}</div>`;
  sheetKey = 'asset:' + id;
  openSheet(a.name, `<div class="det-top"><span class="ic" style="--c:${t.c}"><i data-lucide="${t.i}"></i></span><div class="a">${money(p.value)}</div>
      <p>${p.units ? `${unitsLabel(a, p.units)} · <span class="${p.gain >= 0 ? 'up' : 'down'}">${signed(p.gain)}${pctSigned(p.gainPct)}</span>` : 'Tidak ada kepemilikan saat ini'}</p></div>
    <div class="card" style="padding:4px 14px">
      <div class="kv" style="border-top:0"><span>Jenis</span><b>${t.n}${a.code ? ` · ${esc(a.code)}` : ''}</b></div>
      ${p.units ? `<div class="kv"><span>Harga rata-rata beli</span><b>${priceTxt(p.avg)}</b></div><div class="kv"><span>Modal</span><b>${money(p.cost)}</b></div>` : ''}
      ${p.realized ? `<div class="kv"><span>Untung/rugi dari penjualan</span><b class="${p.realized >= 0 ? 'up' : 'down'}">${signed(p.realized)}</b></div>` : ''}
      ${p.income ? `<div class="kv"><span>Dividen/kupon/bunga diterima</span><b class="up">+${rp(p.income)}</b></div>` : ''}</div>
    ${a.type === 'saham' && a.code ? anlFold(a) : ''}
    <span class="lab">Harga sekarang per ${t.lot ? 'lembar' : t.unit}${a.priceAt ? ` · diperbarui ${ago(a.priceAt)}` : ''}</span>
    <div class="inv-price"><input class="field" id="ipPrice" inputmode="decimal" value="${a.price ? String(a.price).replace('.', ',') : ''}" placeholder="0" autocomplete="off"><button class="btn2" data-a="ipSave" data-id="${a.id}"><i data-lucide="check"></i>Simpan harga</button></div>
    <div class="seg" id="ifSeg" style="margin:6px 0 12px"><span class="pill"></span>${[['buy', 'Beli'], ['sell', 'Jual'], ['income', a.type === 'saham' ? 'Dividen' : a.type === 'obligasi' ? 'Kupon' : 'Hasil']].map(([k, l]) => `<button class="${m === k ? 'on' : ''}" data-a="ifMode" data-v="${k}" ${k === 'sell' && !p.units ? 'disabled' : ''}>${l}</button>`).join('')}</div>
    ${m === 'income' ? `<span class="lab">Jumlah diterima</span><input class="field" id="ifAmt" inputmode="numeric" placeholder="0" autocomplete="off">
      <span class="lab">Masuk ke</span>${wchips()}`
    : `<span class="lab">Jumlah ${t.unit}${lotNote}${m === 'sell' ? ` · dimiliki ${unitsLabel(a, p.units)}` : ''}</span><input class="field" id="ifUnits" inputmode="decimal" placeholder="0" autocomplete="off">
      <span class="lab">Harga ${m === 'buy' ? 'beli' : 'jual'} per ${t.lot ? 'lembar' : t.unit}</span><input class="field" id="ifPrice" inputmode="decimal" value="${a.price ? String(a.price).replace('.', ',') : ''}" placeholder="0" autocomplete="off">
      <span class="lab">Biaya ${m === 'buy' ? 'beli' : 'jual + pajak'} (opsional)</span><input class="field" id="ifFee" inputmode="numeric" placeholder="0" autocomplete="off">
      <span class="lab">${m === 'buy' ? 'Dibayar dari' : 'Hasil masuk ke'}</span>${wchips(m === 'buy' ? `<button class="chip ${IF.wallet === '' ? 'on' : ''}" data-a="ifWallet" data-v=""><i data-lucide="archive"></i>Sudah dimiliki sebelumnya</button>` : '', m === 'buy' && brk ? [brk] : null)}
      ${m === 'buy' && IF.wallet === '' ? '<p class="form-note" style="margin-top:-4px">Untuk investasi yang sudah ada sebelum memakai aplikasi: dicatat sebagai kepemilikan tanpa mengurangi saldo dompet mana pun.</p>' : ''}`}
    <input class="field" type="date" id="ifDate" value="${T()}" max="${T()}" aria-label="Tanggal">
    <p class="form-note" id="ifSum"></p>
    <button class="primary" id="ifSaveBtn" data-a="ifSave" data-id="${a.id}"><i data-lucide="check"></i>${m === 'buy' ? 'Catat pembelian' : m === 'sell' ? 'Catat penjualan' : 'Catat penerimaan'}</button>
    ${list.length ? `<div class="sec-h"><h3>Riwayat</h3><small>${list.length} transaksi</small></div>${grouped(list)}` : ''}
    <div class="btn-row" style="margin-top:12px"><button class="btn2" data-a="assetEdit" data-id="${a.id}"><i data-lucide="pencil"></i>Ubah aset</button></div>`);
  later(60, () => placePill($('ifSeg')));
}
function ifSum() {
  const el = $('ifSum'); if (!el || !IF || IF.mode === 'income') return;
  const a = ASSETS().find((x) => x.id === IF.id); if (!a) return;
  const t = ASSET_TYPES[a.type], u = num($('ifUnits')?.value) * (t.lot || 1), pr = num($('ifPrice')?.value), fee = Number(digitsOnly($('ifFee')?.value || '')) || 0;
  const total = IF.mode === 'buy' ? u * pr + fee : Math.max(0, u * pr - fee), k = IF.mode === 'buy' && IF.wallet && W(IF.wallet).group === 'Sekuritas' ? W(IF.wallet) : null;
  const short = k && u && pr ? Math.round(total - bal(k)) : 0;
  el.innerHTML = (u && pr ? `${IF.mode === 'buy' ? 'Total dibayar' : 'Total diterima'}: <b>${rp(total)}</b>${t.lot ? ` · ${u.toLocaleString('id-ID')} lembar` : ''}` : '')
    + (k && u && pr ? (short > 0 ? `<span class="brk-short"><i data-lucide="triangle-alert"></i>Kas ${esc(k.name)} ${rp(bal(k))}, kurang ${rp(short)}. Isi kas dulu, baru catat pembeliannya.<button class="btn2" data-a="brkMove" data-id="${k.id}" data-v="in" data-amt="${short}" data-back="${a.id}"><i data-lucide="arrow-down-to-line"></i>Isi kas ${rp(short)}</button></span>` : `<span class="brk-ok">Sisa kas ${esc(k.name)} setelah beli: <b>${rp(bal(k) - total)}</b></span>`) : '');
  icons();
  const b = $('ifSaveBtn'); if (b) b.disabled = short > 0;
}
/** Latest prices for all shares with a ticker (through the stock-price Edge Function); manual prices stay as backup. */
async function refreshPrices(manual) {
  const codes = [...new Set(ASSETS().filter((a) => a.type === 'saham' && a.code).map((a) => a.code))];
  if (!codes.length) return;
  if (!cloudOn() || !navigator.onLine) { if (manual) toast(cloudOn() ? 'Sedang offline' : 'Sambungkan cadangan online untuk harga otomatis'); return; }
  const btn = $('invPricesBtn'); if (btn) { btn.disabled = true; btn.innerHTML = '<i data-lucide="hourglass"></i>Mengambil harga…'; icons(); }
  try {
    const prices = await cloud.stockPrices(codes), now = new Date().toISOString();
    let n = 0;
    for (const a of ASSETS().slice()) if (a.type === 'saham' && prices[a.code] > 0) { store.saveAsset({ ...a, price: prices[a.code], priceAt: now }); n++; }
    S.pricesAt = Date.now();
    redrawInv(); renderDesk();
    if (manual) toast(n ? `Harga ${n} saham diperbarui` : 'Harga tidak ditemukan. Periksa kode sahamnya.');
  } catch (e) { console.error(e); if (manual) toast('Harga otomatis gagal: ' + cloud.cloudError(e)); redrawInv(); }
}

/* ================= deposito, SBN, reksadana, emas: clear records =================
 * Each type gets its own words and fields (pokok, nominal, NAB, gram) instead of "units × price", a compact sheet
 * with action buttons, maturity questions and automatic interest / coupons. Shares and crypto keep the sheet above. */
const IXT = ['deposito', 'obligasi', 'reksadana', 'emas'];
const ixT = (type) => IXT.includes(type);
const ixD = (d) => { const x = toD(d); return `${x.getDate()} ${BLN[x.getMonth()]} ${x.getFullYear()}`; };
const ixPct = (r) => String(Math.round((r || 0) * 100) / 100).replace('.', ',') + '%';
const ixDec = (v, d = 4) => (v ? Number(v).toLocaleString('id-ID', { maximumFractionDigits: d, useGrouping: false }) : '');
const ixHasW = (id) => !!id && store.data.wallets.some((w) => w.id === id);
const ixPayW = (a) => (ixHasW(a.payTo) ? a.payTo : defaults().bank);
const ixLeft = (dl) => (dl > 0 ? `${dl} hari lagi` : dl === 0 ? 'hari ini' : `${-dl} hari lalu`);
const RD_KIND = { pu: 'Pasar uang', pt: 'Pendapatan tetap', cp: 'Campuran', sh: 'Saham' };
const ROLL = { cair: 'Cairkan ke rekening', aro: 'Perpanjang, bunga ke rekening', 'aro+': 'Perpanjang, bunga ditambahkan ke pokok' };
/** Types offered when adding an asset: no crypto unless some is already recorded. */
const addTypes = () => ALL_TYPES.filter((k) => k !== 'kripto' || ASSETS().some((a) => a.type === 'kripto'));
const ixv = (st, id, d = '') => esc(String(st.f[id] ?? d));
/** Keep what was typed in a form before it is drawn again. */
function ixGrab(st, box) { const b = $(box); if (b) b.querySelectorAll('input').forEach((i) => { if (i.id) st.f[i.id] = i.value; }); }
function ixDraw(box, html) { const b = $(box); if (!b) return; const sb = document.querySelector('#layer .sheet-body'), sc = sb?.scrollTop || 0; b.innerHTML = html; icons(); if (sb) sb.scrollTop = sc; }
const ixSeg = (set, k, cur, opts) => `<div class="ix-seg">${opts.map(([v, l]) => `<button class="${String(cur) === String(v) ? 'on' : ''}" data-a="${set}" data-k="${k}" data-v="${v}">${l}</button>`).join('')}</div>`;
const ixChips = (set, k, cur, ws, extra = '') => `<div class="hscroll">${ws.map((w) => `<button class="chip ${cur === w.id ? 'on' : ''}" data-a="${set}" data-k="${k}" data-v="${w.id}"><i data-lucide="${WALLET_ICON[w.group]}"></i>${w.group === 'Sekuritas' ? `Kas ${esc(w.name)}` : esc(w.name)}</button>`).join('')}${extra}</div>`;
const ixOpenChip = (set, k, cur) => `<button class="chip ${cur === '' ? 'on' : ''}" data-a="${set}" data-k="${k}" data-v=""><i data-lucide="archive"></i>Sudah dimiliki sebelumnya</button>`;
const IX_OPEN_NOTE = '<p class="form-note" style="margin-top:-4px">Untuk yang sudah dimiliki sebelum memakai aplikasi: tercatat sebagai aset tanpa mengurangi saldo dompet mana pun.</p>';
const ixMoney = (st, id, label, ph = 'Rp0') => `<span class="lab">${label}</span><input class="field amt-field" id="${id}" inputmode="numeric" placeholder="${ph}" autocomplete="off" value="${ixv(st, id)}">`;
const ixNumF = (st, id, label, ph = '0', d = '') => `<span class="lab">${label}</span><input class="field" id="${id}" inputmode="decimal" placeholder="${ph}" autocomplete="off" value="${ixv(st, id, d)}">`;
const ixDateF = (st, id, label, d = T(), max = true) => `<span class="lab">${label}</span><input class="field" type="date" id="${id}" value="${ixv(st, id, d)}"${max ? ` max="${T()}"` : ''}>`;
const ixAsset = (id) => ASSETS().find((x) => x.id === id);
const ixCash = (w, total) => (w && W(w).group === 'Sekuritas' && total > bal(W(w)) + 0.5 ? `Kas ${W(w).name} hanya ${rp(bal(W(w)))}. Isi kas dulu lewat kartu sekuritas.` : '');

/** The small line under an asset in the Dompet list. */
function ixRowSub(a, p) {
  if (!p.units) return a.type === 'deposito' ? 'Sudah dicairkan' : a.type === 'obligasi' ? 'Sudah dijual / lunas' : 'Sudah dijual semua';
  if (needsDetails(a)) return '<span class="ix-warn">Lengkapi data</span>';
  const dl = daysLeft(a, T());
  if (a.type === 'deposito') return dl <= 0 ? '<span class="ix-warn">Jatuh tempo · perlu diatur</span>' : `${ixPct(a.rate)} · jatuh tempo ${ixD(a.maturity)}`;
  if (a.type === 'obligasi') return dl <= 0 ? '<span class="ix-warn">Jatuh tempo · catat pelunasan</span>' : `Kupon ${ixPct(a.rate)} · s.d. ${ixD(a.maturity)}`;
  if (a.type === 'reksadana') return `${unitsLabel(a, p.units)} · NAB ${priceTxt(a.price)}`;
  return `${unitsLabel(a, p.units)} · ${priceTxt(a.price)}/gram`;
}
/** Deposito / bonds that need attention: matured, maturing within a week, or missing details. */
function ixDueList(withFill = true) {
  const out = [], today = T();
  for (const a of ASSETS()) {
    if (a.type !== 'deposito' && a.type !== 'obligasi') continue;
    const p = position(a, ALLTX()); if (!p.units) continue;
    if (needsDetails(a)) { if (withFill) out.push({ a, p, k: 'fill', dl: 1e6 }); continue; }
    const dl = daysLeft(a, today);
    if (dl != null && dl <= 7) out.push({ a, p, k: dl <= 0 ? 'due' : 'soon', dl });
  }
  return out.sort((x, y) => x.dl - y.dl);
}
function ixDueHTML() {
  const l = ixDueList(); if (!l.length) return '';
  return `<div class="ix-dues">${l.map(({ a, p, k, dl }, i) => {
    const c = k === 'fill' ? '#F0A010' : ASSET_TYPES[a.type].c, dep = a.type === 'deposito';
    const head = k === 'fill' ? `Lengkapi data ${esc(a.name)}` : `${esc(a.name)} jatuh tempo ${ixLeft(dl)}`;
    const sub = k === 'fill' ? (dep ? 'Isi bunga, tenor, dan tanggal mulai supaya bunga dan jatuh temponya terhitung.' : 'Isi kupon dan tanggal jatuh tempo supaya kuponnya terhitung.')
      : k === 'due' ? (dep ? `Pokok ${rp(p.units)} · pilih perpanjang atau cairkan` : `Nominal ${rp(p.units)} kembali ke rekening`) : `${dep ? 'Pokok' : 'Nominal'} ${rp(p.units)} · ${ixD(a.maturity)}`;
    const btn = k === 'fill' ? `<button class="due-go" data-a="assetEdit" data-id="${a.id}"><i data-lucide="pencil"></i>Lengkapi</button>`
      : k === 'due' ? `<button class="due-go" data-a="ixMature" data-id="${a.id}"><i data-lucide="calendar-check"></i>Atur</button>` : `<button class="btn2" data-a="asset" data-id="${a.id}">Lihat</button>`;
    return `<div class="ix-due" style="--c:${c};--i:${i}"><span class="ic"><i data-lucide="${k === 'fill' ? 'clipboard-pen' : 'calendar-clock'}"></i></span><div><b>${head}</b><small>${sub}</small></div>${btn}</div>`;
  }).join('')}</div>`;
}

/** A row in the Beranda "Jatuh tempo" list. */
const ixDueRow = ({ a, p, k, dl }) => { const t = ASSET_TYPES[a.type]; return `<div class="tx due-row"><button class="due-main" data-a="${k === 'due' ? 'ixMature' : 'asset'}" data-id="${a.id}"><span class="ic" style="--c:${t.c}"><i data-lucide="${t.i}"></i></span><span class="tx-main"><b>${esc(a.name)}</b><small>Jatuh tempo ${ixLeft(dl)} · ${money(p.units)}</small></span></button>${k === 'due' ? `<button class="due-go" data-a="ixMature" data-id="${a.id}"><i data-lucide="calendar-check"></i>Atur</button>` : ''}</div>`; };

/* ---------- the asset sheet ---------- */
function sIxAsset(id) {
  const a = ixAsset(id); if (!a) return;
  const t = ASSET_TYPES[a.type], p = position(a, ALLTX()), list = sorted(ALLTX().filter((x) => x.inv === a.id)), today = T();
  const fixed = a.type === 'deposito' || a.type === 'obligasi', fill = fixed && needsDetails(a), dl = daysLeft(a, today), due = isMatured(a, p.units, today);
  const np = fixed && p.units && !fill && !due ? nextPay(a, p.units, today) : null, lab = incomeLabel(a), taxP = `pajak ${Math.round(taxOf(a) * 100)}%`;
  const kv = (k, v, cls = '') => `<div class="kv"><span>${k}</span><b${cls ? ` class="${cls}"` : ''}>${v}</b></div>`;
  const gain = `<span class="${p.gain >= 0 ? 'up' : 'down'}">${signed(p.gain)}${pctSigned(p.gainPct)}</span>`;
  const rows = [];
  if (a.type === 'deposito') {
    rows.push(kv('Pokok', money(p.units)));
    if (a.rate) rows.push(kv('Bunga', `${ixPct(a.rate)} per tahun · ${taxP}`));
    if (a.tenor) rows.push(kv('Tenor', `${a.tenor} bulan · bunga ${a.payout === 'end' ? 'saat jatuh tempo' : 'tiap bulan'}`));
    if (a.start && a.maturity) rows.push(kv('Periode', `${ixD(a.start)} – ${ixD(a.maturity)}`));
    if (a.roll && p.units) rows.push(kv('Saat jatuh tempo', ROLL[a.roll]));
  } else if (a.type === 'obligasi') {
    if (p.units) rows.push(kv('Nominal', money(p.units)), kv('Harga sekarang', `${ixPct(a.price * 100)}${a.priceAt ? ` · ${ago(a.priceAt)}` : ''}`), kv('Modal', money(p.cost)));
    if (a.rate) rows.push(kv('Kupon', `${ixPct(a.rate)} per tahun${a.payDay ? ` · tiap tgl ${a.payDay}` : ''} · ${taxP}`));
    if (a.maturity) rows.push(kv('Jatuh tempo', `${ixD(a.maturity)}${p.units ? ` · ${ixLeft(dl)}` : ''}`));
  } else {
    if (a.kind) rows.push(kv('Jenis', a.type === 'reksadana' ? RD_KIND[a.kind] || esc(a.kind) : a.kind === 'digital' ? 'Emas digital' : 'Emas fisik'));
    if (p.units) rows.push(kv(a.type === 'emas' ? 'Berat' : 'Unit', unitsLabel(a, p.units)));
    rows.push(kv(a.type === 'emas' ? 'Harga buyback per gram' : 'NAB per unit', `${priceTxt(a.price)}${a.priceAt ? ` · ${ago(a.priceAt)}` : ''}`));
    if (p.units) rows.push(kv('Modal', money(p.cost)), kv(a.type === 'emas' ? 'Rata-rata harga beli per gram' : 'Rata-rata NAB beli', a.type === 'emas' ? rp(p.avg) : priceTxt(p.avg)));
  }
  if (p.units && a.type !== 'deposito' && Math.round(p.gain)) rows.push(kv('Untung/rugi berjalan', `${signed(p.gain)}${pctSigned(p.gainPct)}`, p.gain >= 0 ? 'up' : 'down'));
  if (p.realized) rows.push(kv('Untung/rugi dari penjualan', signed(p.realized), p.realized >= 0 ? 'up' : 'down'));
  if (p.income) rows.push(kv(`${lab} diterima`, `+${rp(p.income)}`, 'up'));
  if (fixed && a.rate && p.units) rows.push(kv(`${lab} masuk ke`, esc(W(ixPayW(a)).name)));
  rows[0] = rows[0].replace('<div class="kv">', '<div class="kv" style="border-top:0">');
  const sub = !p.units ? (a.type === 'deposito' ? 'Sudah dicairkan' : 'Tidak ada kepemilikan saat ini')
    : a.type === 'deposito' ? (a.maturity ? `Jatuh tempo ${ixLeft(dl)}` : 'Deposito') : `${unitsLabel(a, p.units)}${Math.round(p.gain) ? ` · ${gain}` : ''}`;
  const alert = due ? `<div class="ix-alert"><i data-lucide="calendar-check"></i><div><b>Jatuh tempo ${ixLeft(dl)}</b><small>${a.type === 'deposito' ? 'Pilih: perpanjang atau cairkan ke rekening.' : 'Catat nominal yang kembali ke rekening.'}</small></div><button class="due-go" data-a="ixMature" data-id="${a.id}">Atur</button></div>`
    : fill && p.units ? `<div class="ix-alert warn"><i data-lucide="clipboard-pen"></i><div><b>Data belum lengkap</b><small>${a.type === 'deposito' ? 'Isi bunga, tenor, dan tanggal mulai' : 'Isi kupon dan jatuh tempo'} supaya ${lab.toLowerCase()} dan jatuh temponya terhitung.</small></div><button class="due-go" data-a="assetEdit" data-id="${a.id}">Lengkapi</button></div>` : '';
  const nx = np ? `<div class="ix-next"><i data-lucide="calendar-clock"></i><div><small>${lab} berikutnya${a.type === 'deposito' && a.payout === 'end' ? ' (saat jatuh tempo)' : ''}</small><b>≈ ${rp(np.net)} <em>bersih</em></b><small>${ixD(np.due)} · ${a.type === 'deposito' && a.payout === 'end' ? 'dicatat saat jatuh tempo' : a.auto ? 'dicatat otomatis' : `catat lewat tombol Catat ${lab.toLowerCase()}`}</small></div></div>` : '';
  const act = (k, i, l, s) => `<button class="ix-act" data-a="ixAct" data-id="${a.id}" data-v="${k}"><i data-lucide="${i}"></i><b>${l}</b><small>${s}</small></button>`;
  const acts = [], fixNote = a.auto && !(a.type === 'deposito' && a.payout === 'end') ? 'kalau angkanya beda' : 'saat masuk rekening';
  if (a.type === 'deposito') { if (p.units) { if (!due) acts.push(act('sell', 'banknote', 'Cairkan', 'pokok kembali ke rekening')); acts.push(act('inc', 'coins', 'Catat bunga', fixNote)); } }
  else if (a.type === 'obligasi') { acts.push(act('buy', 'plus', p.units ? 'Beli lagi' : 'Beli', 'tambah nominal')); if (p.units) acts.push(act('sell', 'banknote', 'Jual / cairkan', 'sebelum jatuh tempo'), act('inc', 'coins', 'Catat kupon', fixNote), act('price', 'refresh-cw', 'Perbarui harga', 'harga pasar dalam %')); }
  else {
    acts.push(act('buy', 'plus', 'Beli', a.type === 'emas' ? 'dalam gram atau Rp' : 'dalam Rupiah'));
    if (p.units) acts.push(act('sell', 'banknote', 'Jual', a.type === 'emas' ? 'pakai harga buyback' : 'sebagian atau semua'));
    acts.push(act('price', 'refresh-cw', a.type === 'emas' ? 'Perbarui harga' : 'Perbarui NAB', a.type === 'emas' ? 'harga buyback per gram' : 'atau total nilai'));
    if (a.type === 'reksadana' && p.units) acts.push(act('inc', 'coins', 'Pembagian hasil', 'kalau ada'));
  }
  sheetKey = 'asset:' + id;
  openSheet(a.name, `<div class="det-top"><span class="ic" style="--c:${t.c}"><i data-lucide="${t.i}"></i></span><div class="a">${money(p.value)}</div><p>${sub}</p></div>
    ${alert}${nx}
    <div class="card" style="padding:4px 14px">${rows.join('')}</div>
    ${acts.length ? `<div class="ix-acts">${acts.map((h, i) => h.replace('class="ix-act"', `class="ix-act" style="--i:${i}"`)).join('')}</div>` : ''}
    ${list.length ? `<div class="sec-h"><h3>Riwayat</h3><small>${list.length} transaksi · ketuk untuk mengubah</small></div>${grouped(list)}` : ''}
    <button class="btn2 wide" data-a="assetEdit" data-id="${a.id}" style="margin-top:12px"><i data-lucide="pencil"></i>${fixed ? 'Ubah data' : 'Ubah aset'}</button>`);
}

/* ---------- buy / sell / interest / price ---------- */
let IXA = null;
function sIxAct(id, kind) {
  const a = ixAsset(id); if (!a) return;
  const p = position(a, ALLTX());
  IXA = { id, kind, f: {}, all: false, wallet: kind === 'buy' ? defaults().bank : ixPayW(a), mode: a.type === 'emas' ? (kind === 'buy' && a.kind === 'digital' ? 'rp' : 'gram') : 'rp' };
  if (kind === 'inc' && (a.type === 'deposito' || a.type === 'obligasi')) { const m = matchPay(a, p.units, T()); if (m) IXA.f.ixaAmt = fmtN(m.net); }
  const lab = incomeLabel(a).toLowerCase();
  const title = { buy: 'Beli', sell: a.type === 'deposito' ? 'Cairkan' : a.type === 'obligasi' ? 'Jual / cairkan' : 'Jual', inc: `Catat ${lab}`, price: a.type === 'reksadana' ? 'Perbarui NAB' : 'Perbarui harga' }[kind];
  sheetKey = 'ixa:' + id; openSheet(`${title} · ${a.name}`, `<div id="ixaBody">${ixaInner()}</div>`);
  ixaSum(); later(350, () => $('ixaBody')?.querySelector('input:not([type=date])')?.focus());
}
function ixaInner() {
  const a = ixAsset(IXA.id); if (!a) return '';
  const p = position(a, ALLTX()), k = IXA.kind, ty = a.type, f = IXA, buy = k === 'buy';
  const ws = [...WL(), ...(ty === 'obligasi' ? BRK() : [])];
  const wal = (label) => `<span class="lab">${label}</span>${ixChips('ixaSet', 'wallet', f.wallet, ws, buy ? ixOpenChip('ixaSet', 'wallet', f.wallet) : '')}${buy && f.wallet === '' ? IX_OPEN_NOTE : ''}`;
  const date = ixDateF(f, 'ixaDate', 'Tanggal');
  let h = '', btn = buy ? 'Catat pembelian' : 'Catat penjualan';
  if (k === 'price') {
    if (ty === 'obligasi') h = ixNumF(f, 'ixaPct', 'Harga pasar sekarang (% dari nominal)', '100', ixDec(a.price * 100)) + '<p class="form-note">Lihat di aplikasi tempat Anda membeli (mis. 101,25). SBR dan ST tidak diperjualbelikan, jadi biarkan 100.</p>';
    else if (ty === 'reksadana') h = ixSeg('ixaSet', 'mode', f.mode, [['rp', 'Total nilai Rp'], ['unit', 'NAB per unit']]) + (f.mode === 'rp' ? ixMoney(f, 'ixaAmt', `Total nilai sekarang (${unitsLabel(a, p.units)})`) + '<p class="form-note">Salin angka nilai investasi dari aplikasi reksadana Anda. NAB per unit dihitung otomatis.</p>' : ixNumF(f, 'ixaPrice', 'NAB per unit', '0', ixDec(a.price)));
    else h = ixNumF(f, 'ixaPrice', 'Harga buyback per gram', '0', ixDec(a.price)) + '<p class="form-note">Harga yang Anda terima kalau menjual hari ini (buyback), bukan harga beli. Lihat di situs Antam, Pegadaian, atau aplikasi emas Anda.</p>';
    btn = 'Simpan harga';
  } else if (k === 'inc') {
    h = ixMoney(f, 'ixaAmt', `Jumlah ${incomeLabel(a).toLowerCase()} diterima (bersih)`) + `${f.f.ixaAmt && (ty === 'deposito' || ty === 'obligasi') ? '<p class="form-note" style="margin-top:-4px">Terisi dari perkiraan setelah pajak. Samakan dengan angka di rekening.</p>' : ''}<span class="lab">Masuk ke</span>${ixChips('ixaSet', 'wallet', f.wallet, ws)}` + date;
    btn = `Catat ${incomeLabel(a).toLowerCase()}`;
  } else if (ty === 'deposito') {
    const early = a.maturity && a.maturity > T();
    h = `<p class="confirm-text" style="margin-top:0">Pokok <b>${rp(p.units)}</b> dicairkan.${early ? ` Jatuh tempo masih ${ixLeft(daysLeft(a, T()))} (${ixD(a.maturity)}): bunga periode berjalan biasanya hangus dan bank bisa mengenakan denda.` : ''}</p>` + ixMoney(f, 'ixaFee', 'Denda / biaya pencairan (opsional)') + `<span class="lab">Masuk ke</span>${ixChips('ixaSet', 'wallet', f.wallet, ws)}` + date;
    btn = 'Catat pencairan';
  } else if (ty === 'obligasi') {
    h = ixMoney(f, 'ixaAmt', buy ? 'Nominal dibeli' : `Nominal dijual · dimiliki ${rp(p.units)}`) + (buy ? '' : `<button class="chip sm ix-all" data-a="ixaAll">Semua ${rp(p.units)}</button>`)
      + ixNumF(f, 'ixaPct', `Harga ${buy ? 'beli' : 'jual'} (% dari nominal)`, '100', buy ? '100' : ixDec(a.price * 100)) + ixMoney(f, 'ixaFee', buy ? 'Biaya beli (opsional)' : 'Biaya + pajak jual (opsional)') + wal(buy ? 'Dibayar dari' : 'Masuk ke') + date;
  } else if (ty === 'reksadana') {
    h = (buy ? ixMoney(f, 'ixaAmt', 'Nominal dibeli') : ixSeg('ixaSet', 'mode', f.mode, [['rp', 'Nominal Rp'], ['unit', 'Jumlah unit']]) + (f.mode === 'rp' ? ixMoney(f, 'ixaAmt', 'Nominal dijual (yang diterima)') : ixNumF(f, 'ixaUnits', `Unit dijual · dimiliki ${unitsLabel(a, p.units)}`)) + `<button class="chip sm ix-all" data-a="ixaAll">Jual semua</button>`)
      + ixNumF(f, 'ixaPrice', `NAB per unit saat ${buy ? 'beli' : 'jual'}`, '0', ixDec(a.price)) + (buy ? ixNumF(f, 'ixaUnits', 'Unit didapat (opsional)', 'dihitung otomatis') : '') + wal(buy ? 'Dibayar dari' : 'Masuk ke') + date;
  } else {
    const rpMode = buy && f.mode === 'rp';
    h = (buy ? `<span class="lab">Cara isi</span>${ixSeg('ixaSet', 'mode', f.mode, [['gram', 'Gram'], ['rp', 'Nominal Rp']])}` : '')
      + (rpMode ? ixMoney(f, 'ixaAmt', 'Nominal dibeli') : ixNumF(f, 'ixaUnits', buy ? 'Berat (gram)' : `Berat dijual (gram) · dimiliki ${unitsLabel(a, p.units)}`)) + (buy ? '' : `<button class="chip sm ix-all" data-a="ixaAll">Jual semua</button>`)
      + ixNumF(f, 'ixaPrice', buy ? 'Harga beli per gram' : 'Harga buyback per gram', '0', ixDec(a.price)) + (rpMode ? '' : ixMoney(f, 'ixaFee', buy ? 'Biaya (ongkos cetak/admin, opsional)' : 'Biaya / potongan (opsional)')) + wal(buy ? 'Dibayar dari' : 'Masuk ke') + date;
  }
  return h + '<p class="form-note ix-prev" id="ixaSum"></p>' + `<button class="primary" data-a="ixaSave"><i data-lucide="check"></i>${btn}</button>`;
}
/** Reads the action form: { err } or { tx | price, msg }. */
function ixaBuild() {
  const a = ixAsset(IXA.id); if (!a) return { err: 'Aset tidak ditemukan' };
  const p = position(a, ALLTX()), k = IXA.kind, ty = a.type, w = IXA.wallet, buy = k === 'buy';
  const amt = Number(digitsOnly($('ixaAmt')?.value || '')) || 0, fee = Number(digitsOnly($('ixaFee')?.value || '')) || 0;
  const units = IXA.all ? p.units : num($('ixaUnits')?.value), price = num($('ixaPrice')?.value), pc = num($('ixaPct')?.value);
  let date = $('ixaDate')?.value || T(); if (date > T()) date = T();
  const tot = (tx) => `${buy ? 'Total dibayar' : 'Total diterima'}: <b>${rp(tx.amount)}</b>`;
  if (k === 'price') {
    if (ty === 'obligasi') return pc ? { price: pc / 100, msg: p.units ? `Nilai sekarang <b>${rp((p.units * pc) / 100)}</b>` : '' } : { err: 'Isi harganya dalam persen' };
    if (ty === 'reksadana' && IXA.mode === 'rp') { if (!amt) return { err: 'Isi total nilainya' }; if (!p.units) return { err: 'Belum ada unit yang dimiliki' }; return { price: amt / p.units, msg: `NAB per unit ≈ <b>${priceTxt(amt / p.units)}</b>` }; }
    return price ? { price, msg: p.units ? `Nilai sekarang <b>${rp(p.units * price)}</b>` : '' } : { err: 'Isi harganya dulu' };
  }
  if (k === 'inc') return amt ? { tx: incomeTx(a, amt, w, date), msg: '' } : { err: 'Isi jumlahnya dulu' };
  if (ty === 'deposito') return { tx: sellTx(a, p.units, 1, fee, w, date), msg: `Diterima di ${esc(W(w).name)}: <b>${rp(Math.max(0, p.units - fee))}</b>` };
  let tx;
  if (ty === 'obligasi') {
    const nom = IXA.all ? p.units : amt; if (!nom) return { err: 'Isi nominalnya' };
    if (!buy && nom > p.units + 0.5) return { err: `Maksimal ${rp(p.units)}` };
    tx = buy ? buyTx(a, nom, (pc || 100) / 100, fee, w, date) : sellTx(a, Math.min(nom, p.units), (pc || 100) / 100, fee, w, date);
  } else if (ty === 'reksadana') {
    if (!price) return { err: 'Isi NAB per unitnya' };
    if (buy) { if (!amt) return { err: 'Isi nominalnya' }; tx = buyByAmount(a, amt, price, 0, w, date, units); return { tx, msg: `${units ? '' : '≈ '}<b>${unitsLabel(a, tx.units)}</b> didapat` }; }
    if (IXA.mode === 'rp' && !IXA.all) { if (!amt) return { err: 'Isi nominalnya' }; tx = sellByAmount(a, amt, price, 0, w, date); if (tx.units > p.units + 1e-6) return { err: `Maksimal ${rp(p.units * price)} (${unitsLabel(a, p.units)})` }; return { tx, msg: `≈ <b>${unitsLabel(a, tx.units)}</b> dijual` }; }
    if (!units) return { err: 'Isi jumlah unitnya' }; if (units > p.units + 1e-6) return { err: `Maksimal ${unitsLabel(a, p.units)}` };
    tx = sellTx(a, Math.min(units, p.units), price, 0, w, date);
  } else {
    if (!price) return { err: 'Isi harga per gramnya' };
    if (buy && IXA.mode === 'rp') { if (!amt) return { err: 'Isi nominalnya' }; tx = buyByAmount(a, amt, price, 0, w, date); return { tx, msg: `≈ <b>${unitsLabel(a, tx.units)}</b> didapat`, cash: ixCash(w, tx.amount) }; }
    if (!units) return { err: 'Isi beratnya (gram)' };
    if (!buy && units > p.units + 1e-6) return { err: `Maksimal ${unitsLabel(a, p.units)}` };
    tx = buy ? buyTx(a, units, price, fee, w, date) : sellTx(a, Math.min(units, p.units), price, fee, w, date);
  }
  return { tx, msg: tot(tx), cash: buy ? ixCash(w, tx.amount) : '' };
}
function ixaSum() { const el = $('ixaSum'); if (!el || !IXA) return; const r = ixaBuild(); el.innerHTML = r.err ? '' : (r.msg || '') + (r.cash ? `<span class="brk-short"><i data-lucide="triangle-alert"></i>${esc(r.cash)}</span>` : ''); icons(); }
function ixaSave() {
  const r = ixaBuild(); if (r.err) { toast(r.err); return; } if (r.cash) { toast(r.cash); return; }
  let a = ixAsset(IXA.id); const k = IXA.kind;
  if (k === 'price') { store.saveAsset({ ...a, price: r.price, priceAt: new Date().toISOString() }); refresh(); sIxAsset(a.id); toast('Harga diperbarui'); return; }
  let tx = r.tx;
  if (k === 'inc' && (a.type === 'deposito' || a.type === 'obligasi')) { const m = matchPay(a, position(a, ALLTX()).units, tx.date); if (m) { tx = { ...tx, due: m.due }; store.saveAsset({ ...a, paidTo: m.due }); } }
  markFresh([store.addTx(tx)]);
  // a trade today sets the current price (NAB, bond price, gold buyback when selling)
  a = ixAsset(a.id);
  if ((k === 'buy' || k === 'sell') && a.type !== 'deposito' && !(a.type === 'emas' && k === 'buy' && a.price) && (tx.date === T() || !a.price)) store.saveAsset({ ...a, price: tx.unitPrice, priceAt: new Date().toISOString() });
  refresh(); sIxAsset(a.id);
  toast(k === 'inc' ? `${rp(tx.amount)} dicatat sebagai pemasukan` : a.type === 'deposito' ? `${rp(tx.amount)} dicairkan ke ${W(tx.to).name}` : k === 'buy' ? `Beli ${unitsLabel(a, tx.units)} dicatat` : `Jual ${unitsLabel(a, tx.units)} dicatat`);
}

/* ---------- maturity: extend or pay out ---------- */
let IXM = null;
function sIxMature(id) {
  const a = ixAsset(id); if (!a) return;
  const p = position(a, ALLTX()), fin = a.type === 'deposito' && a.payout === 'end' ? schedule(a, p.units).find((x) => x.last) : null;
  IXM = { id, f: { ixmAmt: fin ? fmtN(fin.net) : '', ixmRate: ixDec(a.rate) }, roll: a.type === 'deposito' ? a.roll || 'cair' : 'cair', wallet: ixPayW(a), tenor: a.tenor || 1 };
  if (a.payout !== 'end' && IXM.roll === 'aro+') IXM.roll = 'aro';
  sheetKey = 'ixm:' + id; openSheet('Jatuh tempo', `<div id="ixmBody">${ixmInner()}</div>`);
}
function ixmInner() {
  const a = ixAsset(IXM.id); if (!a) return '';
  const p = position(a, ALLTX()), t = ASSET_TYPES[a.type], f = IXM, end = a.payout === 'end';
  const top = `<div class="det-top"><span class="ic" style="--c:${t.c}"><i data-lucide="calendar-check"></i></span><div class="a">${money(p.units)}</div><p>${esc(a.name)} · jatuh tempo ${ixD(a.maturity)}</p></div>`;
  if (a.type === 'obligasi') return top + `<p class="confirm-text">Nominal <b>${rp(p.units)}</b> dikembalikan penerbit ke rekening Anda pada tanggal jatuh tempo. Kupon terakhir ${a.auto ? 'dicatat otomatis' : 'dicatat lewat Catat kupon'}.</p><span class="lab">Masuk ke</span>${ixChips('ixmSet', 'wallet', f.wallet, [...WL(), ...BRK()])}<button class="primary" data-a="ixmSave"><i data-lucide="check"></i>Catat pelunasan</button>`;
  const opt = (v, i, l, s) => `<button class="ix-opt ${f.roll === v ? 'on' : ''}" data-a="ixmSet" data-k="roll" data-v="${v}"><i data-lucide="${i}"></i><span><b>${l}</b><small>${s}</small></span></button>`;
  const opts = [opt('aro', 'repeat', 'Perpanjang', end ? 'Pokok tetap di deposito, bunganya masuk ke rekening' : 'Pokok tetap di deposito untuk periode baru')];
  if (end) opts.push(opt('aro+', 'trending-up', 'Perpanjang + bunga', 'Bunganya ditambahkan ke pokok'));
  opts.push(opt('cair', 'banknote', 'Cairkan', `Pokok${end ? ' dan bunga' : ''} masuk ke rekening`));
  const roll = f.roll !== 'cair', newMat = addMonthsISO(a.maturity, f.tenor);
  return top + `<span class="lab">Apa yang terjadi dengan deposito ini?</span><div class="ix-opts">${opts.join('')}</div>`
    + (end ? ixMoney(f, 'ixmAmt', 'Bunga periode ini (bersih)') + `<p class="form-note" style="margin-top:-4px">Perkiraan setelah pajak ${Math.round(taxOf(a) * 100)}%. Samakan dengan angka di bank.</p>` : '')
    + (roll ? ixNumF(f, 'ixmRate', 'Bunga periode baru (% per tahun)', '0', ixDec(a.rate)) + `<span class="lab">Tenor periode baru</span><div class="hscroll">${TENORS.map((n) => `<button class="chip ${f.tenor === n ? 'on' : ''}" data-a="ixmSet" data-k="tenor" data-v="${n}">${n} bulan</button>`).join('')}</div><p class="form-note">Jatuh tempo berikutnya ${longDate(newMat)}.</p>` : '')
    + (!roll || (end && f.roll === 'aro') ? `<span class="lab">${roll ? 'Bunga masuk ke' : 'Masuk ke'}</span>${ixChips('ixmSet', 'wallet', f.wallet, WL())}` : '')
    + `<button class="primary" data-a="ixmSave"><i data-lucide="check"></i>${roll ? 'Perpanjang' : 'Catat pencairan'}</button>`;
}
function ixmSave() {
  const a = ixAsset(IXM.id); if (!a) return; ixGrab(IXM, 'ixmBody');
  const d = a.maturity, made = [], cur = () => ixAsset(a.id);
  if (a.type === 'obligasi') {
    made.push(store.addTx({ ...sellTx(a, position(a, ALLTX()).units, 1, 0, IXM.wallet, d), note: `Pelunasan ${a.name}` }));
    store.saveAsset({ ...cur(), price: 1 }); markFresh(made); closeSheet(); refresh(); toast(`${rp(made[0].amount)} kembali ke ${W(IXM.wallet).name}`); return;
  }
  const int = a.payout === 'end' ? Number(digitsOnly(IXM.f.ixmAmt || '')) || 0 : 0;
  if (int > 0) made.push(store.addTx({ ...incomeTx(a, int, IXM.roll === 'aro+' ? invWallet(a.id) : IXM.wallet, d), due: d }));
  if (IXM.roll === 'cair') {
    made.push(store.addTx(sellTx(cur(), position(cur(), ALLTX()).units, 1, 0, IXM.wallet, d)));
    store.saveAsset({ ...cur(), paidTo: d });
    markFresh(made); closeSheet(); refresh(); toast(`Deposito dicairkan ke ${W(IXM.wallet).name}`); return;
  }
  const next = rollOver(cur(), num(IXM.f.ixmRate) || a.rate, IXM.tenor);
  store.saveAsset(next); if (made.length) markFresh(made);
  closeSheet(); refresh(); toast(`Diperpanjang sampai ${ixD(next.maturity)}`);
}

/* ---------- add / edit the asset itself ---------- */
function ixfInner() {
  const f = AF, ty = AF.type, edit = !!AF.id;
  const txt = (id, label, ph, extra = '') => `<span class="lab">${label}</span><input class="field" id="${id}" value="${ixv(f, id)}" placeholder="${ph}" autocomplete="off" ${extra}>`;
  const from = (label) => `<span class="lab">${label}</span>${ixChips('afSet', 'wallet', f.wallet, [...WL(), ...(ty === 'obligasi' ? BRK() : [])], ixOpenChip('afSet', 'wallet', f.wallet))}${f.wallet === '' ? IX_OPEN_NOTE : ''}`;
  const payTo = (label) => `<span class="lab">${label}</span>${ixChips('afSet', 'payTo', f.payTo || f.wallet || defaults().bank, [...WL(), ...(ty === 'obligasi' ? BRK() : [])])}`;
  const sw = (l, s) => `<button class="kv kv-btn ix-sw" data-a="afSet" data-k="auto" data-v="${f.auto ? '' : '1'}"><span><i data-lucide="sparkles"></i><span>${l}<small>${s}</small></span></span><span class="sw ${f.auto ? 'on' : ''}" role="switch" aria-checked="${!!f.auto}"><i></i></span></button>`;
  let h = '';
  if (ty === 'deposito') {
    h += txt('ixfName', 'Nama', 'mis. Deposito BSB', 'maxlength="32"');
    if (!edit) h += ixMoney(f, 'ixfAmt', 'Pokok') + from('Dari rekening');
    h += ixNumF(f, 'ixfRate', 'Bunga per tahun (%)', 'mis. 5,25')
      + `<span class="lab">Tenor</span><div class="hscroll">${TENORS.map((n) => `<button class="chip ${f.tenor === n ? 'on' : ''}" data-a="afSet" data-k="tenor" data-v="${n}">${n} bulan</button>`).join('')}</div>`
      + ixDateF(f, 'ixfStart', edit ? 'Mulai periode sekarang' : 'Tanggal mulai', edit ? '' : T()) + '<p class="form-note" id="ixfMat"></p>'
      + `<span class="lab">Bunga dibayar</span>${ixSeg('afSet', 'payout', f.payout, [['monthly', 'Tiap bulan'], ['end', 'Saat jatuh tempo']])}`
      + payTo('Bunga masuk ke')
      + `<span class="lab">Saat jatuh tempo, biasanya</span>${ixSeg('afSet', 'roll', f.roll, [['cair', 'Cairkan'], ['aro', 'Perpanjang'], ...(f.payout === 'end' ? [['aro+', 'Perpanjang + bunga']] : [])])}<p class="form-note">Saat jatuh tempo aplikasi tetap bertanya dulu. Ini hanya pilihan awalnya.</p>`
      + `<span class="lab">Pajak bunga</span>${ixSeg('afSet', 'tax', f.tax ?? 0.2, [[0.2, '20%'], [0, '0% (bebas pajak)']])}<p class="form-note">Bunga deposito dipotong pajak 20%, kecuali total simpanan Anda di bank itu tidak lebih dari Rp7,5 juta.</p>`
      + sw('Catat bunga otomatis', 'Tercatat sendiri di tanggalnya dengan perkiraan bersih, bisa diubah');
  } else if (ty === 'obligasi') {
    h += txt('ixfCode', 'Seri', 'mis. ORI025, SBR013', 'maxlength="12" autocapitalize="characters" style="text-transform:uppercase"');
    if (!edit) h += ixMoney(f, 'ixfAmt', 'Nominal') + ixNumF(f, 'ixfPct', 'Harga beli (% dari nominal)', '100', '100') + ixMoney(f, 'ixfFee', 'Biaya beli (opsional)') + from('Dibayar dari');
    h += ixDateF(f, 'ixfStart', 'Tanggal beli (setelmen)', edit ? '' : T())
      + ixNumF(f, 'ixfRate', 'Kupon per tahun (%)', 'mis. 6,25')
      + `<span class="lab">Kupon dibayar tiap tanggal</span><input class="field" id="ixfPayDay" inputmode="numeric" maxlength="2" value="${ixv(f, 'ixfPayDay')}" placeholder="mis. 15" autocomplete="off"><p class="form-note" style="margin-top:-4px">ORI tanggal 15; SBR, ST, dan SR tanggal 10. Terisi sendiri dari serinya.</p>`
      + ixDateF(f, 'ixfMat', 'Tanggal jatuh tempo', '', false)
      + payTo('Kupon masuk ke')
      + `<span class="lab">Pajak kupon</span>${ixSeg('afSet', 'tax', f.tax ?? 0.1, [[0.1, '10%'], [0, '0%']])}`
      + sw('Catat kupon otomatis', 'Tercatat sendiri tiap bulan dengan perkiraan bersih, bisa diubah');
  } else if (ty === 'reksadana') {
    h += txt('ixfName', 'Nama produk', 'mis. Sucorinvest Money Market Fund', 'maxlength="40"')
      + `<span class="lab">Jenis (opsional)</span><div class="hscroll">${Object.entries(RD_KIND).map(([k, l]) => `<button class="chip ${f.kind === k ? 'on' : ''}" data-a="afSet" data-k="kind" data-v="${f.kind === k ? '' : k}">${l}</button>`).join('')}</div>`;
    if (!edit) h += ixMoney(f, 'ixfAmt', 'Nominal dibeli') + ixNumF(f, 'ixfPrice', 'NAB per unit saat beli', 'mis. 1.523,45') + ixNumF(f, 'ixfUnits', 'Unit didapat (opsional)', 'dihitung otomatis') + from('Dibayar dari') + ixDateF(f, 'ixfDate', 'Tanggal beli');
  } else {
    h += txt('ixfName', 'Nama', 'mis. Emas Antam, Tabungan Emas Pegadaian', 'maxlength="32"') + `<span class="lab">Jenis</span>${ixSeg('afSet', 'kind', f.kind || 'fisik', [['fisik', 'Emas fisik'], ['digital', 'Emas digital']])}`;
    if (!edit) h += `<span class="lab">Cara isi pembelian</span>${ixSeg('afSet', 'mode', f.mode, [['gram', 'Gram'], ['rp', 'Nominal Rp']])}`
      + (f.mode === 'rp' ? ixMoney(f, 'ixfAmt', 'Nominal dibeli') : ixNumF(f, 'ixfUnits', 'Berat (gram)', 'mis. 5')) + ixNumF(f, 'ixfPrice', 'Harga beli per gram', 'mis. 1.950.000')
      + (f.mode === 'rp' ? '' : ixMoney(f, 'ixfFee', 'Biaya (ongkos cetak/admin, opsional)')) + from('Dibayar dari') + ixDateF(f, 'ixfDate', 'Tanggal beli');
    h += ixNumF(f, 'ixfBuyback', `Harga buyback sekarang per gram${edit ? '' : ' (opsional)'}`, edit ? '0' : 'sama dengan harga beli');
  }
  return h + '<p class="form-note ix-prev" id="ixfPrev"></p>' + `<button class="primary" data-a="ixfSave"><i data-lucide="check"></i>${edit ? 'Simpan' : `Tambah ${ASSET_TYPES[ty].n.split(' ')[0].toLowerCase()}`}</button>` + (edit ? '<button class="danger" data-a="afDelete">Hapus aset ini</button>' : '');
}
/** Reads the add / edit form: { err } or { asset, tx, msg }. */
function ixfBuild() {
  ixGrab(AF, 'afBody');
  const f = AF.f, ty = AF.type, old = AF.id ? ixAsset(AF.id) : null, now = new Date().toISOString();
  const amt = Number(digitsOnly(f.ixfAmt || '')) || 0, fee = Number(digitsOnly(f.ixfFee || '')) || 0;
  const rate = num(f.ixfRate), pct = num(f.ixfPct) || 100, price = num(f.ixfPrice), units = num(f.ixfUnits), bb = num(f.ixfBuyback);
  const start = f.ixfStart || '', name = (f.ixfName || '').trim().replace(/\s+/g, ' '), code = (f.ixfCode || '').toUpperCase().replace(/[^A-Z0-9-]/g, '');
  let date = (ty === 'deposito' || ty === 'obligasi' ? start : f.ixfDate) || T(); if (date > T()) date = T();
  const base = old ? { ...old } : { id: store.newRuleId(), type: ty, code: '', price: 1, priceAt: '', createdAt: Date.now(), broker: '', v: 2 };
  const w = AF.wallet, payTo = ixHasW(AF.payTo) ? AF.payTo : ixHasW(w) ? w : defaults().bank;
  let a, tx = null, msg = '';
  if (ty === 'deposito') {
    a = { ...base, name: name || 'Deposito', rate, tenor: AF.tenor, start, maturity: start && AF.tenor ? addMonthsISO(start, AF.tenor) : '', payout: AF.payout, roll: AF.payout !== 'end' && AF.roll === 'aro+' ? 'aro' : AF.roll, payTo, tax: AF.tax ?? 0.2, auto: !!AF.auto, price: 1 };
    const pokok = old ? position(old, ALLTX()).units : amt, s = schedule(a, pokok);
    if (s.length) { const tot = s.reduce((x, y) => x + y.net, 0); msg = a.payout === 'end' ? `Bunga bersih saat jatuh tempo ≈ <b>${rp(tot)}</b>` : `Bunga bersih ≈ <b>${rp(s[Math.min(1, s.length - 1)].net)}</b>/bulan · ≈ ${rp(tot)} sampai jatuh tempo`; }
    if (!old && !amt) return { err: 'Isi pokoknya', msg };
    if (!rate) return { err: 'Isi bunga per tahun', msg }; if (!AF.tenor) return { err: 'Pilih tenornya', msg }; if (!start) return { err: 'Isi tanggal mulainya', msg };
    if (!old) tx = buyTx(a, amt, 1, 0, w, date);
  } else if (ty === 'obligasi') {
    const payDay = Math.min(31, Number(digitsOnly(f.ixfPayDay || '')) || sbnPayDay(code) || (start ? Number(start.slice(8, 10)) : 0));
    a = { ...base, name: code || 'Obligasi', code, rate, start, maturity: f.ixfMat || '', payDay, payTo, tax: AF.tax ?? 0.1, auto: !!AF.auto, price: old ? old.price || 1 : pct / 100, priceAt: old ? old.priceAt : now };
    const nom = old ? position(old, ALLTX()).units : amt, s = schedule(a, nom);
    if (s.length) msg = `Kupon bersih ≈ <b>${rp(s.find((x) => !x.last && x.gross >= s[s.length - 1].gross)?.net || s[0].net)}</b>/bulan`;
    if (!old && amt) msg += `${msg ? ' · ' : ''}total dibayar ${rp(Math.round((amt * pct) / 100 + fee))}`;
    if (!code) return { err: 'Isi serinya, mis. ORI025', msg }; if (!old && !amt) return { err: 'Isi nominalnya', msg };
    if (!rate) return { err: 'Isi kupon per tahun', msg }; if (!a.maturity) return { err: 'Isi tanggal jatuh tempo', msg };
    if (start && a.maturity <= start) return { err: 'Jatuh tempo harus setelah tanggal beli', msg };
    if (!old) tx = buyTx(a, amt, pct / 100, fee, w, date);
  } else if (ty === 'reksadana') {
    a = { ...base, name, kind: AF.kind || '', price: old ? old.price : price, priceAt: old ? old.priceAt : now };
    if (!old && amt && price) { tx = buyByAmount(a, amt, price, 0, w, date, units); msg = `${units ? '' : '≈ '}<b>${unitsLabel(a, tx.units)}</b> didapat`; }
    if (!name) return { err: 'Isi nama produknya', msg };
    if (!old && !amt) return { err: 'Isi nominal yang dibeli', msg }; if (!old && !price) return { err: 'Isi NAB per unit saat beli', msg };
  } else {
    a = { ...base, name, kind: AF.kind || 'fisik', price: bb || (old ? old.price : price), priceAt: bb || !old ? now : old.priceAt };
    if (!old && price) {
      if (AF.mode === 'rp' && amt) { tx = buyByAmount(a, amt, price, 0, w, date); msg = `≈ <b>${unitsLabel(a, tx.units)}</b> didapat`; }
      else if (AF.mode !== 'rp' && units) { tx = buyTx(a, units, price, fee, w, date); msg = `Total dibayar <b>${rp(tx.amount)}</b>`; }
    }
    if (!name) return { err: 'Isi namanya dulu', msg };
    if (!old && !price) return { err: 'Isi harga beli per gram', msg }; if (!old && !tx) return { err: AF.mode === 'rp' ? 'Isi nominal yang dibeli' : 'Isi beratnya (gram)', msg };
  }
  if (tx) { const c = ixCash(w, tx.amount); if (c) return { err: c, msg }; }
  return { asset: a, tx, msg };
}
function ixfPrev() {
  const r = ixfBuild(), el = $('ixfPrev'); if (el) el.innerHTML = r.msg || '';
  const m = $('ixfMat'); if (m && AF.type === 'deposito') { const s = AF.f.ixfStart; m.innerHTML = s && AF.tenor ? `Jatuh tempo <b>${longDate(addMonthsISO(s, AF.tenor))}</b>` : ''; }
}
function ixfSave() {
  const r = ixfBuild(); if (r.err) { toast(r.err); return; }
  const old = AF.id ? ixAsset(AF.id) : null, y = addDays(T(), -1);
  let a = r.asset;
  // automatic interest starts from today: what was paid before is already in the account balance
  if (a.auto && (!old || !old.auto) && (a.type === 'deposito' || a.type === 'obligasi')) a = { ...a, paidTo: a.paidTo && a.paidTo > y ? a.paidTo : y };
  store.saveAsset(a);
  if (r.tx) markFresh([store.addTx(r.tx)]);
  if (!old && !invShown().includes(a.type)) store.setSetting('investTypes', [...invShown(), a.type]);
  refresh(); IF = null; sIxAsset(a.id); toast(old ? 'Data disimpan' : `${a.name} ditambahkan`);
}
/** Form state for an asset of the new kinds (see sAssetForm). */
function ixfState(a) {
  if (!a) return { f: {}, wallet: defaults().bank, payTo: '', tenor: 6, payout: 'monthly', roll: 'aro', tax: undefined, auto: true, kind: '', mode: 'gram' };
  const firstBuy = ALLTX().filter((t) => t.inv === a.id && t.to === invWallet(a.id)).map((t) => t.date).sort()[0] || '';
  return { f: { ixfName: a.name, ixfCode: a.code, ixfRate: ixDec(a.rate), ixfStart: a.start || firstBuy, ixfMat: a.maturity || '', ixfPayDay: a.payDay ? String(a.payDay) : '', ixfBuyback: a.type === 'emas' ? ixDec(a.price) : '' },
    wallet: defaults().bank, payTo: a.payTo || '', tenor: a.tenor || 0, payout: a.payout || 'monthly', roll: a.roll || 'cair', tax: a.tax, auto: a.auto ?? true, kind: a.kind || '', mode: 'gram' };
}

/* ---------- edit an investment transaction ---------- */
let IXE = null;
const ixeNom = (a) => a.type === 'deposito' || a.type === 'obligasi';
function sIxEdit(id) {
  const t = ALLTX().find((x) => x.id === id), a = t && ixAsset(t.inv); if (!t) return; if (!a) { toast('Asetnya sudah dihapus'); return; }
  const kind = t.type === 'in' ? 'inc' : t.to === invWallet(a.id) ? 'buy' : 'sell', lot = ASSET_TYPES[a.type].lot || 1;
  const fee = kind === 'buy' ? t.amount - (t.units || 0) * (t.unitPrice || 0) : kind === 'sell' ? (t.units || 0) * (t.unitPrice || 0) - t.amount : 0;
  IXE = { id, kind, fee, wallet: kind === 'buy' ? (t.wallet === INV_OPEN ? '' : t.wallet) : kind === 'sell' ? t.to : t.wallet === invWallet(a.id) ? 'cap' : t.wallet,
    f: { ixeAmt: fmtN(t.amount), ixeDate: t.date, ixeNom: kind !== 'inc' && ixeNom(a) ? fmtN(t.units) : '', ixeUnits: kind !== 'inc' && !ixeNom(a) ? ixDec((t.units || 0) / lot, Math.max(4, ASSET_TYPES[a.type].decimals)) : '',
      ixePrice: kind === 'inc' ? '' : a.type === 'obligasi' ? ixDec((t.unitPrice || 0) * 100) : ixDec(t.unitPrice, 8) } };
  sheetKey = 'ixe:' + id; openSheet('Ubah transaksi', `<div id="ixeBody">${ixeInner()}</div>`); ixeSum();
}
function ixeInner() {
  const t = ALLTX().find((x) => x.id === IXE.id), a = t && ixAsset(t.inv); if (!a) return '';
  const ty = ASSET_TYPES[a.type], k = IXE.kind, f = IXE, brk = a.broker && W(a.broker).group === 'Sekuritas' ? [W(a.broker)] : [];
  const ws = [...brk, ...WL(), ...BRK().filter((w) => !brk.some((b) => b.id === w.id) && a.type === 'obligasi')];
  let h = `<p class="confirm-text" style="margin-top:0">${esc(t.note)}</p>`;
  if (k === 'inc') h += ixMoney(f, 'ixeAmt', 'Jumlah diterima (bersih)') + `<span class="lab">Masuk ke</span>${ixChips('ixeSet', 'wallet', f.wallet, ws, a.type === 'deposito' ? `<button class="chip ${f.wallet === 'cap' ? 'on' : ''}" data-a="ixeSet" data-k="wallet" data-v="cap"><i data-lucide="trending-up"></i>Ditambahkan ke pokok</button>` : '')}`;
  else {
    const ul = a.type === 'deposito' ? 'Pokok' : a.type === 'obligasi' ? 'Nominal' : ty.lot ? `Jumlah lot (1 lot = ${ty.lot} lembar)` : `Jumlah ${ty.unit}`;
    const pl = a.type === 'obligasi' ? 'Harga (% dari nominal)' : a.type === 'reksadana' ? 'NAB per unit' : ty.lot ? 'Harga per lembar' : `Harga per ${ty.unit}`;
    h += (ixeNom(a) ? ixMoney(f, 'ixeNom', ul) : ixNumF(f, 'ixeUnits', ul)) + (a.type === 'deposito' ? '' : ixNumF(f, 'ixePrice', pl))
      + ixMoney(f, 'ixeAmt', k === 'buy' ? 'Total dibayar (termasuk biaya)' : 'Total diterima (setelah biaya)') + '<p class="form-note ix-prev" id="ixeSum" style="margin-top:-4px"></p>'
      + `<span class="lab">${k === 'buy' ? 'Dibayar dari' : 'Masuk ke'}</span>${ixChips('ixeSet', 'wallet', f.wallet, ws, k === 'buy' ? ixOpenChip('ixeSet', 'wallet', f.wallet) : '')}`;
  }
  return h + ixDateF(f, 'ixeDate', 'Tanggal') + '<button class="primary" data-a="ixeSave"><i data-lucide="check"></i>Simpan perubahan</button>';
}
function ixeRead() {
  const t = ALLTX().find((x) => x.id === IXE.id), a = t && ixAsset(t.inv); if (!a) return null;
  const lot = ASSET_TYPES[a.type].lot || 1, units = ixeNom(a) ? Number(digitsOnly($('ixeNom')?.value || '')) || 0 : num($('ixeUnits')?.value) * lot;
  const price = a.type === 'deposito' ? 1 : a.type === 'obligasi' ? num($('ixePrice')?.value) / 100 : num($('ixePrice')?.value);
  return { t, a, units, price, amount: Number(digitsOnly($('ixeAmt')?.value || '')) || 0 };
}
/** Units or price changed: the total follows, keeping the same fee. */
function ixeLive() {
  const r = ixeRead(); if (!r || IXE.kind === 'inc' || !r.units || !r.price) return ixeSum();
  const v = Math.max(0, Math.round(r.units * r.price + (IXE.kind === 'buy' ? IXE.fee : -IXE.fee))), el = $('ixeAmt'); if (el) el.value = fmtN(v);
  ixeSum();
}
function ixeSum() {
  const el = $('ixeSum'), r = ixeRead(); if (!el || !r || IXE.kind === 'inc') return;
  const fee = Math.round(IXE.kind === 'buy' ? r.amount - r.units * r.price : r.units * r.price - r.amount);
  el.innerHTML = r.units && r.price ? (Math.abs(fee) >= 1 ? `${fee > 0 ? `Biaya ${rp(fee)}` : `Selisih ${rp(fee)}`} · ` : '') + `${unitsLabel(r.a, r.units)} × ${r.a.type === 'obligasi' ? ixPct(r.price * 100) : priceTxt(r.price)}` : '';
}
function ixeSave() {
  const r = ixeRead(); if (!r) return; const { t, a } = r;
  let date = $('ixeDate')?.value || t.date; if (date > T()) date = T();
  let patch;
  if (IXE.kind === 'inc') {
    if (!r.amount) { toast('Isi jumlahnya dulu'); return; }
    const cap = IXE.wallet === 'cap';
    patch = { amount: r.amount, date, est: false, wallet: cap ? invWallet(a.id) : IXE.wallet, units: cap ? r.amount / (a.price || 1) : undefined };
  } else {
    if (!r.units) { toast('Isi jumlahnya dulu'); return; } if (!r.price) { toast('Isi harganya dulu'); return; } if (!r.amount) { toast('Isi totalnya dulu'); return; }
    patch = { units: r.units, unitPrice: r.price, amount: r.amount, date, est: false, ...(IXE.kind === 'buy' ? { wallet: IXE.wallet || INV_OPEN } : { to: IXE.wallet }) };
  }
  if (IXE.kind === 'buy' && IXE.wallet && W(IXE.wallet).group === 'Sekuritas') { const k = W(IXE.wallet), avail = bal(k) + (t.wallet === k.id ? t.amount : 0); if (r.amount > avail + 0.5) { toast(`Kas ${k.name} hanya ${rp(avail)} untuk pembelian ini`); return; } }
  if (oversold(a, ALLTX().map((x) => (x.id === t.id ? { ...x, ...patch } : x)))) { toast('Setelah diubah, ada penjualan yang melebihi jumlah yang dimiliki saat itu'); return; }
  store.updateTx(t.id, patch); closeSheet(); refresh(); IF = null; later(320, () => sAsset(a.id)); toast('Transaksi diubah');
}

/* ---------- keeping records up to date ---------- */
/** Old deposito / bond records into the rupiah format (once per asset). */
function ixMigrate() {
  let n = 0;
  for (const a of ASSETS().slice()) {
    const m = migrateAsset(a, ALLTX()); if (!m) continue;
    for (const t of m.txs) store.updateTx(t.id, { units: t.units, unitPrice: t.unitPrice, sub: t.sub });
    store.saveAsset(m.asset); n += m.txs.length + (a.type === 'deposito' || a.type === 'obligasi' ? 1 : 0);
  }
  return n;
}
/** Record interest and coupons that fell due. Ids are fixed per date, so two devices never record one twice. */
function ixRun() {
  const made = [];
  for (const a of ASSETS().slice()) {
    if (!a.auto || needsDetails(a)) continue;
    const p = position(a, ALLTX()); if (!p.units) continue;
    const pays = duePays(a, p.units, T()); if (!pays.length) continue;
    const to = ixPayW(a);
    for (const x of pays) {
      const tx = { ...incomeTx(a, x.net, to, x.due), id: `ix-${a.id}-${x.due}`, due: x.due, est: true, createdAt: Date.now(), updatedAt: Date.now() };
      if (x.net > 0 && store.addTxWithId(tx)) made.push(tx);
    }
    store.saveAsset({ ...ixAsset(a.id), paidTo: pays[pays.length - 1].due });
  }
  if (made.length) { markFresh(made); toast(made.length === 1 ? `${made[0].note} ${rp(made[0].amount)} dicatat otomatis` : `${made.length} bunga/kupon dicatat otomatis`); }
  return made.length;
}

/* ================= Excel export ================= */
let EX = { range: 'month' };
function exPeriod(range) {
  const mk = S.mk || T().slice(0, 7);
  if (range === 'month') return { from: mk + '-01', to: `${mk}-${pad(daysIn(mk))}`, label: monthName(mk), file: mk };
  if (range === 'year') { const y = mk.slice(0, 4); return { from: y + '-01-01', to: y + '-12-31', label: 'Tahun ' + y, file: y }; }
  const ds = TX().map((t) => t.date).sort(), a = ds[0] || T(), b = ds[ds.length - 1] || T();
  return { from: a, to: b, label: `Semua data (${dayLabel(a, '')} – ${dayLabel(b, '')})`, file: 'semua-' + T() };
}
function exInner() {
  const p = exPeriod(EX.range), n = TX().filter((t) => t.date >= p.from && t.date <= p.to).length, mk = S.mk || T().slice(0, 7);
  return `<p class="confirm-text">File <b>.xlsx</b> berisi 3 lembar: <b>Ringkasan</b>, <b>Transaksi</b>, dan <b>Per kategori</b>. Bisa dibuka di Excel, Google Sheets, atau Numbers.</p>
    <div class="seg" id="exRange" style="margin-bottom:12px"><span class="pill"></span>${[['month', monthName(mk)], ['year', 'Tahun ' + mk.slice(0, 4)], ['all', 'Semua']].map(([k, l]) => `<button class="${EX.range === k ? 'on' : ''}" data-a="exRange" data-v="${k}">${esc(l)}</button>`).join('')}</div>
    <p class="form-note">${n ? `${n.toLocaleString('id-ID')} transaksi · ${esc(p.label)}` : 'Belum ada transaksi di periode ini.'}</p>
    <button class="primary" data-a="exGo" ${n ? '' : 'disabled'}><i data-lucide="file-down"></i>Buat file Excel</button>`;
}
function sExport() { EX = { range: 'month' }; openSheet('Ekspor ke Excel', `<div id="exBody">${exInner()}</div>`); later(60, () => placePill($('exRange'))); }
async function exportExcel(p) {
  try {
    const { buildSheets, toXlsx } = await import('./excel.ts');
    const blob = await toXlsx(buildSheets(TX(), WL(), p, (w) => bal(w), [store.data.settings.name, isPersonal() ? '' : 'Buku ' + BOOKS[BK()].n].filter(Boolean).join(' · ')));
    const file = new File([blob], `do-it-dip-${p.file}.xlsx`, { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    closeSheet(); await saveFile(file, 'Rekap Do it Dip', 'File Excel siap disimpan');
  } catch (e) { console.error(e); toast('Gagal membuat file Excel. Coba lagi.'); }
}

/* ================= online backup (Supabase) ================= */
const C = { state: 'idle', err: '', timer: null, form: { mode: 'in', email: '', busy: false, err: '', info: '' } };
const cloudOn = () => !!store.data.settings.cloudEmail;
const ts = (s) => (s ? Date.parse(s) : 0);
function ago(iso) {
  if (!iso) return 'belum pernah';
  const s = Math.round((Date.now() - Date.parse(iso)) / 1000);
  if (s < 60) return 'baru saja'; if (s < 3600) return `${Math.round(s / 60)} menit lalu`; if (s < 86400) return `${Math.round(s / 3600)} jam lalu`;
  return longDate(todayStr(new Date(iso)));
}
function cloudCardHTML() {
  const set = store.data.settings;
  if (!cloudOn()) return `<div class="card"><h4>Cadangan online <span class="status">Belum tersambung</span></h4>
    <p class="about" style="margin:0 0 10px">Cadangkan otomatis setiap ada perubahan, lalu buka data yang sama di laptop atau HP lain. Masuk dengan email dan kata sandi.</p>
    <button class="btn2 primaryish" style="width:100%" data-a="cloudConnect"><i data-lucide="cloud-upload"></i>Hubungkan dengan email</button></div>`;
  const st = C.state === 'syncing' ? ['Menyinkronkan…', ''] : C.state === 'error' ? ['Gagal', 'bad'] : set.cloudDirty ? ['Belum terkirim', 'warn'] : ['Tersinkron', 'good'];
  return `<div class="card"><h4>Cadangan online <span class="status ${st[1]}" id="cloudStatus">${st[0]}</span></h4>
    <p class="about" style="margin:0">Tersambung sebagai <b>${esc(set.cloudEmail)}</b>. Disinkronkan ${ago(set.cloudLastSync)}.${C.state === 'error' ? `<br><span style="color:var(--out)">${esc(C.err)}</span>` : ''}</p>
    <div class="btn-row"><button class="btn2" data-a="cloudSync"><i data-lucide="refresh-cw"></i>Sinkronkan sekarang</button><button class="btn2" data-a="cloudOut"><i data-lucide="log-out"></i>Putuskan</button></div>
    <button class="btn2 wide" data-a="pwOpen" style="margin-top:8px"><i data-lucide="key-round"></i>Ganti kata sandi</button></div>`;
}
const newForm = (mode = 'in', email = '') => ({ mode, email, busy: false, err: '', info: '' });
function cloudFormHTML() {
  const f = C.form, up = f.mode === 'up';
  return `<div class="seg" id="clSeg" style="margin-bottom:14px"><span class="pill"></span><button class="${up ? '' : 'on'}" data-a="cloudMode" data-v="in">Masuk</button><button class="${up ? 'on' : ''}" data-a="cloudMode" data-v="up">Buat akun</button></div>
    <span class="lab">Email</span><input class="field" id="clEmail" type="email" inputmode="email" autocomplete="username" autocapitalize="off" spellcheck="false" placeholder="nama@email.com" value="${esc(f.email)}">
    <span class="lab">Kata sandi</span><input class="field" id="clPw" type="password" autocomplete="${up ? 'new-password' : 'current-password'}" placeholder="${up ? 'Minimal 8 karakter' : 'Kata sandi akun'}">
    ${f.err ? `<p class="form-note" style="color:var(--out)">${esc(f.err)}</p>` : f.info ? `<p class="form-note" style="color:var(--in)">${esc(f.info)}</p>` : `<p class="form-note">${up ? 'Akun ini hanya untuk cadangan Do it Dip di proyek Supabase Anda sendiri. Simpan kata sandinya di iCloud Keychain supaya terisi otomatis.' : 'Pakai email dan kata sandi yang sama di iPhone dan laptop.'}</p>`}
    <button class="primary" data-a="cloudAuth" ${f.busy ? 'disabled' : ''}><i data-lucide="${up ? 'user' : 'log-in'}"></i>${f.busy ? 'Memproses…' : up ? 'Buat akun & sambungkan' : 'Masuk'}</button>`;
}
function redrawCloudForm() {
  if (S.ob && S.ob.step === 'cloud') { renderOnb(); }
  else { const b = document.querySelector('#layer .sheet-body'); if (b) { b.innerHTML = cloudFormHTML(); icons(); } }
  placePill($('clSeg'));
  later(80, () => (C.form.email ? $('clPw') : $('clEmail'))?.focus());
}
function redrawCloudCard() { if (PANELS[3]) { const sc = PANELS[3].scrollTop; renderPanel(3); icons(); PANELS[3].scrollTop = sc; } }
function markDirty() {
  if (!cloudOn()) return;
  if (!store.data.settings.cloudDirty) { store.setSetting('cloudDirty', true); redrawCloudCard(); }
  clearTimeout(C.timer); C.timer = setTimeout(() => pushNow(), 4000);
}
async function pushNow() {
  if (!cloudOn() || C.state === 'syncing') return;
  clearTimeout(C.timer); C.state = 'syncing'; redrawCloudCard();
  try { const at = await cloud.push(store.exportAll()); store.setSetting('cloudLastSync', at); store.setSetting('cloudDirty', false); C.state = 'ok'; C.err = ''; }
  catch (e) { C.state = 'error'; C.err = cloud.cloudError(e); console.error(e); }
  redrawCloudCard();
}
async function applyCloud() {
  const r = await cloud.pull(); if (!r) return false;
  const err = store.checkBackup(r.backup); if (err) throw new Error(err);
  await store.importAll(r.backup);
  store.setSetting('cloudLastSync', r.updated_at); store.setSetting('cloudDirty', false);
  afterDataReset(); return true;
}
/** Bring this device and the cloud copy in line: pull when only the cloud changed, push when only this device changed, ask when both did. */
async function syncNow(manual) {
  if (!cloudOn() || C.state === 'syncing') return;
  C.state = 'syncing'; redrawCloudCard(); let conflict = false;
  try {
    const m = await cloud.meta(), s = store.data.settings;
    C.state = 'idle';
    if (!m) { await pushNow(); if (manual && C.state === 'ok') toast('Cadangan online dibuat'); return; }
    const cloudNewer = ts(m.updated_at) > ts(s.cloudLastSync);
    if (cloudNewer && (!s.cloudDirty || TX().length === 0)) { await applyCloud(); C.state = 'ok'; toast(`Data diperbarui dari ${m.device || 'cloud'} (${m.tx_count} transaksi)`); }
    else if (cloudNewer) { conflict = true; sConflict(m); }
    else if (s.cloudDirty) { await pushNow(); }
    else { C.state = 'ok'; if (manual) toast('Sudah tersinkron'); }
  } catch (e) { C.state = 'error'; C.err = cloud.cloudError(e); console.error(e); }
  redrawCloudCard();
  if (!conflict) runRecurring(); // after pulling, so two devices don't both record the same due item
}
function sConflict(m) {
  openSheet('Data berbeda', `<p class="confirm-text">Data di perangkat ini dan di cloud sama-sama berubah sejak sinkron terakhir, jadi saya tidak menimpa salah satunya tanpa izin. Pilih yang ingin dipakai:</p>
    <div class="list">
      <button class="tx" data-a="conflictCloud"><span class="ic" style="--c:#3D8BFF"><i data-lucide="cloud-download"></i></span><span class="tx-main"><b>Pakai data cloud</b><small>${m.tx_count} transaksi · dari ${esc(m.device || 'perangkat lain')} · ${ago(m.updated_at)}</small></span></button>
      <button class="tx" data-a="conflictLocal"><span class="ic" style="--c:#13A894"><i data-lucide="cloud-upload"></i></span><span class="tx-main"><b>Pakai data perangkat ini</b><small>${TX().length} transaksi · menimpa data cloud</small></span></button>
    </div><p class="form-note" style="margin-top:12px">Yang tidak dipilih akan ditimpa. Kalau ragu, ekspor cadangan manual dulu dari Lainnya.</p>`);
}
async function afterCloudLogin(email) {
  store.setSetting('cloudEmail', email); store.setSetting('cloudLastSync', ''); store.setSetting('cloudDirty', TX().length > 0);
  C.form = newForm();
  if (S.ob) {
    try {
      const m = await cloud.meta();
      if (m && (await applyCloud())) { S.ob = null; toast(`Data dipulihkan dari cloud (${m.tx_count} transaksi)`); return; }
      toast('Belum ada cadangan di akun ini. Lanjutkan pengaturan awal.'); S.ob.step = 0; renderOnb();
    } catch (e) { toast(cloud.cloudError(e)); S.ob.step = 0; renderOnb(); }
    return;
  }
  closeSheet(); toast('Tersambung ke cadangan online'); await syncNow(true);
}

function afterDataReset() {
  applyBookTint(); S.bSeen = null; S.mk = null; S.drill = null; S.wsel = null; S.wall = false; S.nl = ''; S.nlOv = {}; S.m = null; closeDrill(true); closeComposer();
  applyTheme(store.data.settings.theme);
  syncDesk(); dwitReset();
  if (!store.data.settings.onboarded) { showOnboarding(); return; }
  $('onb').hidden = true; refresh(); goTab(0);
}

/* ================= onboarding ================= */
function showOnboarding() {
  S.ob = { step: 0, name: store.data.settings.name || '', wallets: WALLET_CATALOG.filter((w) => w.id === 'tunai').map((w) => ({ ...w, init: '', on: true })) };
  renderOnb(); $('onb').hidden = false;
}
function renderOnb() {
  const ob = S.ob, el = $('onb');
  if (ob.step === 0) {
    el.innerHTML = `<div class="step">
      <div class="onb-hero"><img class="onb-logo" src="./icons/logo-152.png" alt="Logo Do it Dip" width="76" height="76"><h1>Halo! Selamat datang di <span>Do it Dip</span></h1>
      <p>Catat pemasukan dan pengeluaran cukup dengan satu kalimat, lalu lihat rekapnya sampai ke tiap transaksi. Semua data tersimpan di perangkat ini.</p></div>
      <span class="lab" style="margin-top:6px">Nama panggilan</span><input class="field" id="obName" maxlength="24" value="${esc(ob.name)}" placeholder="Nama panggilanmu" autocomplete="off"></div>
      <div class="spacer"></div>
      <button class="primary" data-a="obNext"><i data-lucide="arrow-right"></i>Lanjut</button>
      <button class="btn2" style="margin-top:10px;width:100%" data-a="obCloud"><i data-lucide="cloud-download"></i>Sudah pakai di perangkat lain? Masuk ke cadangan online</button>
      <button class="btn2" style="margin-top:6px;width:100%;background:none" data-a="restore"><i data-lucide="upload"></i>Pulihkan dari file cadangan</button>
      <input type="file" id="restoreFile" accept="application/json,.json" hidden>`;
  } else if (ob.step === 'cloud') {
    el.innerHTML = `<div class="step"><div class="onb-hero"><img class="onb-logo" src="./icons/logo-152.png" alt="" width="76" height="76"><h1>Masuk ke <span>cadangan online</span></h1>
      <p>Data dari perangkat lain akan diambil ke perangkat ini.</p></div>${cloudFormHTML()}</div><div class="spacer"></div>
      <button class="btn2" style="margin-top:10px;width:100%;background:none" data-a="obBack"><i data-lucide="chevron-left"></i>Kembali</button>`;
  } else {
    el.innerHTML = `<div class="step">
      <h1 style="font-size:28px;margin-bottom:8px">Dompet & saldo awal</h1>
      <p style="margin-bottom:12px">Ketuk bank dan e-wallet yang kamu pakai, lalu isi saldonya saat ini. Yang tidak ada di daftar bisa ditambah nanti di tab Dompet.</p>
      ${['Bank', 'E-wallet'].map((g) => `<span class="lab">${g === 'Bank' ? 'Bank' : 'E-wallet'}</span><div class="ob-pick">${WALLET_CATALOG.filter((w) => w.group === g).map((w) => { const on = ob.wallets.some((x) => x.id === w.id); return `<button class="chip ${on ? 'on' : ''}" data-a="obPick" data-id="${w.id}" style="--c:${w.color}"><span class="wdot"></span>${esc(w.name)}${on ? '<i data-lucide="check"></i>' : ''}</button>`; }).join('')}</div>`).join('')}
      <span class="lab">Saldo saat ini</span>
      <div class="card" style="padding:6px 14px">${ob.wallets.map((w, i) => `<div class="ob-wallet ${w.on ? '' : 'off'}"><span class="wlogo" style="--c:${w.color}">${esc(w.short)}</span><span class="nm">${esc(w.name)}<small>${w.group}</small></span>
        <input id="obw-${i}" inputmode="numeric" placeholder="Rp0" value="${w.init ? fmtN(Number(w.init)) : ''}" aria-label="Saldo awal ${esc(w.name)}" autocomplete="off">
        <button class="rm" data-a="obToggle" data-i="${i}" aria-label="Hapus ${esc(w.name)}"><i data-lucide="x"></i></button></div>`).join('')}</div></div>
      <div class="spacer"></div>
      <button class="primary" data-a="obDone"><i data-lucide="check"></i>Mulai mencatat</button>
      <button class="btn2" style="margin-top:10px;width:100%;background:none" data-a="obBack"><i data-lucide="chevron-left"></i>Kembali</button>`;
  }
  icons();
}
async function finishOnboarding() {
  const ob = S.ob, chosen = ob.wallets.filter((w) => w.on);
  if (!chosen.length) { toast('Pilih minimal satu dompet'); return; }
  const ws = chosen.map((w, i) => ({ id: w.id, name: w.name, short: w.short, group: w.group, color: w.color, order: i, aliases: w.aliases, init: Number(w.init) || 0, book: 'pribadi' }));
  await store.saveWallets(ws);
  store.setSetting('name', ob.name.trim());
  store.setSetting('onboarded', true);
  const el = $('onb');
  const finish = () => { el.hidden = true; S.ob = null; syncDesk(); app().classList.add('boot'); S.dispTotal = 0; refresh(); setPos(0); playPanel(0); setTimeout(() => { S.dispTotal = totalBalance(); setOdo($('odo'), S.dispTotal); }, 450); setTimeout(() => app().classList.remove('boot'), 1600); };
  if (reduced()) { finish(); return; }
  onEnd(el.animate([{ clipPath: 'circle(150% at 50% 90%)' }, { clipPath: 'circle(0% at 50% 90%)' }], { duration: 650, easing: 'cubic-bezier(.65,0,.35,1)', fill: 'forwards' }), 650, () => { finish(); el.getAnimations().forEach((a) => a.cancel()); });
  burst(app().clientWidth / 2, app().clientHeight * 0.85);
}

/* ================= events ================= */
function bindEvents() {
  document.addEventListener('click', (e) => { if (S.justDragged) { e.preventDefault(); e.stopPropagation(); } }, true);
  document.addEventListener('click', onClick);
  document.addEventListener('input', (e) => {
    const id = e.target.id;
    if (id === 'nl') { S.nl = e.target.value; S.nlPick = null; syncHL(); refreshPreview(); }
    if (id === 'rcReal') rcLiveUpdate();
    if (id === 'wfReal') wfRealLive(e.target);
    if (id === 'mnote') S.m.note = e.target.value;
    // rows of several items: name and price per piece (no redraw while typing)
    if (id.startsWith('mr-') && S.m?.rows) {
      const r = S.m.rows[Number(id.slice(5))]; if (!r) return;
      if (id[3] === 'n') r.name = e.target.value; else { const v = digitsOnly(e.target.value); e.target.value = v ? fmtN(v) : ''; r.each = Number(v) || 0; delete r.amt; mqRefresh(); }
    }
    if (id === 'mdate' && e.target.value) { S.m.date = e.target.value > T() ? T() : e.target.value; const sc = $('cobody').scrollTop; rerenderMode(); $('cobody').scrollTop = sc; }
    if (id === 'obName') S.ob.name = e.target.value;
    if (id === 'stAmt') { const v = digitsOnly(e.target.value); e.target.value = v ? fmtN(v) : ''; S.struk.form.amount = Number(v) || 0; const b = document.querySelector('[data-a="saveStruk"]'); if (b) b.disabled = !v; const sm = $('stSum'); if (sm) sm.innerHTML = stSumHTML(S.struk.form); }
    if (id === 'stNote') { S.struk.form.note = e.target.value; S.struk.form.noteEdited = true; }
    if (id.startsWith('sti-')) {
      const f = S.struk.form, i = Number(id.slice(6)), it = f.items[i]; if (!it) return;
      if (id[4] === 'n') it.name = e.target.value;
      else if (id[4] === 'q') { const q = parseFloat(e.target.value.replace(',', '.')); if (q > 0 && q < 10000) it.qty = q; else if (!e.target.value.trim()) delete it.qty; } // (the line price stays)
      else { const v = digitsOnly(e.target.value); e.target.value = v ? fmtN(v) : ''; it.amount = Number(v) || 0; }
      refreshNote(f);
      const sm = $('stSum'); if (sm) sm.innerHTML = stSumHTML(f);
    }
    if (id === 'ifUnits' || id === 'ifPrice' || id === 'ifFee') { if (id === 'ifFee') { const v = digitsOnly(e.target.value); e.target.value = v ? fmtN(v) : ''; } ifSum(); }
    if (id === 'ifAmt') { const v = digitsOnly(e.target.value); e.target.value = v ? fmtN(v) : ''; }
    if (['ixaAmt', 'ixaFee', 'ixfAmt', 'ixfFee', 'ixmAmt', 'ixeAmt', 'ixeNom'].includes(id)) { const v = digitsOnly(e.target.value); e.target.value = v ? fmtN(v) : ''; }
    if (id.startsWith('ixa') && IXA) { if (id === 'ixaAmt' || id === 'ixaUnits') IXA.all = false; ixaSum(); }
    if (id.startsWith('ixf') && AF) { if (id === 'ixfPayDay') AF.f.payDayTyped = true; if (id === 'ixfCode') { const pd = $('ixfPayDay'), dd = sbnPayDay(e.target.value); if (pd && dd && !AF.f.payDayTyped) pd.value = String(dd); } ixfPrev(); }
    if (IXE && (id === 'ixeNom' || id === 'ixeUnits' || id === 'ixePrice')) ixeLive(); else if (IXE && id === 'ixeAmt') ixeSum();
    if (id.startsWith('bf-')) { const v = digitsOnly(e.target.value); e.target.value = v ? fmtN(v) : ''; BF[id.slice(3)] = Number(v) || 0; $('bfTotal').innerHTML = bfTotal(); }
    if (id === 'rfAmt' || id === 'dueAmt') { const v = digitsOnly(e.target.value); e.target.value = v ? fmtN(v) : ''; if (id === 'rfAmt') RF.r.amount = Number(v) || 0; }
    if (id === 'stDate' && e.target.value) S.struk.form.date = e.target.value > T() ? T() : e.target.value;
    if (id.startsWith('obw-')) { const v = digitsOnly(e.target.value); e.target.value = v ? fmtN(v) : ''; if (id.startsWith('obw-')) S.ob.wallets[Number(id.slice(4))].init = String(v); }
  });
  document.addEventListener('scroll', (e) => { if (e.target.id === 'nl') syncHL(); }, true);
  // shared bill: the shares follow a corrected receipt total once the field is left
  document.addEventListener('change', (e) => { if (e.target.id === 'stAmt' && S.struk?.form?.split) spRedraw('st'); });
  // a quantity typed by hand ("1,25" kg): applied when the field is left
  document.addEventListener('change', (e) => {
    // rows with categories per item: the grouping follows a name or price once the field is left
    if (/^mr-[ne]-/.test(e.target.id) && S.m?.perItem) { const sc = $('cobody').scrollTop; rerenderMode(); $('cobody').scrollTop = sc; return; }
    if (e.target.id !== 'mqIn' || !S.m) return;
    const q = readQtyIn(e.target.value, S.m.unit || ''); if (q) mSetQty(S.m, q); else toast(/[.,]/.test(e.target.value) ? 'Pecahan hanya untuk kg atau liter' : 'Jumlahnya belum benar');
    const sc = $('cobody').scrollTop; rerenderMode(); $('cobody').scrollTop = sc;
  });
  document.addEventListener('change', (e) => {
    const id = e.target.id, f = e.target.files?.[0]; if (!f) return;
    if (id === 'restoreFile') readBackupFile(f);
    if (id === 'strukCam' || id === 'strukPick') startStruk(f);
    if (id === 'impFile' || id === 'impShot') startImport(f);
    e.target.value = '';
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.target.id === 'clEmail') { e.preventDefault(); $('clPw')?.focus(); return; }
    if (e.key === 'Enter' && e.target.id === 'clPw') { e.preventDefault(); onClick({ target: document.querySelector('[data-a="cloudAuth"]') }); return; }
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.id === 'impPw') { e.preventDefault(); onClick({ target: document.querySelector('[data-a="impPw"]') }); } });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { if ($('layer').innerHTML) closeSheet(); else if (!$('composer').hidden) closeComposer(); else if (!$('drill').hidden) closeDrill(); return; }
    if (e.key === 'Enter' && e.target.id === 'rcReal') { e.preventDefault(); const b = $('rcGo'); if (b && !b.disabled) b.click(); return; }
    if (e.key === 'Enter' && e.target.id === 'rcNl') { e.preventDefault(); rcAdd(); return; }
    if (e.key === 'Enter' && e.target.id?.startsWith('anlQ-')) { e.preventDefault(); anlAsk(e.target.id.slice(5)); return; }
    if (e.key === 'Enter' && e.target.id === 'cfSub') { e.preventDefault(); cfAddSub(); return; }
    if (e.key === 'Enter' && (e.target.id === 'brkAmt' || e.target.id === 'brkFee')) { e.preventDefault(); bmSave(); return; }
    if (e.key === 'Enter' && e.target.id === 'sbName') { e.preventDefault(); sbRename(); return; }
    if (e.key === 'Enter' && e.target.id === 'sbWord') { e.preventDefault(); sbWordAdd(); return; }
    if (e.key === 'Enter' && e.target.id === 'snName') { e.preventDefault(); $('snWords')?.focus(); return; }
    if (e.key === 'Enter' && e.target.id === 'snWords') { e.preventDefault(); subNewSave(); return; }
    if (e.key === 'Enter' && e.target.id === 'pwNew') { e.preventDefault(); $('pwNew2')?.focus(); return; }
    if (e.key === 'Enter' && e.target.id === 'pwNew2') { e.preventDefault(); savePassword(); return; }
    if (e.key === 'Enter' && e.target.id === 'renameIn') { e.preventDefault(); onClick({ target: document.querySelector('[data-a="renameSave"]') }); return; }
    if ((e.target.closest && e.target.closest('textarea,input')) || !$('composer').hidden || $('layer').innerHTML || !$('onb').hidden) return;
    if (document.body.classList.contains('desk') && !document.body.classList.contains('phone-open')) return;
    if (e.key === 'ArrowRight') goTab(S.idx + 1); if (e.key === 'ArrowLeft') goTab(S.idx - 1);
  });
  document.addEventListener('touchstart', (e) => { const t = e.target.closest('.tx[data-id]'); if (t && !e.target.closest('#layer')) startLongPress(t); }, { passive: true });
  document.addEventListener('mousedown', (e) => { if (e.sourceCapabilities && e.sourceCapabilities.firesTouchEvents) return; const t = e.target.closest('.tx[data-id]'); if (t && e.button === 0 && !e.target.closest('#layer')) startLongPress(t); });
  ['touchend', 'touchcancel', 'mouseup'].forEach((ev) => document.addEventListener(ev, () => { if (lpT) cancelLongPress(); }));
  document.addEventListener('contextmenu', (e) => { if (e.target.closest('.tx[data-id]') || e.target.closest('[data-lp]')) e.preventDefault(); });
  document.addEventListener('pointermove', anlScrub);
  document.addEventListener('pointerdown', (e) => { anlScrub(e); if (!e.target.closest?.('.term,.term-pop')) document.querySelectorAll('.term-pop').forEach((x) => x.remove()); });
  document.addEventListener('pointerup', anlScrubEnd); document.addEventListener('pointerleave', anlScrubEnd, true);
  // hold a category or subcategory chip in a picker to manage it
  let chipT = null, chipXY = null;
  document.addEventListener('pointerdown', (e) => {
    const c = e.target.closest && e.target.closest('[data-lp]'); if (!c || (e.pointerType === 'mouse' && e.button !== 0)) return;
    chipXY = [e.clientX, e.clientY]; clearTimeout(chipT);
    chipT = setTimeout(() => {
      chipT = null; S.justDragged = true; setTimeout(() => (S.justDragged = false), 600); // the release must not also tap the chip
      try { navigator.vibrate?.(12); } catch { /* not supported */ }
      CAT_FROM = 'co';
      if (c.dataset.lp === 'sub') sSub(c.dataset.cat, c.dataset.sub, 'co'); else sCatForm(c.dataset.cat);
    }, 480);
  });
  document.addEventListener('pointermove', (e) => { if (chipT && chipXY && Math.hypot(e.clientX - chipXY[0], e.clientY - chipXY[1]) > 8) { clearTimeout(chipT); chipT = null; } });
  ['pointerup', 'pointercancel'].forEach((ev) => document.addEventListener(ev, () => { clearTimeout(chipT); chipT = null; }));
  window.addEventListener('resize', () => { tabCenters = []; moveInd(S.pos); placePill($('themeSeg')); placePill($('rkSeg')); });
  window.addEventListener('dip-error', (e) => toast(e.detail));
  window.addEventListener('dip-update', () => { S.updateReady = true; showUpdateBar(); const c = $('rfCard'); if (c) { c.innerHTML = refreshInner(); icons(); foldSync('refresh'); } });
  // A new day may have started while the app sat in the background.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { if (cloudOn() && store.data.settings.cloudDirty) pushNow(); return; }
    if (store.data.settings.onboarded && $('composer').hidden) refresh();
    maybeOfferRecon();
    partnerPoll();
    if (cloudOn()) syncNow(false); else runRecurring();
    if (!S.pricesAt || Date.now() - S.pricesAt > 3 * 3600e3) refreshPrices(false);
  });
  if (window.matchMedia) matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', () => {});
}

function onClick(e) {
  const el = e.target.closest && e.target.closest('[data-a]'); if (!el) return; const a = el.dataset.a, d = el.dataset;
  switch (a) {
    case 'tab': closeSheet(true); goTab(Number(d.t)); break;
    case 'hide': { const p = app(); p.classList.toggle('hid'); $('desk')?.classList.toggle('hid', p.classList.contains('hid')); const ic = p.classList.contains('hid') ? 'eye-off' : 'eye'; document.querySelectorAll('.eye').forEach((b) => { b.innerHTML = `<i data-lucide="${ic}"></i>`; }); icons(); break; }
    case 'add': { S.editId = null; const r = rel(el); openComposer(d.mode, r.x, r.y); break; }
    case 'mode': switchMode(d.mode); break;
    case 'close': if ($('layer').innerHTML) closeSheet(); else closeComposer(); break;
    case 'books': sBooks(); break;
    case 'tx': { const back = !!el.closest('.sheet[data-key="flow"]'); sTx(d.id); if (back) fwBackBtn(); break; }
    case 'fw': FW = { v: d.v, k: d.k, wallet: d.w || null, cat: null }; sFlow(); break;
    case 'fwCat': FW.cat = d.v || null; sFlow(); break;
    case 'fwBack': if (FW) sFlow(); else closeSheet(); break;
    case 'fwSort': S.fwSort = d.v; if (el.closest('.sheet')) sFlow(); else { const b = $('rkInList'); if (b) { b.innerHTML = flowRows(flowList(TX(), 'in', S.mk), '+'); el.closest('.fw-sort').querySelectorAll('button').forEach((x) => x.classList.toggle('on', x.dataset.v === d.v)); icons(); } } break;
    case 'fwRekap': S.mk = FW.k; S.selDay = null; S.calPick = false; closeSheet(); setFlow(FW.v); PANELS[1].scrollTop = 0; goTab(1); break;
    case 'rkFlow': if (d.v !== S.flow) setFlow(d.v); else if (d.t) { FW = { v: d.v, k: S.mk, wallet: null, cat: null }; sFlow(); } break;
    case 'ddFlow': { S.ddF = S.ddF?.d === d.d && S.ddF.v === d.v ? null : { d: d.d, v: d.v }; const b = $('ddBody'); if (b) { b.innerHTML = dayDetailHTML(S.mk); icons(); } break; }
    case 'mvRoute': { S.mvR = S.mvR === d.k ? null : d.k; const b = $('mvBody'); if (b) { b.innerHTML = movesInner(S.mk); icons(); } break; }
    case 'toast': toast(d.msg); break;
    case 'backup': exportBackup(); break;
    case 'restore': $('restoreFile')?.click(); break;
    case 'month': {
      const months = monthList(TX(), T()), i = months.indexOf(S.mk) + Number(d.d); if (i < 0 || i >= months.length) break;
      S.mk = months[i]; S.selDay = null; S.calPick = false; const sc = PANELS[1].scrollTop; renderPanel(1, Number(d.d) > 0 ? 'swap-l' : 'swap-r'); icons(); PANELS[1].scrollTop = sc; playPanel(1); break;
    }
    case 'drill': { const p = e.clientX ? relPt(e.clientX, e.clientY) : rel(el); openDrill(d.cat, p.x, p.y, d.f || 'out'); break; }
    case 'drillsub': S.drill.sub = S.drill.sub === d.sub ? null : d.sub; rerenderDrill(); break;
    case 'drillall': S.drill.sub = null; rerenderDrill(); break;
    case 'undrill': closeDrill(); break;
    case 'day': {
      selectDay(d.d); break;
    }
    /* calendar */
    case 'calDay': jumpToDay(d.d); break;
    case 'calToday': jumpToDay(T()); break;
    case 'calPickIn': S.calPick = !S.calPick; S.calY = Number(S.mk.slice(0, 4)); redrawCal(); break;
    case 'calYearIn': S.calY += Number(d.s); redrawCal(); break;
    case 'calMonthIn': S.mk = d.v; S.selDay = null; S.calPick = false; { const sc = PANELS[1].scrollTop; renderPanel(1); icons(); PANELS[1].scrollTop = sc; } break;
    case 'barsToggle': store.setSetting('showBars', !store.data.settings.showBars); { const sc = PANELS[1].scrollTop; renderPanel(1); icons(); PANELS[1].scrollTop = sc; } break;
    case 'calOpen': CAL.mk = S.mk || T().slice(0, 7); CAL.pick = false; sCal(); break;
    case 'calStepSh': CAL.mk = addMonths(CAL.mk, Number(d.s)); sCal(); break;
    case 'calPickSh': CAL.pick = !CAL.pick; CAL.year = Number(CAL.mk.slice(0, 4)); sCal(); break;
    case 'calYearSh': CAL.year += Number(d.s); sCal(); break;
    case 'calMonthSh': CAL.mk = d.v; CAL.pick = false; sCal(); break;
    case 'calTodaySh': closeSheet(); jumpToDay(T()); break;
    case 'calDaySh': closeSheet(); jumpToDay(d.d); break;
    case 'daystep': { const nx = addDays(pickDay(S.mk), Number(d.s)); if (nx.startsWith(S.mk)) selectDay(nx); break; }
    case 'wcard': { const prev = S.wsel; S.wsel = S.wsel === d.id ? null : d.id; PANELS[2].firstElementChild.classList.toggle('hide-sel', !!S.wsel); layoutStack(); if (S.wsel) { showCard(S.wsel, 160); PANELS[2].scrollTo({ top: 0, behavior: 'smooth' }); } if (prev && prev !== S.wsel) hideCard(prev, 120); break; }
    case 'wclose': { const prev = S.wsel; S.wsel = null; PANELS[2].firstElementChild.classList.remove('hide-sel'); layoutStack(); if (prev) hideCard(prev, 300); break; }
    case 'wall': {
      S.wall = !S.wall; el.classList.toggle('on', S.wall); el.setAttribute('aria-pressed', String(S.wall)); el.setAttribute('aria-label', S.wall ? 'Sembunyikan semua saldo' : 'Tampilkan semua saldo');
      el.innerHTML = `<i data-lucide="${S.wall ? 'eye' : 'eye-off'}"></i><span>${S.wall ? 'Sembunyikan' : 'Tampilkan'}</span>`; icons(); el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop');
      const ks = WL().map((w) => w.id), wt = $('wtot');
      const stagger = (fn) => document.querySelectorAll('.wcard').forEach((c, i) => { c.style.transitionDelay = fn(i) + 'ms'; });
      const clearStagger = () => setTimeout(() => document.querySelectorAll('.wcard').forEach((c) => (c.style.transitionDelay = '')), 1400);
      if (S.wall) { if (!S.wsel) { stagger((i) => (ks.length - 1 - i) * 70); layoutStack(); clearStagger(); } ks.forEach((k, i) => showCard(k, 200 + i * 110)); if (wt) { wt.classList.remove('masked'); wt.dataset.count = totalBalance(); countUp(wt); } }
      else { ks.slice().reverse().forEach((k, i) => hideCard(k, i * 60)); if (wt) { wt.classList.add('masked'); delete wt.dataset.count; wt.textContent = 'Rp ••••••'; } if (!S.wsel) setTimeout(() => { stagger((i) => i * 60); layoutStack(); clearStagger(); }, 380); }
      redrawInv();
      break;
    }
    case 'walletNew': sWalletForm(null); break;
    case 'walletEdit': sWalletForm(d.id); break;
    case 'wfGroup': WF.group = d.v; document.querySelectorAll('#wfGroup button').forEach((b) => b.classList.toggle('on', b.dataset.v === d.v)); placePill($('wfGroup')); break;
    case 'wfBook': WF.book = d.v; document.querySelectorAll('#wfBook button').forEach((b) => b.classList.toggle('on', b.dataset.v === d.v)); placePill($('wfBook')); break;
    case 'bookGo': switchBook(d.b); break;
    case 'bookOn': activateBook(d.b); break;
    case 'wfColor': WF.color = d.v; document.querySelectorAll('.swatches button').forEach((b) => b.classList.toggle('on', b.dataset.v === d.v)); break;
    case 'wfSave': {
      const name = $('wfName').value.trim(); if (!name) { toast('Isi nama dompet dulu'); $('wfName').focus(); break; }
      const no = $('wfNo').value.replace(/\D/g, '').slice(-4), real = wfNum($('wfReal').value), old = WF.id ? W(WF.id) : null;
      const init = old ? old.init : real, app2 = old ? bal(old) : 0, fix = old && WF.typed && real !== app2;
      const words = name.toLowerCase();
      const w = { id: WF.id || store.newWalletId(), name, short: (old && old.name === name ? old.short : name.replace(/[^A-Za-z0-9]/g, '').slice(0, 3).toUpperCase() || 'W'), group: WF.group, color: WF.color, no: WF.group === 'Bank' && no ? no : undefined, init, order: old ? old.order : Math.max(-1, ...store.data.wallets.map((x) => x.order)) + 1, aliases: Array.from(new Set([...(old && old.name === name ? old.aliases : []), words])), book: WF.book || 'pribadi' };
      // a recording mistake put right: the opening balance shifts, no transaction is made
      if (fix) { const undo = store.setRealBalance(w, app2, real); closeSheet(); S.wsel = null; refresh(); toast(`Saldo ${name} jadi ${rp(real)}`, () => { undo(); refresh(); }, 10000); break; }
      store.saveWallet(w); closeSheet(); S.wsel = null; refresh(); toast(old ? 'Dompet diperbarui' : `${name} ditambahkan`); break;
    }
    case 'wfClean': {
      const w = W(d.id), n = adjRows(ALLTX(), d.id).length; if (!n) break;
      const undo = store.applyWalletPlan(cleanPlan(ALLTX(), w)); closeSheet(); refresh();
      toast(`${n} baris Selisih saldo dihapus`, () => { undo(); refresh(); }, 10000); break;
    }
    case 'wfDelete': {
      if (!wdOthers(W(d.id)).length || WL().length <= 1) { toast('Minimal harus ada satu dompet'); break; }
      sWalletDel(d.id); break;
    }
    case 'wdSet': { if (d.k === 'merge') WD.merge = d.v === '1'; else { if (d.k === 'target' && WD.target !== d.v) WD.merge = null; WD[d.k] = d.v; } sWalletDel(WD.id, true); break; }
    case 'wdGo': {
      if (!WD || !wdReady()) break;
      const w = W(WD.id), undo = store.applyWalletPlan(removePlan(ALLTX(), store.data.wallets, WD.id, WD.mode, { target: WD.target, merge: !!WD.merge, swap: WD.swap }));
      WD = null; closeSheet(); S.wsel = null; S.m = null; refresh();
      toast(`${w.name} dihapus`, () => { undo(); S.wsel = null; refresh(); }, 10000); break;
    }
    case 'theme': setTheme(d.t, el); break;
    case 'receiptMode': store.setSetting('receiptMode', d.v); { const sc = PANELS[3].scrollTop; renderPanel(3); icons(); PANELS[3].scrollTop = sc; later(30, () => placePill($('rcSeg'))); } break;
    case 'rename': sRename(); break;
    case 'pwOpen': sPassword(); break;
    case 'pwSave': savePassword(); break;
    case 'renameSave': { const v = $('renameIn').value.trim(); store.setSetting('name', v); closeSheet(); refresh(); toast('Nama disimpan'); break; }
    case 'unlearn': store.unlearn(d.w); renderPanel(3); icons(); toast(`“${d.w}” dilupakan`); break;
    case 'wipe': sConfirm('Hapus semua data?', 'Semua transaksi, dompet, dan pengaturan di perangkat ini akan dihapus permanen dan <b>tidak bisa dibatalkan</b>. Ekspor cadangan dulu jika masih ingin menyimpannya.', 'Hapus semua', async () => { if (cloudOn()) { try { await cloud.signOut(); } catch {} } await store.wipe(); afterDataReset(); }); break;
    case 'confirmOk': { const fn = S.confirmFn; S.confirmFn = null; closeSheet(); if (fn) fn(); break; }
    case 'del': { const t = TX().find((x) => x.id === d.id); if (t?.debtInit) { closeSheet(); toast('Ini pinjaman awalnya. Hapus lewat catatan utang di Dompet.'); break; } deleteTx(d.id); break; }
    case 'pkDetail': closeSheet(true); sTx(d.id); break;
    case 'dup': {
      const t = TX().find((x) => x.id === d.id); closeSheet(); if (!t) break;
      if (t.debt) { toast('Catat pembayaran lewat catatan utang di Dompet'); break; }
      if (t.inv) { toast('Catat beli/jual lewat aset investasi di Dompet'); break; }
      if (goneName(t.wallet) || goneName(t.to)) { toast('Dompetnya sudah dihapus. Catat baru dengan dompet lain.'); break; }
      const n = store.addTx({ date: T(), type: t.type, cat: t.cat, sub: t.sub, amount: t.amount, wallet: t.wallet, to: t.to, note: t.note }); markFresh([n]);
      if (t.type === 'tf' && store.feeOf(t.id)) store.setFee(n.id, store.feeOf(t.id));
      refresh(); toast(`Diduplikat: ${rp(t.amount)} · hari ini`); break;
    }
    case 'edit': {
      const t = TX().find((x) => x.id === d.id); if (!t) break; closeSheet(true);
      S.editId = t.id; S.m = { type: t.type, amt: String(t.amount), cat: t.cat || 'makan', sub: t.sub || CATS.makan.subs[0], wallet: t.wallet, to: t.to || defaults().cash, date: t.date, note: t.note, justTyped: false, fee: t.type === 'tf' ? store.feeOf(t.id) : null, qty: 1, unit: '', target: 'each', each: '', rows: null, ...(t.type === 'tf' ? {} : mFromTx(t)) };
      openComposer('manual', app().clientWidth / 2, app().clientHeight / 2); break;
    }
    /* kalimat */
    case 'ex': { S.nl = S.nl.trim() ? S.nl.replace(/\s+$/, '') + '\n' + d.v : d.v; const n = $('nl'); if (n) n.value = S.nl; syncHL(); refreshPreview(); break; }
    case 'pvcat': S.nlPick = S.nlPick === Number(d.i) ? null : Number(d.i); S.nlCat = null; refreshPreview(); break;
    case 'pvback': S.nlCat = null; refreshPreview(); break;
    case 'pvset': case 'pvsub': {
      const i = Number(d.i);
      // first tap picks the category, second its subcategory (skipped when there is only one)
      if (a === 'pvset' && CATS[d.cat].subs.length > 1) { S.nlCat = d.cat; refreshPreview(); break; }
      pvApply(i, a === 'pvset' ? d.cat : S.nlCat, a === 'pvset' ? subsOrd(d.cat)[0] : d.v); break;
    }
    /* subcategory tools (pickers, manager) */
    case 'subNew': sSubNew(d.cat, d.w, d.i); break;
    case 'subNewSave': subNewSave(); break;
    case 'catManage': CAT_FROM = 'co'; sCatForm(d.cat); break;
    case 'catNewCo': CAT_FROM = 'co'; CM.inc = d.inc === '1'; sCatForm(null); break;
    case 'subOpen': sSub(d.cat, d.sub, 'cat'); break;
    case 'sbBack': if (SB.from === 'cat') sCatForm(SB.cat, true); else closeSheet(); break;
    case 'sbRename': sbRename(); break;
    case 'sbWordAdd': sbWordAdd(); break;
    case 'sbWordDel': store.dropWord(d.w, SB.cat, SB.sub); sbDraw(); syncHL(); refreshPreview(); break;
    case 'sbAll': SB.all = !SB.all; sbDraw(); break;
    case 'sbMove': sbMove(d.to); break;
    case 'sbMerge': sbMerge(d.to); break;
    case 'sbDelete': sbDelete(); break;
    /* categories */
    case 'catsOpen': CAT_FROM = 'set'; sCats(); break;
    case 'catTab': CM.inc = d.v === '1'; sCats(); break;
    case 'catEdit': CAT_FROM = 'set'; sCatForm(d.k); break;
    case 'catNew': CAT_FROM = 'set'; sCatForm(null); break;
    case 'cfIcon': cfRead(); CF.i = d.v; cfDraw(); break;
    case 'cfColor': cfRead(); CF.c = d.v; cfDraw(); break;
    case 'cfSubDel': cfRead(); CF.subs.splice(Number(d.j), 1); cfDraw(); break;
    case 'cfSubAdd': cfAddSub(); break;
    case 'cfHide': cfRead(); CF.hidden = !CF.hidden; cfSave(); break;
    case 'cfSave': cfSave(); break;
    case 'cfReset': { const e = { ...catEdits() }, x = e[CF.k] || {}; if (x.subs) e[CF.k] = { subs: x.subs }; else delete e[CF.k]; store.setCatEdits(e); catDone(); toast('Dikembalikan ke bawaan'); break; }
    case 'cfDelete': {
      const k = CF.k, used = catUse(k);
      if (used) { toast(`Masih dipakai ${used} transaksi. Sembunyikan saja agar catatannya tetap utuh.`); break; }
      sConfirm('Hapus kategori ini?', `“${CATS[k].n}” belum dipakai transaksi mana pun, jadi aman dihapus.`, 'Hapus', () => {
        const e = { ...catEdits() }; delete e[k];
        for (const [w, v] of Object.entries(store.data.learned)) if (v.cat === k) store.unlearn(w);
        store.setCatEdits(e); refresh(); sCats(); toast('Kategori dihapus');
      });
      break;
    }
    case 'appRefresh': appRefresh(el); break;
    case 'appUpdate': applyUpdate(); break;
    case 'updLater': S.updLater = true; document.querySelector('.upd-bar')?.remove(); break;
    case 'fxDemo': if (location.hostname === 'localhost') window.__dipFx?.[d.v]?.(); break;
    /* per-item categories */
    case 'icToggle': { const f = S.struk.form; f.perItem = !f.perItem; IC.pick = null; IC.cat = null; IC.sel.clear(); if (f.perItem) f.items.forEach((it) => { if (!it.cat) Object.assign(it, { cat: f.cat, sub: f.sub, src: 'rcpt' }); }); icRedraw('st'); break; }
    case 'icPick': { const v = d.i === 'bulk' ? 'bulk' : Number(d.i); IC.pick = IC.pick === v ? null : v; IC.cat = null; icRedraw(d.c); break; }
    case 'icCat': { if (CATS[d.v].subs.length > 1) { IC.cat = d.v; icRedraw(d.c); } else icSet(d.c, d.v, CATS[d.v].subs[0]); break; }
    case 'icBack': IC.cat = null; icRedraw(d.c); break;
    case 'icSub': icSet(d.c, IC.cat, d.v); break;
    case 'icSel': { const i = Number(d.i); if (IC.sel.has(i)) IC.sel.delete(i); else IC.sel.add(i); if (IC.pick === 'bulk' && !IC.sel.size) IC.pick = null; icRedraw(d.c); break; }
    case 'icClear': IC.sel.clear(); IC.pick = null; icRedraw(d.c); break;
    case 'rcptOpen': { const back = !!el.closest('.sheet[data-key="flow"]'); sRcpt(d.id); if (back) fwBackBtn(); break; }
    case 'rcEdit': RC = { id: d.id }; sRcEdit(false); break;
    case 'rcSave': rcSave(); break;
    case 'rcDel': {
      const parts = TX().filter((t) => t.rcpt === d.id);
      sConfirm('Hapus struk ini?', `${parts.length} catatan (${rp(parts.reduce((a, x) => a + x.amount, 0))}) dihapus.`, 'Hapus', () => {
        const gone = parts.map((p) => store.deleteTx(p.id)).filter(Boolean); refresh();
        toast('Struk dihapus', () => { gone.forEach((t) => store.restoreTx(t)); markFresh(gone); refresh(); });
      });
      break;
    }
    /* shared bills */
    case 'spToggle': { const f = S.struk.form; f.split = f.split ? null : newSplit(); spRedraw('st'); break; }
    case 'spN': { const sp = spOf(d.c); sp.n = Math.max(2, Math.min(20, sp.n + Number(d.d))); spRedraw(d.c); break; }
    case 'spMode': spOf(d.c).mode = d.v; spRedraw(d.c); break;
    case 'spOwn': {
      const sp = spOf(d.c), l = sp.lines[Number(d.i)], q = pcsOf(l), order = ['friend', 'me', ...(partner() ? ['pa'] : []), 'shared'];
      const st = spState(l), next = order[(order.indexOf(st === 'mix' ? 'me' : st) + 1) % order.length];
      Object.assign(l, { me: next === 'me' ? q : 0, pa: next === 'pa' ? q : 0, shared: next === 'shared', shMe: next === 'shared', shPa: next === 'shared' && !!partner() });
      spRedraw(d.c); break;
    }
    case 'spPcs': { const l = spOf(d.c).lines[Number(d.i)], q = pcsOf(l), other = d.w === 'me' ? l.pa : l.me; l[d.w] = Math.max(0, Math.min(q - other, l[d.w] + Number(d.d))); spRedraw(d.c); break; }
    case 'spShN': { const sp = spOf(d.c), l = sp.lines[Number(d.i)]; l.n = Math.max(2, Math.min(20, (l.n || sp.n) + Number(d.d))); spRedraw(d.c); break; }
    case 'spShWho': { const l = spOf(d.c).lines[Number(d.i)]; if (d.w === 'me') l.shMe = !l.shMe; else l.shPa = !l.shPa; spRedraw(d.c); break; }
    case 'spTx': TXS = null; sSplitTx(d.id); break;
    case 'spTxSave': saveSplitTx(el); break;
    case 'mSplit': { const m = S.m; m.sp = { n: 2, pa: false, ...(m.sp || {}), on: !m.sp?.on }; const sc = $('cobody').scrollTop; rerenderMode(); $('cobody').scrollTop = sc; break; }
    case 'mSplitN': { const m = S.m; m.sp.n = Math.max(2, Math.min(20, (m.sp.n || 2) + Number(d.d))); const sc = $('cobody').scrollTop; rerenderMode(); $('cobody').scrollTop = sc; break; }
    case 'mSplitPa': { const m = S.m; m.sp.pa = !m.sp.pa; const sc = $('cobody').scrollTop; rerenderMode(); $('cobody').scrollTop = sc; break; }
    /* partner */
    case 'ptRefresh': PT.ready = false; partnerPoll(true); break;
    case 'ptInvite': {
      const em = ($('ptEmail')?.value || '').trim().toLowerCase();
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)) { toast('Alamat email belum benar'); break; }
      if (em === (store.data.settings.cloudEmail || '').toLowerCase()) { toast('Itu email akun Anda sendiri'); break; }
      el.disabled = true;
      cloud.invitePartner(em, store.data.settings.name || '').then(() => { toast('Undangan terkirim'); return partnerPoll(true); }).catch((e) => { el.disabled = false; toast(cloud.cloudError(e)); });
      break;
    }
    case 'ptAccept': {
      el.disabled = true;
      cloud.acceptPartner(d.id, store.data.settings.name || '').then(() => { closeSheet(); const r = el.getBoundingClientRect(), a = app().getBoundingClientRect(); burst(r.left - a.left + r.width / 2, r.top - a.top); toast('Akun kalian terhubung'); return partnerPoll(true); }).catch((e) => { el.disabled = false; toast(cloud.cloudError(e)); });
      break;
    }
    case 'ptRemove': {
      const l = PT.links.find((x) => x.id === d.id), active = l?.status === 'active';
      sConfirm(active ? 'Putuskan sambungan?' : 'Hapus undangan?', active ? 'Kalian tidak bisa saling mengirim bagian struk lagi. Catatan yang sudah diterima tetap ada.' : 'Undangan ini dihapus.', active ? 'Putuskan' : 'Hapus', () => {
        cloud.removeLink(d.id).then(() => { if (active) store.setSetting('partner', null); toast(active ? 'Sambungan diputus' : 'Undangan dihapus'); return partnerPoll(true); }).catch((e) => toast(cloud.cloudError(e)));
      });
      break;
    }
    case 'inboxOpen': if (PT.waiting.length) sInbox(); break;
    case 'ibSet': { IBX[d.k] = d.v; if (d.k === 'cat') IBX.sub = subsOrd(d.v)[0]; sInbox(); break; }
    case 'ibAccept': ibAnswer('done', el); break;
    case 'ibG': { const g = Number(d.g); IBX.gpick = IBX.gpick === g ? null : g; IBX.gcat = null; sInbox(); break; }
    case 'ibGCat': { if (CATS[d.v].subs.length > 1) { IBX.gcat = d.v; } else { Object.assign(IBX.groups[IBX.gpick], { cat: d.v, sub: CATS[d.v].subs[0] }); IBX.gpick = null; } sInbox(); break; }
    case 'ibGBack': IBX.gcat = null; sInbox(); break;
    case 'ibGSub': Object.assign(IBX.groups[IBX.gpick], { cat: IBX.gcat, sub: d.v }); IBX.gpick = null; IBX.gcat = null; sInbox(); break;
    case 'ibDecline': ibAnswer('declined', el); break;
    /* balance check */
    case 'rcOpen': sRecon({}); break;
    case 'rcOne': sRecon({ only: d.id }); break;
    case 'rcHistory': sRcHistory(); break;
    case 'rcStart': R.step = R.list.length ? 'w' : R.rest.length ? 'rest' : 'done'; if (R.step === 'done') rcFinish(); rcDraw(true); break;
    case 'rcSkipWeek': store.setSetting('reconSkip', R.week || reconDue(new Date(), store.data.settings) || ''); closeSheet(); toast('Dilewati. Sampai Minggu depan'); break;
    case 'rcSame': { const id = R.list[R.i], v = bal(id); rcRecord('same', v, v); rcNext(); break; }
    case 'rcCheck': {
      const real = Number(digitsOnly($('rcReal')?.value || '')), id = R.list[R.i], v = bal(id);
      if (real === v) { rcRecord('same', v, v); rcNext(); break; }
      R.real = real; R.step = 'gap'; rcDraw(true); break;
    }
    case 'rcAdd': rcAdd(); break;
    case 'rcCause': R.cause = d.k; rcDraw(); break;
    case 'rcAdjust': rcAdjust(); break;
    case 'rcSkipW': R.res.push({ id: R.list[R.i], kind: 'skip', gap: 0 }); rcNext(); break;
    case 'rcDiff': R.rest = R.rest.filter((x) => x !== d.id); R.list.push(d.id); R.i = R.list.length - 1; R.step = 'w'; rcDraw(true); break;
    case 'rcRestSame': for (const id of R.rest) { const v = bal(id); store.logCheck(id, v, v, 'same'); R.res.push({ id, kind: 'same', gap: 0 }); } R.rest = []; rcFinish(); rcDraw(true); break;
    case 'rcRestSkip': for (const id of R.rest) R.res.push({ id, kind: 'skip', gap: 0 }); R.rest = []; rcFinish(); rcDraw(true); break;
    case 'pvfee': S.nlFee = S.nlFee === Number(d.i) ? null : Number(d.i); S.nlPick = null; refreshPreview(); break;
    case 'pvfeeSet': case 'pvfeeIn': {
      const i = Number(d.i), p = nlItems()[i]; if (!p) break;
      const v = a === 'pvfeeSet' ? Number(d.v) : Number(digitsOnly($('pvFeeIn')?.value || ''));
      if (a === 'pvfeeIn' && !v) { toast('Tulis jumlah biayanya'); break; }
      S.nlOv[i] = { ...(S.nlOv[i] || {}), raw: p.raw, fee: v }; S.nlFee = null; refreshPreview(); break;
    }
    case 'pvfeeKeep': {
      const p = nlItems()[Number(d.i)]; if (!p) break;
      store.rememberFee(p.wallet, p.to, p.fee || 0); refreshPreview();
      toast(p.fee ? `${W(p.wallet).name} → ${W(p.to).name} biasanya ${rp(p.fee)}` : `${W(p.wallet).name} → ${W(p.to).name} biasanya gratis`); break;
    }
    case 'nlIc': { const i = Number(d.i), p = nlItems()[i]; if (!p) break; const ov = S.nlOv[i] && S.nlOv[i].raw === p.raw ? S.nlOv[i] : { raw: p.raw }; S.nlOv[i] = { ...ov, per: !ov.per }; IC.pick = null; IC.cat = null; IC.sel.clear(); refreshPreview(); break; }
    case 'mIc': { S.m.perItem = !S.m.perItem; if (S.m.perItem) for (const r of S.m.rows || []) if (!r.cat) Object.assign(r, guessItem({ name: r.name || '' }, { cat: S.m.cat, sub: S.m.sub })); IC.pick = null; IC.cat = null; IC.sel.clear(); const sc = $('cobody').scrollTop; rerenderMode(); $('cobody').scrollTop = sc; break; }
    case 'pvwal': { const i = Number(d.i), p = nlItems()[i], ks = WL().map((w) => w.id), nx = ks[(ks.indexOf(p.wallet) + 1) % ks.length]; S.nlOv[i] = { ...(S.nlOv[i] || {}), raw: p.raw, wallet: nx }; refreshPreview(); break; }
    case 'saveNL': {
      const all = nlItems(), items = all.filter((p) => p.amount > 0); if (!items.length) break;
      const src = document.querySelector('.pv-amt:not(.none)') || el;
      const added = items.flatMap((p) => {
        const pi = all.indexOf(p), ov = S.nlOv[pi];
        if (p.type === 'out' && (p.items || []).length > 1 && !p.split && ov?.raw === p.raw && ov.per) { const its = nlIcItems(pi, p), parts = saveAsParts(its, p.amount, { date: p.date, wallet: p.wallet }, p.note); if (parts) return parts; if (its[0]) { p.cat = its[0].cat; p.sub = its[0].sub; } }
        const t = store.addTx({ date: p.date, type: p.type, cat: p.type === 'tf' ? null : p.cat, sub: p.type === 'tf' ? null : p.sub, amount: p.amount, wallet: p.wallet, to: p.type === 'tf' ? p.to : null, note: p.note, ...(p.split ? { split: p.split } : {}), ...(p.items && p.type !== 'tf' ? { items: p.items } : {}) });
        // the admin fee rides along; the first fee typed for a route becomes its usual fee
        if (p.type === 'tf' && p.fee > 0) { store.setFee(t.id, p.fee); if (p.feeMem == null) store.rememberFee(p.wallet, p.to, p.fee); }
        return t;
      }); markFresh(added); S.nlFee = null;
      const one = items[0]; S.nl = ''; S.nlOv = {}; S.nlPick = null; S.lastSig = [];
      celebrate(items.length > 1 ? `${items.length} transaksi` : (one.type === 'in' ? '+' : '') + rp(one.amount), one.type, src, items.length > 1 ? `${items.length} transaksi tercatat` : `Tercatat: ${rp(one.amount)} · ${one.type === 'tf' ? 'Transfer' : CATS[one.cat].n}`);
      break;
    }
    /* manual */
    case 'mset': {
      const m = S.m; m[d.k] = d.v; m.justTyped = false;
      if (d.k === 'type' && d.v !== 'tf') { m.cat = d.v === 'in' ? INC()[0] : OUTC()[0]; m.sub = subsOrd(m.cat)[0]; if (d.v === 'in') m.wallet = defaults().bank; }
      if (d.k === 'type' && d.v === 'tf' && m.wallet === m.to) m.to = WL().find((w) => w.id !== m.wallet)?.id || m.to;
      if (d.k === 'cat') m.sub = subsOrd(d.v)[0];
      const sc = $('cobody').scrollTop; rerenderMode(); $('cobody').scrollTop = sc; break;
    }
    case 'key': {
      const m = S.m; if (m.rows && m.type !== 'tf') break;
      // with a quantity, the keypad fills the price per piece or the total (the other follows)
      const each = mEachMode(m), key = each ? 'each' : 'amt', cur = m[key] || '';
      if (d.k === 'del') m[key] = cur.slice(0, -1); else if ((cur + d.k).length <= 12) m[key] = (cur + d.k).replace(/^0+/, ''); m.justTyped = d.k !== 'del';
      if (m.type !== 'tf' && (m.qty || 1) !== 1) { if (each) m.amt = String(mTotal(m) || ''); else m.each = String(mEach(m) || ''); }
      mqRefresh();
      const r = el.getBoundingClientRect(), rp2 = document.createElement('span'); rp2.className = 'ripple'; rp2.style.left = (e.clientX || r.left + r.width / 2) - r.left + 'px'; rp2.style.top = (e.clientY || r.top + r.height / 2) - r.top + 'px'; el.appendChild(rp2); setTimeout(() => rp2.remove(), 520);
      break;
    }
    /* quantities in the manual form (J2) */
    case 'mq': { const m = S.m; mSetQty(m, stepQty(m.qty || 1, m.unit || '', Number(d.d) > 0 ? 1 : -1)); const sc = $('cobody').scrollTop; rerenderMode(); $('cobody').scrollTop = sc; break; }
    case 'mqUnit': { const m = S.m; m.unit = d.v === 'buah' ? '' : d.v; const q = readQtyIn(String(m.qty || 1), m.unit) || Math.max(1, Math.round(m.qty || 1)); if (q !== (m.qty || 1)) mSetQty(m, q); const sc = $('cobody').scrollTop; rerenderMode(); $('cobody').scrollTop = sc; break; }
    case 'mqTarget': { const m = S.m; if (d.v === 'each') m.each = String(mEach(m) || ''); else m.amt = String(mTotal(m) || ''); m.target = d.v; const sc = $('cobody').scrollTop; rerenderMode(); $('cobody').scrollTop = sc; break; }
    case 'mrAdd': {
      const m = S.m; if (!m.rows) { m.rows = toRows(m); m.note = ''; } else m.rows.push({ name: '', qty: 1, unit: '', each: 0 });
      const sc = $('cobody').scrollTop; rerenderMode(); $('cobody').scrollTop = sc; later(60, () => $('mr-n-' + (S.m.rows.length - 1))?.focus()); break;
    }
    case 'mrq': { const r = S.m.rows?.[Number(d.i)]; if (!r) break; r.qty = stepQty(r.qty, r.unit, Number(d.d) > 0 ? 1 : -1); delete r.amt; const sc = $('cobody').scrollTop; rerenderMode(); $('cobody').scrollTop = sc; break; }
    case 'mrDel': {
      const m = S.m; if (!m.rows) break; m.rows.splice(Number(d.i), 1);
      if (m.rows.length <= 1) Object.assign(m, fromRows(m.rows[0] || { name: '', qty: 1, unit: '', each: 0 })); // (one left: the normal form again)
      const sc = $('cobody').scrollTop; rerenderMode(); $('cobody').scrollTop = sc; break;
    }
    case 'mfee': { const m = S.m; if (d.v === 'x') m.feeOther = !m.feeOther; else { m.fee = Number(d.v); m.feeOther = false; } const sc = $('cobody').scrollTop; rerenderMode(); $('cobody').scrollTop = sc; if (m.feeOther) later(50, () => $('mFeeIn')?.focus()); break; }
    case 'mfeeIn': { const v = Number(digitsOnly($('mFeeIn')?.value || '')); if (!v) { toast('Tulis jumlah biayanya'); break; } S.m.fee = v; S.m.feeOther = false; const sc = $('cobody').scrollTop; rerenderMode(); $('cobody').scrollTop = sc; break; }
    case 'mfeeKeep': { const m = S.m, f = mFee(m); store.rememberFee(m.wallet, m.to, f); const sc = $('cobody').scrollTop; rerenderMode(); $('cobody').scrollTop = sc; toast(f ? `${W(m.wallet).name} → ${W(m.to).name} biasanya ${rp(f)}` : `${W(m.wallet).name} → ${W(m.to).name} biasanya gratis`); break; }
    case 'saveM': {
      const m = S.m; if (!mAmt(m)) break; if (m.type === 'tf' && m.wallet === m.to) { toast('Pilih dompet tujuan yang berbeda'); break; }
      // quantities and several items (J2): the amount, the title and the items come from the form
      const sv = m.type === 'tf' ? null : mSave(m, m.sub), amt = sv ? sv.amount : mAmt(m);
      if (!amt) break;
      const note = sv ? sv.note : m.note.trim() || tfNote({ note: 'Transfer', to: m.to });
      if (m.type === 'out' && !S.editId && m.sp?.on) { saveSplitManual(m, amt, note, el, sv?.items); break; }
      // rows with categories per item: saved as one receipt, one part per category (an edited record is replaced)
      let rec0cat = m.cat, rec0sub = m.sub;
      if (m.type === 'out' && m.rows && m.perItem) {
        const parts = saveAsParts(mIcItems(), amt, { date: m.date, wallet: m.wallet }, note);
        if (!parts) { const one = mIcItems()[0]; if (one) { rec0cat = one.cat; rec0sub = one.sub; } }
        if (parts) { if (S.editId) store.deleteTx(S.editId); markFresh(parts); const src = $('mamt'), was = S.editId; S.m = null; if (was) { closeComposer(); refresh(); toast('Perubahan disimpan'); } else celebrate(rp(amt), 'out', src, `Tercatat: ${rp(amt)} · ${parts.length} kategori`); break; }
      }
      const rec = { date: m.date, type: m.type, cat: m.type === 'tf' ? null : rec0cat, sub: m.type === 'tf' ? null : rec0sub, amount: amt, wallet: m.wallet, to: m.type === 'tf' ? m.to : null, note, ...(sv?.items || S.editId ? { items: sv?.items } : {}) };
      const fee = m.type === 'tf' ? mFee(m) : 0, mem = m.type === 'tf' ? store.routeFee(m.wallet, m.to) : null;
      if (S.editId) { const t = store.updateTx(S.editId, rec); if (t) { if (t.type === 'tf') store.setFee(t.id, fee); markFresh([t]); } S.m = null; closeComposer(); refresh(); toast('Perubahan disimpan'); break; }
      const t = store.addTx(rec); markFresh([t]);
      if (m.type === 'tf' && fee > 0) { store.setFee(t.id, fee); if (mem == null) store.rememberFee(m.wallet, m.to, fee); }
      const src = $('mamt'); S.m = null; celebrate((m.type === 'in' ? '+' : '') + rp(amt), m.type, src, `Tercatat: ${rp(amt)}`); break;
    }
    /* online backup */
    case 'cloudConnect': C.form = newForm(); openSheet('Cadangan online', cloudFormHTML()); later(60, () => placePill($('clSeg'))); later(350, () => $('clEmail')?.focus()); break;
    case 'obCloud': S.ob.name = $('obName')?.value || S.ob.name; C.form = newForm(); S.ob.step = 'cloud'; renderOnb(); later(60, () => placePill($('clSeg'))); later(100, () => $('clEmail')?.focus()); break;
    case 'cloudMode': C.form = { ...newForm(d.v, ($('clEmail')?.value || '').trim()) }; redrawCloudForm(); break;
    case 'cloudAuth': {
      const email = ($('clEmail')?.value || '').trim().toLowerCase(), pw = $('clPw')?.value || '', up = C.form.mode === 'up';
      C.form.email = email; C.form.info = '';
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { C.form.err = 'Alamat email belum benar.'; redrawCloudForm(); break; }
      if (pw.length < (up ? 8 : 1)) { C.form.err = up ? 'Kata sandi minimal 8 karakter.' : 'Isi kata sandi.'; redrawCloudForm(); break; }
      C.form.busy = true; C.form.err = ''; redrawCloudForm();
      (up ? cloud.signUp(email, pw) : cloud.signIn(email, pw))
        .then((signed) => {
          if (signed) return afterCloudLogin(signed);
          // Supabase wants the email confirmed first.
          C.form = { ...newForm('in', email), info: 'Akun dibuat. Buka email dari Supabase dan ketuk tautan konfirmasinya, lalu kembali ke sini dan tekan Masuk.' }; redrawCloudForm();
        })
        .catch((e) => { C.form.busy = false; C.form.err = cloud.cloudError(e); redrawCloudForm(); });
      break;
    }
    case 'cloudSync': syncNow(true); break;
    case 'cloudOut': store.setSetting('partner', null); PT.links = []; PT.waiting = []; PT.ready = false; sConfirm('Putuskan cadangan online?', 'Data di perangkat ini tetap ada. Cadangan di cloud juga tidak dihapus, dan Anda bisa menyambungkannya lagi kapan saja.', 'Putuskan', async () => { try { await cloud.signOut(); } catch {} ['cloudEmail', 'cloudLastSync'].forEach((k) => store.setSetting(k, '')); store.setSetting('cloudDirty', false); C.state = 'idle'; redrawCloudCard(); toast('Cadangan online diputuskan'); }); break;
    case 'conflictCloud': closeSheet(); C.state = 'syncing'; applyCloud().then(() => { C.state = 'ok'; toast('Memakai data dari cloud'); runRecurring(); }).catch((e) => { C.state = 'error'; C.err = cloud.cloudError(e); }).finally(redrawCloudCard); break;
    case 'conflictLocal': closeSheet(); pushNow().then(() => { if (C.state === 'ok') toast('Data perangkat ini diunggah ke cloud'); runRecurring(); }); break;
    /* security + stories */
    case 'stories': openStories(); break;
    case 'pinToggle': {
      const redraw = () => { renderPanel(3); icons(); };
      if (pinOn()) verifyPin('Masukkan PIN untuk mematikan kunci', () => { ['pinHash', 'pinSalt', 'bioId'].forEach((k) => store.setSetting(k, '')); redraw(); toast('Kunci PIN dimatikan'); });
      else setupPin(redraw);
      break;
    }
    case 'pinChange': verifyPin('Masukkan PIN lama', () => setupPin(() => { renderPanel(3); icons(); })); break;
    case 'bioToggle':
      if (store.data.settings.bioId) { store.setSetting('bioId', ''); renderPanel(3); icons(); toast('Face ID dimatikan'); }
      else enableBio().then((ok) => { renderPanel(3); icons(); toast(ok ? 'Face ID aktif' : 'Face ID tidak diaktifkan'); });
      break;
    case 'lockAfter': store.setSetting('lockAfter', Number(d.v)); document.querySelectorAll('#lockSeg button').forEach((b) => b.classList.toggle('on', b.dataset.v === d.v)); placePill($('lockSeg')); break;
    /* struk */
    case 'stRetry': S.struk = { phase: 'idle' }; rerenderMode(); break;
    case 'stset': { const f = S.struk.form; f[d.k] = d.v; if (d.k === 'cat') { f.sub = subsOrd(d.v)[0]; refreshNote(f); } const sc = $('cobody').scrollTop; rerenderMode(); $('cobody').scrollTop = sc; break; }
    case 'stiDel': { const f = S.struk.form; f.items.splice(Number(d.i), 1); refreshNote(f); const sc = $('cobody').scrollTop; rerenderMode(); $('cobody').scrollTop = sc; break; }
    case 'stiAdd': { S.struk.form.items.push({ name: '', amount: 0, cat: S.struk.form.cat, sub: S.struk.form.sub, src: 'rcpt' }); const sc = $('cobody').scrollTop; rerenderMode(); $('cobody').scrollTop = sc; later(60, () => $('sti-n-' + (S.struk.form.items.length - 1))?.focus()); break; }
    case 'saveStruk': {
      const f = S.struk.form; if (!f.amount) break;
      if (f.split) { saveSplitStruk(f, el); break; }
      if (f.perItem) {
        const its = f.items.filter(icValid).map((it) => ({ name: it.name.trim(), amount: it.amount, ...(it.qty && it.qty !== 1 ? { qty: it.qty } : {}), ...(it.unit ? { unit: it.unit } : {}), cat: it.cat || f.cat, sub: it.sub || f.sub }));
        const groups = groupByCat(its, f.amount); icLearn(f.items);
        if (groups.length > 1) { const made = saveParts(groups, { date: f.date, wallet: f.wallet, shop: f.shop }); markFresh(made); S.struk = { phase: 'idle' }; celebrate(rp(f.amount), 'out', el, `Struk tersimpan dalam ${groups.length} kategori: ${rp(f.amount)}`); break; }
        if (groups[0]) { f.cat = groups[0].cat; f.sub = groups[0].sub; }
      }
      const items = f.items.filter((it) => it.name.trim() && it.amount > 0).map((it) => ({ name: it.name.trim(), amount: it.amount, ...(it.qty && it.qty !== 1 ? { qty: it.qty } : {}), ...(it.unit ? { unit: it.unit } : {}) }));
      const t = store.addTx({ date: f.date, type: 'out', cat: f.cat, sub: f.sub, amount: f.amount, wallet: f.wallet, to: null, note: (f.note || 'Belanja').trim(), ...(items.length ? { items } : {}) }); markFresh([t]);
      S.struk = { phase: 'idle' }; celebrate(rp(f.amount), 'out', el, `Struk tersimpan: ${rp(f.amount)}`); break;
    }
    /* impor */
    case 'impWallet': S.imp.wallet = d.v; if (S.imp.phase === 'review') regroupImport(); { const sc = $('cobody').scrollTop; rerenderMode(); $('cobody').scrollTop = sc; } break;
    case 'impPw': { const pw = $('impPw')?.value; if (!pw || !S.imp.file) break; startImport(S.imp.file, pw); break; }
    case 'impReset': S.imp = { phase: 'idle', wallet: S.imp.wallet, rows: [], pick: null }; rerenderMode(); break;
    case 'impTog': { const r = S.imp.rows[Number(d.i)]; r.on = !r.on; const sc = $('cobody').scrollTop; rerenderMode(); $('cobody').scrollTop = sc; break; }
    case 'impAll': case 'impNone': { S.imp.rows.forEach((r) => (r.on = a === 'impAll')); const sc = $('cobody').scrollTop; rerenderMode(); $('cobody').scrollTop = sc; break; }
    case 'impPick': { S.imp.pick = S.imp.pick === Number(d.i) ? null : Number(d.i); const sc = $('cobody').scrollTop; rerenderMode(); $('cobody').scrollTop = sc; break; }
    case 'impSet': {
      const r = S.imp.rows[Number(d.i)]; r.manual = true; later(0, joinImportFees);
      if (d.to) r.g = { ...r.g, type: 'tf', cat: null, sub: null, to: d.to, note: (W(d.to).group === 'E-wallet' ? 'Isi saldo ' : 'Transfer ke ') + W(d.to).name };
      else r.g = { ...r.g, type: CATS[d.cat].inc ? 'in' : 'out', cat: d.cat, sub: CATS[d.cat].subs[0], to: null };
      S.imp.pick = null; const sc = $('cobody').scrollTop; rerenderMode(); $('cobody').scrollTop = sc; break;
    }
    case 'impSave': {
      const src = S.imp.wallet, rows = S.imp.rows.filter((r) => r.on); if (!rows.length) break;
      // a fee line joined to a transfer that is also imported is saved as that transfer's fee, not on its own
      const all = S.imp.rows, joined = (r) => r.feeTo != null && all[r.feeTo]?.on;
      const added = rows.filter((r) => !joined(r)).map((r) => {
        const t = store.addTx({ date: r.date, type: r.g.type, cat: r.g.type === 'tf' ? null : r.g.cat, sub: r.g.type === 'tf' ? null : r.g.sub, amount: r.amount, wallet: src, to: r.g.type === 'tf' ? r.g.to : null, note: r.g.note });
        const fee = all.find((x) => x.on && x.feeTo === all.indexOf(r));
        if (t.type === 'tf' && fee) store.setFee(t.id, fee.amount);
        return t;
      });
      markFresh(added); const n = added.length; S.imp = { phase: 'idle', wallet: src, rows: [], pick: null };
      celebrate(`${n} transaksi`, 'tf', el, `${n} transaksi diimpor dari ${W(src).name}`); break;
    }
    /* onboarding */
    case 'obNext': S.ob.name = $('obName').value; S.ob.step = 1; renderOnb(); break;
    case 'obBack': S.ob.step = 0; renderOnb(); break;
    case 'obToggle': { S.ob.wallets.splice(Number(d.i), 1); renderOnb(); break; }
    case 'obPick': {
      const ws = S.ob.wallets, i = ws.findIndex((w) => w.id === d.id);
      if (i >= 0) ws.splice(i, 1);
      else { const w = WALLET_CATALOG.find((x) => x.id === d.id); const cash = ws.findIndex((x) => x.id === 'tunai'); ws.splice(cash < 0 ? ws.length : cash, 0, { ...w, init: '', on: true }); }
      const sc = $('onb').scrollTop; renderOnb(); $('onb').scrollTop = sc; break;
    }
    case 'obDone': finishOnboarding(); break;
    case 'ruleNew': sRuleFromTx(d.id); break;
    case 'ruleEdit': { const r = store.data.rules.find((x) => x.id === d.id); if (r) sRuleForm(r, false); break; }
    case 'rfEvery': if (RF.r.every !== d.v) { RF.r.every = d.v; RF.r.day = d.v === 'week' ? toD(RF.r.last).getDay() : Number(RF.r.last.slice(8)); rfDraw(); } break;
    case 'rfDay': RF.r.day = Number(d.v); rfDraw(); break;
    case 'rfAuto': RF.r.auto = d.v === '1'; rfDraw(); break;
    case 'rfFixed': RF.r.fixed = !RF.r.fixed; rfDraw(); break;
    case 'txFixed': {
      const t = TX().find((x) => x.id === d.id); if (!t) break; const on = !t.fixed, key = store.setFixed(t.id, on);
      sheetKey = null; refresh(); sTxInPlace(t.id);
      toast(on ? (key ? `Ditandai tetap. Catatan “${key}” berikutnya otomatis tetap` : 'Ditandai sebagai pengeluaran tetap') : (key ? `Bukan pengeluaran tetap lagi; “${key}” dilupakan` : 'Bukan pengeluaran tetap lagi'));
      break;
    }
    case 'unfix': store.forgetFixedKey(d.w); renderPanel(3); icons(); toast(`“${d.w}” tidak lagi otomatis tetap`); break;
    case 'rfSave': {
      const r = RF.r; if (!r.amount) { toast('Isi nominalnya dulu'); $('rfAmt')?.focus(); break; }
      store.saveRule(r); if (RF.txId) store.updateTx(RF.txId, { rec: r.id });
      closeSheet(); refresh(); toast(`${r.note}: ${lc1(scheduleLabel(r))}${r.auto ? ', dicatat otomatis' : ''}`); runRecurring(); break;
    }
    case 'rfDelete': { const r = RF.r; sConfirm('Hentikan pengulangan?', `<b>${esc(r.note)}</b> tidak akan dicatat lagi ${lc1(scheduleLabel(r))}. Transaksi yang sudah tercatat tetap ada.`, 'Hentikan', () => { store.deleteRule(r.id); refresh(); toast('Pengulangan dihentikan'); }); break; }
    case 'dueOpen': sDue(d.id); break;
    case 'dueRec': recordDue(d.id); break;
    case 'dueSave': recordDue(d.id, Number(digitsOnly($('dueAmt')?.value || '')) || 0); break;
    case 'dueSkip': { const r = store.data.rules.find((x) => x.id === d.id), dd = r && dueDates(r, T())[0]; if (dd) { store.saveRule({ ...r, last: dd }); closeSheet(); refresh(); toast(`${r.note} dilewati untuk ${dayLabel(dd, T())}`); } break; }
    case 'goal': sGoal(d.id); break;
    case 'goalNew': sGoalForm(null); break;
    case 'goalEdit': sGoalForm(d.id); break;
    case 'gfIcon': case 'gfColor': GF.name = $('gfName').value; GF.target = Number(digitsOnly($('gfTarget').value)) || 0; GF.deadline = $('gfDeadline').value; GF[a === 'gfIcon' ? 'icon' : 'color'] = d.v; gfDraw(); break;
    case 'gfSave': {
      const name = $('gfName').value.trim(), target = Number(digitsOnly($('gfTarget').value)) || 0, deadline = $('gfDeadline').value || '';
      if (!name) { toast('Beri nama targetnya'); $('gfName').focus(); break; }
      if (!target) { toast('Isi jumlah yang dituju'); $('gfTarget').focus(); break; }
      const old = GF.id ? store.data.goals.find((x) => x.id === GF.id) : null;
      store.saveGoal(old ? { ...old, name, target, deadline, icon: GF.icon, color: GF.color } : { id: store.newRuleId(), name, icon: GF.icon, color: GF.color, target, deadline, log: [], done: false, createdAt: Date.now() });
      closeSheet(); refresh(); toast(old ? 'Target disimpan' : `Target ${name} dibuat`); break;
    }
    case 'gfDelete': { const g = store.data.goals.find((x) => x.id === GF.id); if (!g) break; sConfirm('Hapus target?', `Target <b>${esc(g.name)}</b> dan catatan ${money(goalSaved(g))} yang sudah disisihkan akan dihapus. Uang di dompet tidak berubah.`, 'Hapus target', () => { store.deleteGoal(g.id); refresh(); toast('Target dihapus'); }); break; }
    case 'gPut': goalMove(d.id, 1); break;
    case 'gTake': goalMove(d.id, -1); break;
    case 'debt': sDebt(d.id); break;
    case 'debtNew': sDebtForm(null); break;
    case 'debtEdit': sDebtForm(d.id); break;
    case 'dfKind': dfRead(); DF.kind = d.v; dfDraw(); break;
    case 'dfWallet': dfRead(); DF.wallet = d.v; dfDraw(); break;
    case 'dfSave': {
      dfRead();
      if (!DF.name) { toast('Isi namanya dulu'); $('dfName').focus(); break; }
      if (!DF.amount) { toast('Isi jumlahnya dulu'); $('dfAmt').focus(); break; }
      if (!DF.id) {
        const nd = { id: store.newRuleId(), kind: DF.kind, name: DF.name, amount: DF.amount, date: DF.date, due: DF.due, monthly: DF.monthly, wallet: DF.wallet, note: DF.note, createdAt: Date.now() };
        store.saveDebt(nd); const o = openingTx(nd); if (o) markFresh([store.addTx(o)]);
        closeSheet(); refresh(); toast(nd.kind === 'utang' ? `Utang ke ${nd.name} dicatat` : `Piutang ${nd.name} dicatat`);
      } else {
        const old = store.data.debts.find((x) => x.id === DF.id); if (!old) break;
        const nd = { ...old, name: DF.name, amount: DF.amount, due: DF.due, monthly: DF.monthly, note: DF.note }; store.saveDebt(nd);
        const init = TX().find((t) => t.debt === nd.id && t.debtInit), o = openingTx(nd); if (init && o) store.updateTx(init.id, { amount: o.amount, note: o.note });
        refresh(); sDebt(nd.id); toast('Perubahan disimpan');
      }
      break;
    }
    case 'dfDelete': { const dd = store.data.debts.find((x) => x.id === DF.id); if (!dd) break; const n = TX().filter((t) => t.debt === dd.id).length;
      sConfirm('Hapus catatan ini?', `Catatan <b>${esc(dd.name)}</b>${n ? ` beserta <b>${n} transaksi</b> terkait (pinjaman awal dan pembayarannya)` : ''} akan dihapus${n ? ', dan saldo dompet menyesuaikan' : ''}. Tidak bisa dibatalkan.`, 'Hapus', () => { store.deleteDebt(dd.id); refresh(); toast('Catatan dihapus'); }); break; }
    case 'pfWallet': PF.wallet = d.v; document.querySelectorAll('[data-a="pfWallet"]').forEach((b) => b.classList.toggle('on', b.dataset.v === d.v)); break;
    case 'pfSave': {
      const dd = store.data.debts.find((x) => x.id === d.id); if (!dd) break;
      const left = debtLeft(dd, TX()), amt = Number(digitsOnly($('pfAmt')?.value || '')) || 0, date = ($('pfDate')?.value || T()) > T() ? T() : $('pfDate')?.value || T();
      if (!amt) { toast('Isi nominalnya dulu'); $('pfAmt')?.focus(); break; }
      if (amt > left) { toast(`Maksimal sisa ${rp(left)}`); break; }
      markFresh([store.addTx(paymentTx(dd, amt, PF.wallet, date))]); refresh();
      if (amt === left) { closeSheet(); toast(dd.kind === 'utang' ? `Utang ke ${dd.name} lunas! 🎉` : `Piutang ${dd.name} sudah kembali semua 🎉`); if (!reduced()) burst(app().clientWidth / 2, app().clientHeight / 3); }
      else { sDebt(dd.id); toast(`${rp(amt)} dicatat · sisa ${rp(left - amt)}`); }
      break;
    }
    case 'budget': sBudget(); break;
    case 'bfSuggest': { const avg = suggestBudgets(lastMonthsByCat()); Object.assign(BF, avg); OUTC().forEach((k) => { const f = $('bf-' + k); if (f) f.value = BF[k] ? fmtN(BF[k]) : ''; }); $('bfTotal').innerHTML = bfTotal(); toast('Diisi dari rata-rata. Sesuaikan bila perlu.'); break; }
    case 'bfSave': { const clean = Object.fromEntries(Object.entries(BF).filter(([, v]) => v > 0)); saveBudgets(clean); S.bSeen = null; closeSheet(); refresh(); toast(Object.keys(clean).length ? `Anggaran ${Object.keys(clean).length} kategori disimpan` : 'Anggaran dikosongkan'); break; }
    case 'asset': IF = null; sAsset(d.id); break;
    case 'assetNew': sAssetForm(null); break;
    case 'assetEdit': sAssetForm(d.id); break;
    case 'afType': { const was = ixT(AF.type); afRead(); if (was && !ixT(d.v)) AF.name = AF.f.ixfName || AF.f.ixfCode || AF.name; if (!was && ixT(d.v)) AF.f.ixfName = AF.f.ixfName || AF.name; AF.type = d.v; AF.tax = undefined; afDraw(); break; }
    case 'afSet': { afRead(); let v = d.v; if (d.k === 'tenor' || d.k === 'tax') v = Number(v); if (d.k === 'auto') v = !!v; AF[d.k] = v; if (d.k === 'kind' && AF.type === 'emas' && !AF.id) AF.mode = v === 'digital' ? 'rp' : 'gram'; if (d.k === 'payout' && v !== 'end' && AF.roll === 'aro+') AF.roll = 'aro'; afDraw(); break; }
    case 'ixfSave': ixfSave(); break;
    case 'ixAct': sIxAct(d.id, d.v); break;
    case 'ixaSet': { ixGrab(IXA, 'ixaBody'); IXA[d.k] = d.v; if (d.k === 'mode') IXA.all = false; ixDraw('ixaBody', ixaInner()); ixaSum(); break; }
    case 'ixaAll': { ixGrab(IXA, 'ixaBody'); const ia = ixAsset(IXA.id), ip = position(ia, ALLTX()); IXA.all = true; if (ia.type === 'obligasi') IXA.f.ixaAmt = fmtN(ip.units); else { if (ia.type === 'reksadana') IXA.mode = 'unit'; IXA.f.ixaUnits = ixDec(ip.units); } ixDraw('ixaBody', ixaInner()); ixaSum(); break; }
    case 'ixaSave': ixaSave(); break;
    case 'ixMature': sIxMature(d.id); break;
    case 'ixmSet': { ixGrab(IXM, 'ixmBody'); IXM[d.k] = d.k === 'tenor' ? Number(d.v) : d.v; ixDraw('ixmBody', ixmInner()); break; }
    case 'ixmSave': ixmSave(); break;
    case 'ixEdit': sIxEdit(d.id); break;
    case 'ixeSet': { ixGrab(IXE, 'ixeBody'); IXE[d.k] = d.v; ixDraw('ixeBody', ixeInner()); ixeSum(); break; }
    case 'ixeSave': ixeSave(); break;
    case 'afSave': {
      afRead();
      if (AF.type === 'saham' && !AF.code) { toast('Isi kode sahamnya'); $('afCode')?.focus(); break; }
      const name = AF.type === 'saham' ? (AF.name || AF.code) : AF.name;
      if (!name) { toast('Isi namanya dulu'); $('afName')?.focus(); break; }
      const old = AF.id ? ASSETS().find((x) => x.id === AF.id) : null;
      const a = old ? { ...old, name, code: AF.code, price: AF.price || old.price, priceAt: AF.price && AF.price !== old.price ? new Date().toISOString() : old.priceAt, broker: AF.broker || '' }
        : { id: store.newRuleId(), type: AF.type, name, code: AF.type === 'saham' ? AF.code : '', price: AF.price || 0, priceAt: AF.price ? new Date().toISOString() : '', createdAt: Date.now(), broker: AF.broker || '' };
      store.saveAsset(a);
      if (!old && !(store.data.settings.investTypes || ALL_TYPES).includes(a.type)) store.setSetting('investTypes', [...invShown(), a.type]);
      refresh(); IF = null; sAsset(a.id); toast(old ? 'Aset disimpan' : `${name} ditambahkan. Catat pembelian pertamanya.`);
      if (a.type === 'saham' && !a.price) refreshPrices(false).then(() => { if ($('ipPrice')) sAsset(a.id); });
      break;
    }
    case 'afDelete': { const a = ASSETS().find((x) => x.id === AF.id); if (!a) break; const n = ALLTX().filter((t) => t.inv === a.id).length;
      sConfirm('Hapus aset ini?', `<b>${esc(a.name)}</b>${n ? ` beserta <b>${n} transaksi</b>-nya (beli, jual, dividen)` : ''} akan dihapus${n ? ', dan saldo dompet menyesuaikan seolah transaksi itu tidak pernah ada' : ''}. Tidak bisa dibatalkan.`, 'Hapus', () => { store.deleteAsset(a.id); refresh(); toast('Aset dihapus'); }); break; }
    case 'invType': { const cur = invShown(), nx = cur.includes(d.v) ? cur.filter((k) => k !== d.v) : [...cur, d.v]; store.setSetting('investTypes', nx); redrawInv(); if ($('layer').querySelector('.sheet[data-key="invtypes"]')) sInvTypes(); break; }
    case 'invPrices': refreshPrices(true); break;
    case 'ipSave': { const a = ASSETS().find((x) => x.id === d.id), v = num($('ipPrice')?.value); if (!a) break; if (!v) { toast('Isi harganya dulu'); break; } store.saveAsset({ ...a, price: v, priceAt: new Date().toISOString() }); refresh(); sAsset(a.id); toast('Harga diperbarui'); break; }
    case 'ifMode': { IF.mode = d.v; const ia = ASSETS().find((x) => x.id === IF.id); if (ia?.broker && W(ia.broker).group === 'Sekuritas' && (d.v === 'buy' || !IF.wallet)) IF.wallet = ia.broker; sAsset(IF.id); break; }
    case 'ifWallet': { IF.wallet = d.v; const keep = ['ifUnits', 'ifPrice', 'ifFee', 'ifAmt', 'ifDate'].map((k) => [k, $(k)?.value]); const sc = document.querySelector('#layer .sheet-body')?.scrollTop || 0; sAsset(IF.id); keep.forEach(([k, v]) => { if ($(k) && v !== undefined) $(k).value = v; }); const sb = document.querySelector('#layer .sheet-body'); if (sb) sb.scrollTop = sc; ifSum(); break; }
    case 'ifSave': {
      const a = ASSETS().find((x) => x.id === d.id); if (!a) break;
      const t = ASSET_TYPES[a.type], date = ($('ifDate')?.value || T()) > T() ? T() : $('ifDate')?.value || T();
      if (IF.mode === 'income') {
        const amt = Number(digitsOnly($('ifAmt')?.value || '')) || 0; if (!amt) { toast('Isi jumlahnya dulu'); $('ifAmt')?.focus(); break; }
        markFresh([store.addTx(incomeTx(a, amt, IF.wallet || (a.broker && W(a.broker).group === 'Sekuritas' ? a.broker : defaults().bank), date))]); refresh(); sAsset(a.id); toast(`${rp(amt)} dicatat sebagai pemasukan`); break;
      }
      const units = num($('ifUnits')?.value) * (t.lot || 1), price = num($('ifPrice')?.value), fee = Number(digitsOnly($('ifFee')?.value || '')) || 0;
      if (!units) { toast(`Isi jumlah ${t.unit}-nya`); $('ifUnits')?.focus(); break; }
      if (!price) { toast('Isi harganya'); $('ifPrice')?.focus(); break; }
      const p = position(a, ALLTX());
      if (IF.mode === 'sell') {
        if (units > p.units + 1e-9) { toast(`Maksimal ${unitsLabel(a, p.units)}`); break; }
        if (!IF.wallet) IF.wallet = (a.broker && W(a.broker).group === 'Sekuritas' ? a.broker : defaults().bank);
        const tx = sellTx(a, units, price, fee, IF.wallet, date), gain = tx.amount - p.avg * units;
        markFresh([store.addTx(tx)]); store.saveAsset({ ...a, price, priceAt: new Date().toISOString() });
        refresh(); sAsset(a.id); toast(`Terjual ${unitsLabel(a, units)} · ${gain >= 0 ? 'untung' : 'rugi'} ${rp(Math.abs(gain))}`);
      } else {
        const kk = IF.wallet && W(IF.wallet).group === 'Sekuritas' ? W(IF.wallet) : null;
        if (kk && units * price + fee > bal(kk) + 0.5) { toast(`Kas ${kk.name} kurang ${rp(Math.round(units * price + fee - bal(kk)))}. Isi kas dulu.`); break; }
        markFresh([store.addTx(buyTx(a, units, price, fee, IF.wallet, date))]);
        if (!a.price || date === T()) store.saveAsset({ ...a, price: a.price && date !== T() ? a.price : price, priceAt: new Date().toISOString() });
        refresh(); sAsset(a.id); toast(`Beli ${unitsLabel(a, units)} ${a.name} dicatat`);
      }
      break;
    }
    case 'fold': { toggleFold(d.id); const am = /^anl-([^-]+)$/.exec(d.id); if (am && FOLD.has(d.id)) anlEnsure(am[1]); break; }
    case 'anlSimple': store.setSetting('anlSimple', !store.data.settings.anlSimple); { const sh = $('layer').querySelector('.sheet[data-key^="asset:"]'); if (sh) { const id = sh.dataset.key.slice(6); sheetKey = sh.dataset.key; sAsset(id); } } break;
    case 'anlRun': anlRun(d.id); break;
    case 'anlRange': ANL.range[d.id] = d.v; anlRedraw(d.id); break;
    case 'anlAsk': anlAsk(d.id); break;
    case 'anlQuick': anlAsk(d.id, d.q); break;
    case 'term': showTerm(el); break;
    case 'invAtur': sInvTypes(); break;
    case 'insMore': { const box = el.previousElementSibling; if (box && box.hidden) { springOpen(box); el.innerHTML = '<i data-lucide="chevron-up"></i>Ringkas'; } else if (box) { box.hidden = true; const n = box.parentElement.querySelectorAll('.insight').length; el.innerHTML = `<i data-lucide="chevron-down"></i>Lihat semua (${n})`; } icons(); break; }
    case 'brkNew': sBrkForm(null); break;
    case 'brkEdit': sBrkForm(d.id); break;
    case 'brkPick': BF2.name = d.v; { const i = $('brkName'); if (i) i.value = d.v; } document.querySelectorAll('[data-a="brkPick"]').forEach((b) => b.classList.toggle('on', b.dataset.v === d.v)); break;
    case 'brkSave': bfSave(); break;
    case 'brkDel': { const w = W(BF2.id); sConfirm(`Hapus ${w.name}?`, 'Sekuritas ini belum punya transaksi, jadi aman dihapus.', 'Hapus', () => { for (const a of ASSETS()) if (a.broker === w.id) store.saveAsset({ ...a, broker: '' }); store.deleteWallet(w.id); closeSheet(); refresh(); toast('Sekuritas dihapus'); }); break; }
    case 'brkMove': { const back = d.back ? { id: d.back, broker: d.id } : null; sBrkMove(d.id, d.v, Number(d.amt) || 0); if (back) BM.back = back; break; }
    case 'brkWal': bmRead(); BM.wallet = d.v; BM.fee = null; { const b = $('brkMoveBody'); if (b) { b.innerHTML = bmInner(); icons(); } } break;
    case 'brkMoveSave': bmSave(); break;
    case 'afBroker': afRead(); AF.broker = d.v; afDraw(); break;
    case 'excel': sExport(); break;
    case 'exRange': EX.range = d.v; $('exBody').innerHTML = exInner(); icons(); placePill($('exRange')); break;
    case 'exGo': el.disabled = true; el.innerHTML = '<i data-lucide="hourglass"></i>Membuat file…'; icons(); exportExcel(exPeriod(EX.range)); break;
  }
}

/* ================= boot ================= */
const SHELL = `
  <div class="track" id="track">
    <section class="panel" id="p0" aria-label="Beranda"></section>
    <section class="panel pre" id="p1" aria-label="Rekap"></section>
    <section class="panel pre" id="p2" aria-label="Dompet"></section>
    <section class="panel pre" id="p3" aria-label="Lainnya"></section>
  </div>
  <div class="sbar-fade" aria-hidden="true"></div>
  <div class="pull" id="pull" aria-hidden="true"><span class="pb"><i data-lucide="sparkles"></i></span><span id="pullTxt">Tarik untuk mencatat</span></div>
  <div class="page" id="drill" hidden></div>
  <nav class="tabbar" id="tabbar" aria-label="Navigasi utama">
    <span class="tab-ind" id="ind"></span>
    <button class="tab on" data-a="tab" data-t="0"><span class="ti"><i data-lucide="house"></i></span>Beranda</button>
    <button class="tab" data-a="tab" data-t="1"><span class="ti"><i data-lucide="chart-pie"></i></span>Rekap</button>
    <button class="fab" id="fab" data-a="add" data-mode="kalimat" aria-label="Catat transaksi"><i data-lucide="plus"></i></button>
    <button class="tab" data-a="tab" data-t="2"><span class="ti"><i data-lucide="wallet"></i></span>Dompet</button>
    <button class="tab" data-a="tab" data-t="3"><span class="ti"><i data-lucide="settings"></i></span>Lainnya</button>
  </nav>
  <div class="composer" id="composer" hidden role="dialog" aria-label="Catat transaksi"></div>
  <div id="layer"></div>
  <div class="onb" id="onb" hidden></div>
  <div class="toast" id="toast" role="status" aria-live="polite"></div>`;

export async function start() {
  await store.load();
  applyTheme(store.data.settings.theme); applyBookTint();
  app().innerHTML = SHELL;
  PANELS = [0, 1, 2, 3].map((i) => $('p' + i));
  bindEvents(); bindTrack(); bindDrill();
  initDesk({ icons, onPhoneShown, exportExcel, dwit: () => dwitToggle(), recon: () => { const k = reconDue(new Date(), store.data.settings); S.rcOffered = true; sRecon(k ? { weekly: true, week: k } : {}); } });
  initLock({ icons, toast, onWipe: async () => { await store.wipe(); afterDataReset(); } });
  initStories({ icons, toast, goRekap: () => goTab(1) });
  initDwit({
    icons, toast, openTx: (id) => sTx(id), openRcpt: (id) => sRcpt(id), walletName: (id) => W(id).name, curBook: BK,
    // the laptop: the phone panel next to Dwit, "Tampilkan di rekap", and the rekap's period for the suggestions
    phone: () => showPhone(), deskShow: (t) => deskShow(t), deskPeriod: () => deskPeriod(),
    // AI help (stage 8): only through the person's own online backup account, and only after Dwit asked
    ai: (body) => cloud.dwitAsk(body), aiState: () => (!cloudOn() ? 'login' : navigator.onLine === false ? 'offline' : 'ok'),
    // a wallet from Dwit's answer: the Dompet tab, with that wallet's card open
    openWallet: (id) => { closeSheet(true); goTab(2); later(450, () => { const el = document.querySelector(`.wcard[data-id="${id}"]`); if (el && S.wsel !== id) el.click(); }); },
    openAsset: (id) => { closeSheet(true); goTab(2); later(400, () => sAsset(id)); },
    openPlan: (kind, id) => { closeSheet(true); goTab(kind === 'budget' ? 1 : 2); later(400, () => (kind === 'budget' ? sBudget() : kind === 'goal' ? sGoal(id) : sDebt(id))); },
    refresh: () => { refresh(); checkBudgets(false); },
    // commands from Dwit: the same parser and saving as the quick-record box
    parse: (text) => parseText(text, ctx()).map((p) => { if (p.type === 'tf') { p.note = tfNote(p); p.feeMem = store.routeFee(p.wallet, p.to); if (!(p.fee > 0) && p.feeMem) p.fee = p.feeMem; } if (p.type === 'out' && (p.items || []).length > 1) p.mixed = icMixed(p.items.map((it) => guessItem({ name: it.name }, { cat: p.cat, sub: p.sub }))); return p; }),
    record: (items) => {
      const added = items.map((p) => {
        const t = store.addTx({ date: p.date, type: p.type, cat: p.type === 'tf' ? null : p.cat, sub: p.type === 'tf' ? null : p.sub, amount: p.amount, wallet: p.wallet, to: p.type === 'tf' ? p.to : null, note: p.note, ...(p.split ? { split: p.split } : {}), ...(p.items && p.type !== 'tf' ? { items: p.items } : {}) });
        if (p.type === 'tf' && p.fee > 0) { store.setFee(t.id, p.fee); if (p.feeMem == null) store.rememberFee(p.wallet, p.to, p.fee); }
        return t;
      });
      markFresh(added); refresh(); return added.map((t) => t.id);
    },
    unrecord: (ids) => { ids.forEach((id) => store.deleteTx(id)); refresh(); },
    openForm: (text) => { S.editId = null; S.nl = text; S.nlOv = {}; S.nlPick = null; openComposer('kalimat', innerWidth / 2, innerHeight - 90); later(80, () => { const n = $('nl'); if (n) { n.value = text; syncHL(); refreshPreview(); } }); },
    // a plan change Dwit previewed and the person confirmed; each one can be taken back
    plan: (p) => {
      const goal = (id) => store.data.goals.find((x) => x.id === id), debt = (id) => store.data.debts.find((x) => x.id === id);
      let out = null;
      if (p.op === 'goalIn' || p.op === 'goalOut') {
        const g = goal(p.goalId); if (!g) return null;
        const sign = p.op === 'goalIn' ? 1 : -1, before = g;
        store.saveGoal({ ...g, log: [...g.log, { date: T(), amount: sign * p.amount }] });
        out = { msg: sign > 0 ? `${rp(p.amount)} disisihkan untuk ${g.name}` : `${rp(p.amount)} diambil dari ${g.name}`, undo: () => { store.saveGoal(before); refresh(); } };
      } else if (p.op === 'goalNew') {
        const g = { id: store.newRuleId(), name: p.name, icon: p.icon || 'piggy-bank', color: GOAL_COLORS[store.data.goals.length % GOAL_COLORS.length], target: p.amount, deadline: p.deadline || '', log: [], done: false, createdAt: Date.now() };
        store.saveGoal(g);
        out = { msg: `Target ${g.name} dibuat`, undo: () => { store.deleteGoal(g.id); refresh(); } };
      } else if (p.op === 'budget') {
        const own = p.book === 'pribadi', s = store.data.settings, before = { ...((own ? s.budgets : s.bookBudgets?.[p.book]) || {}) }, next = { ...before };
        if (p.amount > 0) next[p.cat] = p.amount; else delete next[p.cat];
        const save = (b) => (own ? store.setSetting('budgets', b) : store.setSetting('bookBudgets', { ...(store.data.settings.bookBudgets || {}), [p.book]: b }));
        save(next);
        out = { msg: p.amount > 0 ? `Anggaran ${CATS[p.cat].n} jadi ${rp(p.amount)}` : `Anggaran ${CATS[p.cat].n} dikosongkan`, undo: () => { save(before); refresh(); } };
      } else if (p.op === 'debtPay') {
        const dd = debt(p.debtId); if (!dd) return null;
        const t = store.addTx(paymentTx(dd, p.amount, p.wallet, T())); markFresh([t]);
        out = { msg: dd.kind === 'utang' ? `Bayar ${dd.name} ${rp(p.amount)} dicatat` : `${dd.name} mengembalikan ${rp(p.amount)}`, undo: () => { store.deleteTx(t.id); refresh(); } };
      } else if (p.op === 'debtNew') {
        const nd = { id: store.newRuleId(), kind: p.kind, name: p.name, amount: p.amount, date: T(), due: '', monthly: 0, wallet: p.wallet || '', note: '', createdAt: Date.now() };
        store.saveDebt(nd); const o = openingTx(nd), t = o ? store.addTx(o) : null; if (t) markFresh([t]);
        out = { msg: nd.kind === 'utang' ? `Utang ke ${nd.name} dicatat` : `Piutang ${nd.name} dicatat`, undo: () => { store.deleteDebt(nd.id); refresh(); } }; // (removes its opening transaction too)
      } else if (p.op === 'txDel') {
        // a whole receipt goes at once (its admin fee with a transfer); Urungkan puts every part back
        if (!p.ids.every((id) => store.data.txs.some((x) => x.id === id))) return null;
        const gone = p.ids.map((id) => store.deleteTx(id)).filter(Boolean);
        out = { msg: `${p.what} dihapus`, undo: () => { gone.forEach((t) => store.restoreTx(t)); refresh(); } };
      } else if (p.op === 'txEdit') {
        const t = store.data.txs.find((x) => x.id === p.id); if (!t) return null;
        const before = {}; for (const k of Object.keys(p.patch)) before[k] = t[k];
        store.updateTx(t.id, p.patch); markFresh([t]);
        // a category corrected here is remembered, like a correction in the form
        let unlearn = null;
        if (p.learn?.key) {
          const k = p.learn.key, prev = store.data.learned[k], dropped = [];
          if (k.includes(' ')) for (const w of k.split(' ')) if (store.data.learned[w]) { dropped.push([w, store.data.learned[w]]); store.unlearn(w); }
          store.learn(k, p.learn.cat, p.learn.sub);
          unlearn = () => { if (prev) store.learn(k, prev.cat, prev.sub); else store.unlearn(k); dropped.forEach(([w, v]) => store.learn(w, v.cat, v.sub)); };
        }
        out = { msg: `${p.what} diubah`, undo: () => { store.updateTx(t.id, before); unlearn?.(); refresh(); } };
      }
      if (out) { refresh(); checkBudgets(false); }
      return out;
    },
    go: (to, id, mk) => {
      const cx = innerWidth / 2, cy = innerHeight - 90;
      if (to === 'tab') goTab(Number(id));
      else if (to === 'rekap') { if (mk) S.mk = mk; goTab(1); later(380, () => { renderPanel(1); icons(); }); }
      else if (to === 'wallet') { closeSheet(true); goTab(2); later(450, () => { const el = document.querySelector(`.wcard[data-id="${id}"]`); if (el && S.wsel !== id) el.click(); }); }
      else if (to === 'asset') { closeSheet(true); goTab(2); later(400, () => sAsset(id)); }
      else if (to === 'budget') { closeSheet(true); goTab(1); later(400, () => sBudget()); }
      else if (to === 'goal') { closeSheet(true); goTab(2); later(400, () => sGoal(id)); }
      else if (to === 'debt') { closeSheet(true); goTab(2); later(400, () => sDebt(id)); }
      else if (to === 'rcpt') sRcpt(id);
      else if (to === 'tx') sTx(id);
      else if (to === 'recon') sRecon(id ? { only: id } : {});
      else if (to === 'form' || to === 'manual' || to === 'scan' || to === 'import') { S.editId = null; openComposer(to === 'form' ? 'kalimat' : to === 'scan' ? 'struk' : to === 'import' ? 'impor' : 'manual', cx, cy); }
    },
  });
  // lock screen first, before anything is visible; not again right after "Perbarui" reloaded the app
  let justUpdated = false; try { justUpdated = Date.now() - Number(sessionStorage.getItem('dip-reload') || 0) < 30000; sessionStorage.removeItem('dip-reload'); } catch { /* storage blocked */ }
  if (store.data.settings.onboarded && !justUpdated) lockNow();
  if (justUpdated) later(1200, () => toast('Do it Dip sudah diperbarui'));
  store.onChange(markDirty);
  if (store.data.settings.onboarded && cloudOn()) setTimeout(() => syncNow(false), 800);
  else if (store.data.settings.onboarded) setTimeout(runRecurring, 600);
  store.requestPersist().then((ok) => { S.persisted = ok; });
  checkBudgets(false);
  if (store.data.settings.onboarded) setTimeout(() => refreshPrices(false), 2500);
  bioAvailable().then((ok) => { S.bioAvail = ok; if (ok && PANELS[3]) { renderPanel(3); icons(); } });
  renderAll(); setPos(0); PANELS[0].classList.add('play');
  requestAnimationFrame(() => { measureTabs(); moveInd(0); });
  if (!store.data.settings.onboarded) { showOnboarding(); return; }
  setTimeout(() => { S.dispTotal = heroVal(); setOdo($('odo'), S.dispTotal); }, 450);
  setTimeout(() => app().classList.remove('boot'), 1600);
  maybeOfferRecon();
  if (location.hostname === 'localhost') window.__dipAnl = { setHist: (h) => { SH[h.code] = h; }, setAI: (code, v) => store.setSetting('stockAI', { ...(store.data.settings.stockAI || {}), [code]: v }) };
  if (location.hostname === 'localhost') window.__dipFx = { in: () => planeIn({ from_name: 'Nadia', payload: { amount: 60500 } }, () => {}), out: () => planeOut(null, 'Terkirim ke Nadia · Rp60.500'), invite: () => inviteFx({ from_name: 'Nadia', from_email: 'n@contoh.com' }, () => {}) };
  if (cloudOn()) setTimeout(() => partnerPoll(true), 3000);
  setInterval(() => { if (!document.hidden) partnerPoll(); }, 60000);
}
