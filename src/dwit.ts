// @ts-nocheck
// Dwit, the assistant (UI): a floating button that can be dragged to either edge, and a chat screen that opens from
// it. Every answer is computed on this device by src/ask; this file only draws it. The chat history stays on this
// device (localStorage, 50 entries); the nickname is a synced setting, the rest are device settings.
import { aiGuide, aiPayload, aiPick, aiTry, ask, catOfPhrase, describe, firstQuestions, insights, makeLex, norm, periodStarters, rekapTarget, rs, swapSubject, worthAt } from './ask/index.ts';
import { BOOKS, CATS } from './model.ts';
import { BLN, HARI_P, esc, todayStr } from './format.ts';
import * as store from './store.ts';

type Api = {
  icons: () => void; toast: (msg: string, undo?: () => void) => void;
  openTx: (id: string) => void; openRcpt: (id: string) => void; walletName: (id: string) => string; curBook: () => string;
  openWallet?: (id: string) => void; openAsset?: (id: string) => void; openPlan?: (kind: string, id: string) => void;
  /** Redraw the app after Dwit changed something (budgets set from a suggestion). */
  refresh?: () => void;
  /** Commands: parse a sentence like the quick-record box, save / take back what was parsed, open the record form
   *  with a sentence, open a screen. */
  parse?: (text: string) => any[]; record?: (items: any[]) => string[]; unrecord?: (ids: string[]) => void;
  openForm?: (text: string) => void; go?: (to: string, id?: string, mk?: string) => void;
  /** A plan change from a confirmed preview: returns what to say and how to take it back. */
  plan?: (payload: any) => { msg: string; undo: () => void } | null;
  /** The laptop (stage 6b): open the phone panel next to Dwit, show a period / category / day on the rekap, and the
   *  period the rekap shows. */
  phone?: () => void; deskShow?: (t: any) => boolean; deskPeriod?: () => { mode: 'month' | 'year'; mk: string; year: number };
  /** AI help (stage 8): rewrite a question (through the person's online backup account), and whether it can be used. */
  ai?: (body: any) => Promise<{ options: string[]; model: string }>; aiState?: () => 'ok' | 'login' | 'offline';
};
let api: Api;
let fab, root, body, input, pop;
const HKEY = 'dip-dwit-v1', HMAX = 50, FS = 54;
const D = { fix: null, fixWait: false, ctx: null, closedAt: 0, open: false, hist: null, wantNick: false, lex: null, lexRev: -1, busy: false, dragged: false, miniT: 0, fx: 0, fy: 0, tok: 0, lastDay: '' };
const $ = (id) => document.getElementById(id);
const app = () => $('app');
const reduced = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = () => window.matchMedia && matchMedia('(hover: hover) and (pointer: fine)').matches;
const pickOne = (list) => list[Math.floor(Math.random() * list.length)];
/** The laptop dashboard is on screen (Dwit is then a panel on the right of it). */
const deskOn = () => document.body.classList.contains('desk');
const phoneOpen = () => document.body.classList.contains('phone-open');
/** The panel's width on the laptop: dragged by its left edge, remembered on this device. */
const clampW = (w) => Math.round(Math.max(340, Math.min(w || 420, Math.min(760, window.innerWidth * 0.6))));
const deskW = () => clampW(store.data.settings.dwDeskW || 420);

/** Dwit's face: two eyes (they blink) and a smile, drawn on the round badge behind it. */
const FACE = '<svg class="dw-face" viewBox="0 0 40 40" aria-hidden="true"><g class="dw-eyes"><ellipse cx="14.2" cy="17.6" rx="2.7" ry="3.5"/><ellipse cx="25.8" cy="17.6" rx="2.7" ry="3.5"/></g><path class="dw-smile" d="M14.6 24.4q5.4 3.8 10.8 0"/></svg>';

/* ---------------- data ---------------- */
function lex() {
  const r = store.rev();
  if (!D.lex || r !== D.lexRev) { D.lex = makeLex(store.data.txs, store.data.wallets); D.lexRev = r; }
  return D.lex;
}
function env() {
  const s = store.data.settings;
  return {
    today: todayStr(), lex: lex(), book: api.curBook(), books: s.books || ['pribadi'], nick: s.dwNick || '',
    wallet: (id) => api.walletName(id), bookName: (id) => (BOOKS[id] || { n: id }).n,
    taught: s.dwTaught || [], walletsFull: store.data.wallets, recon: s.recon || {}, reconLog: s.reconLog || [], assets: store.data.assets || [], debts: store.data.debts || [], goals: store.data.goals || [],
    budgets: (api.curBook() === 'pribadi' ? s.budgets : s.bookBudgets?.[api.curBook()]) || {},
    rules: store.data.rules || [], payDay: s.dwPayday || 0, snaps: s.nwSnap || {}, noTip: s.dwNoTip || [], tipSeen: s.dwTipSeen || {},
  };
}
function hist() {
  if (!D.hist) {
    try { D.hist = JSON.parse(localStorage.getItem(HKEY) || '[]'); } catch { D.hist = []; }
    if (!Array.isArray(D.hist)) D.hist = [];
  }
  return D.hist;
}
function saveHist() {
  const h = hist(); if (h.length > HMAX) h.splice(0, h.length - HMAX);
  try { localStorage.setItem(HKEY, JSON.stringify(h)); } catch { /* storage full or blocked: the chat still works */ }
}
function remember(q, a) { hist().push({ q, a, at: Date.now() }); saveHist(); }

/* ---------------- text ---------------- */
// short amounts from rs() ("18rb", "1,5jt", "Rp500") and exact ones ("Rp1.234.567"): blurred when amounts are hidden
const MONEY = /(−?Rp[\d.,]+|−?\d+(?:,\d+)?(?:rb|jt|M)(?![a-z]))/g;
const rich = (t) => esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(MONEY, '<span class="m">$1</span>');
/** Every amount in drawn HTML (labels, buttons, rows, the question asked) marked so it blurs when amounts are hidden;
 *  only text between tags is touched, and amounts already marked are left as they are. */
function markMoney(html) {
  let prev = '', svg = 0;
  return html.split(/(<[^>]+>)/).map((part) => {
    if (part.startsWith('<')) { prev = part; if (/^<svg\b/i.test(part)) svg++; else if (/^<\/svg>/i.test(part)) svg = Math.max(0, svg - 1); return part; }
    if (svg || /^<[a-z][^>]*\bclass="(?:[^"]*\s)?m(?:\s[^"]*)?"/.test(prev)) return part; // (never inside a chart's SVG)
    return part.replace(MONEY, '<span class="m">$1</span>');
  }).join('');
}
function dayLbl(ts) {
  const d = new Date(ts), k = todayStr(d); if (k === todayStr()) return 'Hari ini';
  const y = new Date(); y.setDate(y.getDate() - 1); if (k === todayStr(y)) return 'Kemarin';
  return `${HARI_P[d.getDay()]}, ${d.getDate()} ${BLN[d.getMonth()]}${d.getFullYear() !== new Date().getFullYear() ? ' ' + d.getFullYear() : ''}`;
}
function greet() { const h = new Date().getHours(); return h >= 4 && h < 11 ? 'Pagi' : h >= 11 && h < 15 ? 'Siang' : h >= 15 && h < 18 ? 'Sore' : 'Malam'; }
const QW = /\b(berapa|brp|kapan|kpn|apa|mana|siapa|gimana|bagaimana|kenapa|mengapa|habis|total|cari|tampilkan|rata|transaksi|pengeluaran|pemasukan|bulan|minggu|hari)\b/i;
/** A short reply to "mau dipanggil apa?" is a name, not a question. */
const looksLikeName = (t, r) => t.trim().split(/\s+/).length <= 4 && !/[\d?]/.test(t) && !QW.test(t) && !['hello', 'thanks', 'help', 'who', 'nick'].includes(r.read.q.intent);
function cleanName(t) {
  const s = t.trim().replace(/[.!,]+$/, '')
    .replace(/^(panggil(in)?|sebut)\s+(aku|saya|gue|gw|gua)?\s*/i, '').replace(/^(nama(ku| saya)?|aku|saya|gue|gw|gua)\s+/i, '')
    .replace(/\s+(aja|saja|ya|yah|dong|deh|sih)$/i, '').trim();
  return s.split(/\s+/).filter(Boolean).map((x) => x.charAt(0).toUpperCase() + x.slice(1)).join(' ').slice(0, 24);
}

/* ---------------- drawing ---------------- */
const chip = (c, alt = false) => `<button class="dw-chip${alt ? ' dw-alt' : ''}" data-dw="ask" data-q="${esc(c.ask)}" data-l="${esc(c.label)}">${esc(c.label)}</button>`;
function introHTML() {
  const s = store.data.settings, nick = s.dwNick, askNick = !nick && !s.dwAsked;
  if (askNick) D.wantNick = true;
  const chips = askNick
    ? [...(s.name ? [`<button class="dw-chip" data-dw="nick" data-v="${esc(s.name)}">Panggil aku ${esc(s.name)}</button>`] : []), '<button class="dw-chip dw-alt" data-dw="nickSkip">Nanti aja</button>']
    : (deskOn() && api.deskPeriod ? periodStarters(api.deskPeriod(), todayStr()) : firstQuestions(env(), 4)).map((c) => chip(c));
  return `<div class="dw-hero"><span class="dw-av dw-avl">${FACE}</span><h2>${greet()}${nick ? ', ' + esc(nick) : ''}!</h2>
    <p>${askNick ? 'Aku <b>Dwit</b>, teman ngecek catatan keuanganmu. Sebelum mulai — enaknya aku panggil kamu apa?' : `Tanya apa aja soal catatanmu. Angkanya aku hitung sendiri dari catatan di ${deskOn() ? 'perangkat' : 'HP'} ini.`}</p>
    <div class="dw-chips dw-cc">${chips.join('')}</div></div>`;
}
const meHTML = (q, fresh = false) => `<div class="dw-me${fresh ? ' dw-new' : ''}"><span>${markMoney(esc(q))}</span></div>`;
function rowHTML(r) {
  const c = r.type === 'tf' ? { c: '#3D7BFF', i: 'arrow-left-right' } : CATS[r.cat] || { c: '#94A3B8', i: 'tag' };
  const sign = r.type === 'in' ? '+' : r.type === 'out' ? '−' : '';
  return `<button class="dw-row" data-dw="row" data-id="${esc(r.id)}" data-rcpt="${esc(r.rcpt || '')}" data-book="${esc(r.book || 'pribadi')}">
    <span class="dw-ic" style="--c:${c.c}"><i data-lucide="${c.i}"></i></span><span class="dw-rm"><b>${esc(r.title)}</b><small>${esc(r.sub)}</small></span><em class="m dw-t-${r.type}">${sign}${esc(rs(r.amt))}</em></button>`;
}
function botHTML(a, fresh = false) {
  const compact = store.data.settings.dwCompact, out = [`${a.ai ? '<span class="dw-aib"><i data-lucide="sparkles"></i>Diterjemahkan AI</span>' : ''}${a.follow ? `<button class="dw-follow" data-dw="edit" data-q="${esc(a.follow)}">Aku anggap: <b>${esc(a.follow)}</b></button>` : ''}<p class="dw-txt">${rich(a.text)}</p>`], det = [];
  const big = a.big ? `<div class="dw-big dw-tone-${a.tone || 'flat'}"><b class="m">${esc(a.big)}</b>${a.bigSub ? `<small>${esc(a.bigSub)}</small>` : ''}</div>` : '';
  const chart = (a.chart ? chartHTML(a.chart, a.tone) : a.chart2 ? chart2HTML(a.chart2, a.tone) : a.proj ? projHTML(a.proj, a.tone) : a.fall ? fallHTML(a.fall) : a.bars ? barsHTML(a.bars) : '') + walletsHTML(a.wallets) + holdingsHTML(a.holdings) + progressHTML(a.progress) + ledgerHTML(a.ledger) + tipsHTML(a.tips) + budSugHTML(a.budgetSug) + recHTML(a.rec) + planHTML(a.plan);
  if (big && !compact) out.push(big);
  if (chart && !compact) out.push(chart);
  if (a.ins?.length) out.push(insHTML(a.ins));
  if (a.aiPerm) out.push(aiPermHTML(a.aiPerm));
  if (a.assume) out.push(`<div class="dw-assume"><i data-lucide="info"></i><span>${rich(a.assume)}</span></div>`);
  if (a.alts?.length) out.push(`<div class="dw-chips"><span class="dw-cl">Maksudmu yang lain?</span>${a.alts.map((c) => chip(c, true)).join('')}</div>`);
  if (big && compact) det.push(big);
  if (chart && compact) det.push(chart);
  if (a.rows?.length) det.push(`<div class="dw-rows">${a.rows.map(rowHTML).join('')}${a.more ? `<div class="dw-more">+${a.more} transaksi lainnya</div>` : ''}</div>`);
  if (a.how?.length) det.push(`<details class="dw-how"><summary><i data-lucide="list-checks"></i>Cara hitung</summary><ul>${a.how.map((h) => `<li>${rich(h)}</li>`).join('')}</ul></details>`);
  if (det.length) out.push(compact ? `<button class="dw-det" data-dw="det" aria-expanded="false"><i data-lucide="chevron-down"></i>Rincian</button><div class="dw-detail">${det.join('')}</div>` : det.join(''));
  if (a.choose?.length) out.push(`<div class="dw-chips">${a.choose.map((c) => `<button class="dw-chip" data-dw="ask" data-q="${esc(c.ask)}" data-l="${esc(c.label)}" data-tm="${c.tm}">${esc(c.label)}</button>`).join('')}</div>`);
  // AI help: offered when Dwit did not understand or is unsure, and after "Bukan ini maksudku"
  const aiQ = a.aiQ || (!a.ai && a.typed && (['unknown', 'none', 'soon'].includes(a.kind) || a.alts?.length) ? a.typed : '');
  if (aiQ) out.push(`<div class="dw-chips"><button class="dw-chip dw-alt dw-aic" data-dw="aiAsk" data-q="${esc(aiQ)}"><i data-lucide="sparkles"></i>Tanya AI</button></div>`);
  if (a.fixAlts?.length) out.push(`<div class="dw-chips">${a.fixAlts.map((c) => `<button class="dw-chip dw-alt" data-dw="ask" data-q="${esc(c.ask)}" data-l="${esc(c.label)}" data-fix="1">${esc(c.label)}</button>`).join('')}<button class="dw-chip" data-dw="fixType">Ketik maksudmu</button></div>`);
  if (a.teach && a.teachAsk) out.push(`<div class="dw-chips dw-teach"><button class="dw-chip" data-dw="teachSave" data-t="${esc(JSON.stringify(a.teach))}">${a.teachAsk === 'remember' ? 'Ingat' : 'Simpan'}</button><button class="dw-chip dw-alt" data-dw="teachNo">${a.teachAsk === 'remember' ? 'Sekali ini saja' : 'Batal'}</button></div>`);
  if (a.taughtList) out.push(taughtHTML());
  if (a.confirm && fresh) out.push('<div class="dw-chips dw-teach"><button class="dw-chip" data-dw="budYes">Ya, pasang</button><button class="dw-chip dw-alt" data-dw="budNo">Batal</button></div>');
  if (a.rekap && deskOn()) out.push(`<div class="dw-chips"><button class="dw-chip dw-alt dw-rk" data-dw="rekap" data-r="${esc(JSON.stringify(a.rekap))}"><i data-lucide="layout-dashboard"></i>Tampilkan di rekap</button></div>`);
  if (a.next?.length) out.push(`<div class="dw-chips dw-nx">${a.next.map((c) => chip(c)).join('')}</div>`);
  if (a.asked && !['chat', 'unknown', 'soon'].includes(a.kind)) out.push(`<div class="dw-foot"><button class="dw-wrong" data-dw="wrong" data-q="${esc(a.asked)}" data-s="${esc(a.said || '')}">Bukan ini maksudku</button>${a.typed && !a.ai && !aiQ ? `<button class="dw-wrong" data-dw="aiAsk" data-q="${esc(a.typed)}">Tanya AI</button>` : ''}</div>`);
  return `<div class="dw-bot dw-k-${a.kind}${fresh ? ' dw-new' : ''}"><span class="dw-av">${FACE}</span><div class="dw-card">${markMoney(out.join(''))}</div></div>`;
}

/* ---------------- price chart: a line with dots, first and last labelled, tap a dot for its date and price ---------------- */
const dShort = (d) => `${Number(d.slice(8))} ${BLN[Number(d.slice(5, 7)) - 1]}${d.slice(0, 4) !== todayStr().slice(0, 4) ? ' ' + d.slice(2, 4) : ''}`;
const perLbl = (v, unit) => `${rs(v)}${unit ? '/' + unit : ''}`;
function chartHTML(c, tone) {
  const pts = c.pts || [], n = pts.length;
  if (n < 2) return '';
  const W = 300, H = 124, L = 16, R = 16, T = 28, B = 24;
  const ts = pts.map((p) => Date.parse(p.d + 'T00:00:00Z')), t0 = ts[0], t1 = ts[n - 1];
  // half by date, half evenly: true to time, but purchases close together stay apart
  const xs = pts.map((p, i) => L + (W - L - R) * (0.5 * (i / (n - 1)) + 0.5 * (t1 > t0 ? (ts[i] - t0) / (t1 - t0) : i / (n - 1))));
  const vs = pts.map((p) => p.v), lo = Math.min(...vs), hi = Math.max(...vs);
  const ys = vs.map((v) => (hi === lo ? (T + H - B) / 2 : H - B - ((v - lo) / (hi - lo)) * (H - B - T)));
  const f = (x) => x.toFixed(1);
  const line = xs.map((x, i) => `${i ? 'L' : 'M'}${f(x)} ${f(ys[i])}`).join(' ');
  const area = `${line} L${f(xs[n - 1])} ${H - B} L${f(xs[0])} ${H - B} Z`;
  const dots = pts.map((p, i) => `<g class="dw-ch-pt${p.k ? ' dw-ch-' + p.k : ''}" data-dw="pt" data-i="${i}"><circle class="dw-ch-hit" cx="${f(xs[i])}" cy="${f(ys[i])}" r="13"/><circle class="dw-ch-dot" cx="${f(xs[i])}" cy="${f(ys[i])}" r="${p.k ? 5 : 3.6}"/></g>`).join('');
  const lbl = (i, anchor) => `<text class="dw-ch-v m" x="${f(xs[i])}" y="${f(ys[i] - 10)}" text-anchor="${anchor}">${esc(rs(vs[i]))}</text>`;
  const dates = `<text class="dw-ch-d" x="${f(xs[0])}" y="${H - 6}" text-anchor="start">${dShort(pts[0].d)}</text><text class="dw-ch-d" x="${f(xs[n - 1])}" y="${H - 6}" text-anchor="end">${dShort(pts[n - 1].d)}</text>`;
  return `<div class="dw-chart dw-tone-${tone || 'flat'}" data-pts="${esc(JSON.stringify(pts.map((p) => [p.d, p.v])))}" data-unit="${esc(c.unit || '')}">
    <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Grafik harga${c.unit ? ' per ' + esc(c.unit) : ''}, ${n} pembelian"><path class="dw-ch-area" d="${area}"/><path class="dw-ch-line" pathLength="1" d="${line}"/>${dots}${lbl(0, 'start')}${n > 1 ? lbl(n - 1, 'end') : ''}${dates}</svg>
    <div class="dw-ch-cap">Ketuk titik untuk lihat harganya</div></div>`;
}

/* ---------------- period chart: two running totals, this period solid, the one compared dashed ---------------- */
const WEEK = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];
function c2Label(c, i, long = false) {
  if (c.unit === 'bulan') return BLN[(Number(c.from[1].slice(5, 7)) - 1 + i) % 12];
  if (Math.max(c.a.v.length, c.b.v.length) === 7) return long ? HARI_P[(i + 1) % 7] : WEEK[i];
  return long ? `Hari ke-${i + 1}` : String(i + 1);
}
function c2Cap(c, i) {
  const A = c.a.v, B = c.b.v;
  const v = (arr) => (i < arr.length ? `<b class="m">${esc(rs(arr[i]))}</b>` : '–');
  return `${esc(c2Label(c, i, true))}: ${esc(c.a.label)} ${v(A)} · ${esc(c.b.label)} ${v(B)}`;
}
function chart2HTML(c, tone) {
  const A = c.a.v || [], B = c.b.v || [], n = Math.max(A.length, B.length);
  if (n < 2) return '';
  const W = 300, H = 132, L = 14, R = 14, T = 30, Bm = 22, f = (x) => x.toFixed(1);
  const X = (i) => L + (W - L - R) * (i / (n - 1)), hi = Math.max(1, ...A, ...B), Y = (v) => H - Bm - (v / hi) * (H - Bm - T);
  const path = (vs) => vs.map((v, i) => `${i ? 'L' : 'M'}${f(X(i))} ${f(Y(v))}`).join(' ');
  const ai = A.length - 1, bi = Math.min(c.at, B.length - 1), step = (W - L - R) / (n - 1);
  const hits = Array.from({ length: n }, (_, i) => `<rect class="dw-c2-hit" data-dw="c2" data-i="${i}" x="${f(X(i) - step / 2)}" y="0" width="${f(step)}" height="${H}"/>`).join('');
  const lg = `<g class="dw-c2-lg"><line class="dw-c2-a" x1="${L}" y1="10" x2="${L + 16}" y2="10"/><text x="${L + 21}" y="13.5">${esc(c.a.label)}</text>`
    + `<line class="dw-c2-b" x1="${L + 104}" y1="10" x2="${L + 120}" y2="10"/><text x="${L + 125}" y="13.5">${esc(c.b.label)}</text></g>`;
  const axis = `<text class="dw-ch-d" x="${L}" y="${H - 6}" text-anchor="start">${esc(c2Label(c, 0))}</text><text class="dw-ch-d" x="${W - R}" y="${H - 6}" text-anchor="end">${esc(c2Label(c, n - 1))}</text>`;
  return `<div class="dw-chart dw-c2 dw-tone-${tone || 'flat'}" data-c="${esc(JSON.stringify(c))}">
    <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Grafik total berjalan: ${esc(c.a.label)} dibanding ${esc(c.b.label)}">${lg}
      <line class="dw-c2-base" x1="${L}" y1="${H - Bm}" x2="${W - R}" y2="${H - Bm}"/>
      <path class="dw-c2-b" d="${path(B)}"/><path class="dw-ch-line dw-c2-a" pathLength="1" d="${path(A)}"/>
      <line class="dw-c2-guide" x1="${f(X(ai))}" y1="${T - 6}" x2="${f(X(ai))}" y2="${H - Bm}"/>
      <circle class="dw-c2-db" cx="${f(X(bi))}" cy="${f(Y(B[bi]))}" r="4"/><circle class="dw-c2-da" cx="${f(X(ai))}" cy="${f(Y(A[ai]))}" r="5"/>
      ${axis}${hits}</svg>
    <div class="dw-ch-cap">${c2Cap(c, Math.min(ai, bi))}</div></div>`;
}
function chart2Tap(rect) {
  const box = rect.closest('.dw-c2'); if (!box) return;
  let c; try { c = JSON.parse(box.dataset.c || '{}'); } catch { return; }
  const i = Number(rect.dataset.i), x = Number(rect.getAttribute('x')) + Number(rect.getAttribute('width')) / 2;
  const g = box.querySelector('.dw-c2-guide'); if (g) { g.setAttribute('x1', x.toFixed(1)); g.setAttribute('x2', x.toFixed(1)); }
  box.querySelector('.dw-ch-cap').innerHTML = c2Cap(c, i);
}

/* ---------------- runway: the balance day by day to payday (bills and income as dots), tap a day ---------------- */
// estimates are shown rounded like Dwit says them (10rb steps under 1jt, 50rb above); the money now is exact
const rough = (n) => { const a = Math.abs(n), s = a < 100_000 ? 1000 : a < 1_000_000 ? 10_000 : 50_000; return Math.sign(n) * Math.round(a / s) * s; };
const isoAdd = (iso, n) => { const d = new Date(iso + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
function projCap(c, i) {
  const v = i ? rough(c.pts[i]) : c.pts[i], d = i ? isoAdd(c.from, i - 1) : c.from, mk = (c.marks || []).filter((m) => m.i === i).map((m) => m.label);
  const dl = dayLbl(Date.parse(d + 'T12:00:00'));
  return `${i ? esc(dl === 'Hari ini' ? 'Akhir hari ini' : dl) : 'Sekarang'}${mk.length ? ` · ${esc(mk.join(', '))}` : ''} · <b class="m${v < 0 ? ' dw-neg' : ''}">${esc(rs(v))}</b>`;
}
function projHTML(c, tone) {
  const v = c.pts || [], n = v.length;
  if (n < 2) return '';
  const W = 300, H = 132, L = 14, R = 14, T = 26, B = 22, f = (x) => x.toFixed(1);
  const lo = Math.min(0, ...v), hi = Math.max(1, ...v), X = (i) => L + (W - L - R) * (i / (n - 1)), Y = (y) => T + (H - B - T) * (1 - (y - lo) / (hi - lo || 1));
  const line = v.map((y, i) => `${i ? 'L' : 'M'}${f(X(i))} ${f(Y(y))}`).join(' '), base = f(Y(Math.max(lo, 0)));
  const area = `${line} L${f(X(n - 1))} ${base} L${f(X(0))} ${base} Z`, step = (W - L - R) / (n - 1);
  const zero = lo < 0 ? `<line class="dw-pj-zero" x1="${L}" y1="${f(Y(0))}" x2="${W - R}" y2="${f(Y(0))}"/><text class="dw-pj-zl" x="${L}" y="${f(Y(0) - 4)}">0</text>` : '';
  const marks = (c.marks || []).filter((m) => m.i < n).map((m) => `<circle class="dw-pj-mk dw-pj-${m.kind}" cx="${f(X(m.i))}" cy="${f(Y(v[m.i]))}" r="3.6"/>`).join('');
  const hits = v.map((_, i) => `<rect class="dw-c2-hit" data-dw="pj" data-i="${i}" x="${f(X(i) - step / 2)}" y="0" width="${f(step)}" height="${H}"/>`).join('');
  const lbl = (i, anchor) => `<text class="dw-ch-v m" x="${f(X(i))}" y="${f(Y(v[i]) - 9)}" text-anchor="${anchor}">${esc(rs(i ? rough(v[i]) : v[i]))}</text>`;
  const right = c.endLabel === 'saat gajian' ? `${dShort(c.end)} · gajian` : `${dShort(isoAdd(c.from, n - 2))}`;
  const axis = `<text class="dw-ch-d" x="${L}" y="${H - 6}" text-anchor="start">Hari ini</text><text class="dw-ch-d" x="${W - R}" y="${H - 6}" text-anchor="end">${esc(right)}</text>`;
  return `<div class="dw-chart dw-pj dw-tone-${tone || 'flat'}" data-c="${esc(JSON.stringify(c))}">
    <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Perkiraan saldo dari hari ini sampai ${esc(right)}: ${esc(rs(v[0]))} menjadi sekitar ${esc(rs(rough(v[n - 1])))}">
      <path class="dw-ch-area" d="${area}"/>${zero}<path class="dw-ch-line" pathLength="1" d="${line}"/>${marks}
      <line class="dw-c2-guide" x1="${f(X(n - 1))}" y1="${T - 8}" x2="${f(X(n - 1))}" y2="${H - B}"/><circle class="dw-pj-end" cx="${f(X(n - 1))}" cy="${f(Y(v[n - 1]))}" r="4.6"/>
      ${lbl(0, 'start')}${lbl(n - 1, 'end')}${axis}${hits}</svg>
    <div class="dw-ch-cap">Ketuk grafik untuk lihat perkiraan saldo per hari</div></div>`;
}
function projTap(rect) {
  const box = rect.closest('.dw-pj'); if (!box) return;
  let c; try { c = JSON.parse(box.dataset.c || '{}'); } catch { return; }
  const i = Number(rect.dataset.i), x = Number(rect.getAttribute('x')) + Number(rect.getAttribute('width')) / 2;
  const g = box.querySelector('.dw-c2-guide'); if (g) { g.setAttribute('x1', x.toFixed(1)); g.setAttribute('x2', x.toFixed(1)); }
  box.querySelector('.dw-ch-cap').innerHTML = projCap(c, i);
}
/* ---------------- "kenapa": a waterfall — the total before, each cause (+ red, − green), the total now ---------------- */
function fallHTML(f) {
  if (!f?.steps?.length) return '';
  let c = f.from.v; const cs = [c]; for (const s of f.steps) { c += s.v; cs.push(c); }
  const hi = Math.max(1, f.from.v, f.to.v, ...cs), pc = (x) => (Math.max(0, x) / hi) * 100;
  const row = (lab, a, b, val, cls, i) => `<div class="dw-wf-r ${cls}" role="listitem" style="--l:${pc(Math.min(a, b)).toFixed(2)}%;--w:${Math.max(1.2, Math.abs(pc(b) - pc(a))).toFixed(2)}%;--i:${i}"><span class="dw-wf-l">${esc(lab)}</span><span class="dw-wf-t"><i></i></span><b class="m">${esc(val)}</b></div>`;
  let cur = f.from.v; const rows = [row(f.from.label, 0, f.from.v, rs(f.from.v), 'dw-wf-base', 0)];
  f.steps.forEach((s, i) => { rows.push(row(s.label, cur, cur + s.v, `${s.v > 0 ? '+' : '−'}${rs(Math.abs(s.v))}`, (s.v > 0) === (f.good === 'up') ? 'dw-wf-dn' : 'dw-wf-up', i + 1)); cur += s.v; });
  rows.push(row(f.to.label, 0, f.to.v, rs(f.to.v), 'dw-wf-now', f.steps.length + 1));
  return `<div class="dw-wf" role="list" aria-label="Dari ${esc(f.from.label)} ${esc(rs(f.from.v))} ke ${esc(f.to.label)} ${esc(rs(f.to.v))}">${rows.join('')}</div>`;
}
/* ---------------- saving tips: one card each, a what-if to try, "Sudah tahu", "Jangan sarankan" ---------------- */
function tipsHTML(ts) {
  if (!ts?.length) return '';
  return `<div class="dw-tips">${ts.map((t, i) => `<div class="dw-tip" style="--i:${i}"><div class="dw-tip-h"><b>${esc(t.title)}</b>${t.save ? `<em class="m${t.over ? ' dw-tip-over' : ''}">${t.over ? `lebih ±${esc(rs(t.save))}` : `±${esc(rs(t.save))}/bln`}</em>` : ''}</div><p>${rich(t.text)}</p>
    <div class="dw-tip-a">${t.ask ? `<button class="dw-chip" data-dw="ask" data-q="${esc(t.ask)}" data-l="${esc(t.askLabel || 'Hitung')}">${esc(t.askLabel || 'Hitung')}</button>` : ''}<button class="dw-tip-x" data-dw="tipSeen" data-k="${esc(t.key)}">Sudah tahu</button>${t.cat ? `<button class="dw-tip-x" data-dw="tipNo" data-c="${esc(t.cat)}">Jangan sarankan ${esc(CATS[t.cat]?.n || t.cat)}</button>` : ''}</div></div>`).join('')}</div>`;
}
/* ---------------- insights (stage 7): cards with one sentence, a question to ask, and "Sudah tahu" ---------------- */
function insHTML(list) {
  const no = store.data.settings.dwInsNo || {};
  return `<div class="dw-ins">${list.map((i, k) => (no[i.key] === i.sig
    ? '<div class="dw-ins-c dw-ins-x"><span class="dw-done">Ditandai sudah tahu.</span></div>'
    : `<div class="dw-ins-c dw-ins-${esc(i.kind)}" style="--i:${k}"><span class="dw-ins-ic"><i data-lucide="${esc(i.icon)}"></i></span><div class="dw-ins-m"><b>${esc(i.title)}</b><p>${rich(i.text)}</p>
      <div class="dw-tip-a"><button class="dw-chip" data-dw="ask" data-q="${esc(i.ask)}" data-l="${esc(i.ask.charAt(0).toUpperCase() + i.ask.slice(1))}">${esc(i.askLabel)}</button><button class="dw-tip-x" data-dw="insNo" data-k="${esc(i.key)}" data-s="${esc(i.sig)}">Sudah tahu</button></div></div></div>`)).join('')}</div>`;
}
/** The insights now: up to 3, most important first, without the ones marked "Sudah tahu" (unless they changed). */
function curIns() {
  const s = store.data.settings; if (s.dwInsOff || !s.onboarded) return [];
  try { const no = s.dwInsNo || {}; return insights(lex(), todayStr(), api.curBook()).filter((i) => no[i.key] !== i.sig).slice(0, 3); } catch (e) { console.error(e); return []; }
}
/** When Dwit opens: what is new since last time comes as Dwit's newest message. */
function postIns() {
  if (!D.open || D.wantNick || D.busy) return;
  const shown = store.data.settings.dwInsShown || {}, fresh = curIns().filter((i) => shown[i.key] !== i.sig);
  if (fresh.length) {
    const nick = store.data.settings.dwNick, warn = fresh.some((i) => i.kind === 'warn');
    const a = { kind: 'chat', text: warn ? `${nick ? `${nick}, ada` : 'Ada'} yang beda dari biasanya bulan ini:` : `Kabar dari catatanmu bulan ini${fresh.some((i) => i.kind === 'good') ? ' 👍' : ''}:`, ins: fresh };
    body.insertAdjacentHTML('beforeend', dayDiv(Date.now()) + botHTML(a, true)); api.icons(); remember('', a); scrollEnd();
    const next = { ...shown }; for (const i of fresh) next[i.key] = i.sig;
    store.setSetting('dwInsShown', Object.fromEntries(Object.entries(next).slice(-80)));
  }
  syncDot();
}
/** A small red dot on Dwit's face while a warning has not been seen. */
function syncDot() {
  if (!fab) return;
  D.dotRev = store.rev(); D.dotDay = todayStr();
  const shown = store.data.settings.dwInsShown || {};
  const on = !D.open && curIns().some((i) => i.kind === 'warn' && shown[i.key] !== i.sig);
  fab.classList.toggle('dw-dot', on); fab.setAttribute('aria-label', on ? 'Tanya Dwit — ada pengeluaran yang tak biasa' : 'Tanya Dwit');
}

/* ---------------- recording from a sentence: a preview card, strike out what is not wanted, Simpan / Ubah di form ---------------- */
function recHTML(rc) {
  if (!rc?.items?.length) return '';
  if (rc.done) return `<div class="dw-rec"><span class="dw-done">Tercatat ✓ ${rc.items.length > 1 ? `${rc.items.length} transaksi` : ''}</span></div>`;
  const row = (p, i) => {
    const c = p.type === 'tf' ? { c: '#3D7BFF', i: 'arrow-left-right', n: 'Transfer' } : CATS[p.cat] || { c: '#94A3B8', i: 'tag', n: p.cat };
    const its = p.items || [], q = its.length === 1 && (its[0].qty || 1) !== 1 ? `${String(its[0].qty).replace('.', ',')}${its[0].unit ? ' ' + its[0].unit : ''} × ${rs(Math.round(its[0].amount / its[0].qty))} · ` : its.length > 1 ? `${its.map((x) => `${x.name}${(x.qty || 1) !== 1 ? ` ×${String(x.qty).replace('.', ',')}` : ''}`).join(', ')} · ` : '';
    const where = p.type === 'tf' ? `${api.walletName(p.wallet)} → ${api.walletName(p.to)}${p.fee ? ` · admin ${rs(p.fee)}` : ''}` : `${q}${c.n}${p.sub ? ` · ${p.sub}` : ''} · ${api.walletName(p.wallet)}`;
    return `<label class="dw-rec-r" style="--i:${i}"><input type="checkbox" checked data-dw="recTog" data-i="${i}"><span class="dw-ic" style="--c:${c.c}"><i data-lucide="${c.i}"></i></span><span class="dw-rm"><b>${esc(p.note || c.n)}</b><small>${esc(where)} · ${esc(dayLbl(Date.parse(p.date + 'T12:00:00')))}</small></span><em class="m dw-t-${p.type}">${p.type === 'in' ? '+' : p.type === 'out' ? '−' : ''}${esc(rs(p.amount))}</em></label>`;
  };
  // (items that look like different categories: set them per item in the form)
  const mixed = rc.items.some((p) => p.mixed) ? '<div class="dw-assume"><i data-lucide="info"></i><span>Barangnya beda kategori — ketuk “Ubah di form” untuk mengatur kategori per barang.</span></div>' : '';
  return `<div class="dw-rec" data-k="${esc(rc.k)}" data-items="${esc(JSON.stringify(rc.items))}">${rc.items.map(row).join('')}${mixed}
    <div class="dw-chips"><button class="dw-chip" data-dw="recSave">${rc.items.length > 1 ? 'Simpan semua' : 'Simpan'}</button><button class="dw-chip dw-alt" data-dw="recForm">Ubah di form</button><button class="dw-tip-x" data-dw="recNo">Batal</button></div></div>`;
}
/* ---------------- a plan change: what changes, [Simpan] / [Batal], then Urungkan ---------------- */
function planHTML(pl) {
  if (!pl?.rows?.length) return '';
  if (pl.done) return `<div class="dw-rec"><span class="dw-done">${pl.danger ? 'Terhapus' : 'Tersimpan'} ✓</span></div>`;
  // (editing or deleting a transaction: [Hapus] in red, and the transaction itself can be opened instead)
  return `<div class="dw-rec dw-plan" data-p="${esc(JSON.stringify(pl.payload))}">${pl.rows.map(([k, v]) => `<div class="dw-plan-r"><span>${esc(k)}</span><b>${esc(v)}</b></div>`).join('')}
    ${pl.warn ? `<div class="dw-assume"><i data-lucide="info"></i><span>${esc(pl.warn)}</span></div>` : ''}
    <div class="dw-chips"><button class="dw-chip${pl.danger ? ' dw-danger' : ''}" data-dw="planSave">${pl.danger ? '<i data-lucide="trash-2"></i>Hapus' : 'Simpan'}</button>${pl.open ? `<button class="dw-tip-x" data-dw="planOpen" data-to="${esc(pl.open.to)}" data-id="${esc(pl.open.id)}">Buka ${pl.open.to === 'rcpt' ? 'struknya' : 'transaksinya'}</button>` : ''}<button class="dw-tip-x" data-dw="planNo">Batal</button></div></div>`;
}
/** The history entry of a preview card, to keep what happened to it. */
const recEntry = (k) => hist().find((m) => m.a?.rec?.k === k);
/* ---------------- suggested budgets: one row per category, and "Pasang anggaran ini" (asks first) ---------------- */
function budSugHTML(bs) {
  if (!bs?.items?.length) return '';
  const tag = (i) => (i.flag === 'tight' ? '<em class="dw-bs-t">terlalu ketat</em>' : i.flag === 'loose' ? '<em class="dw-bs-l">cukup longgar</em>' : '');
  return `<div class="dw-bs">${bs.items.map((i, k) => `<div class="dw-bs-r" style="--i:${k}"><span class="dw-bs-n"><b>${esc(CATS[i.cat]?.n || i.cat)}</b><small>biasanya ${esc(rs(i.avg))}${i.now ? ` · sekarang ${esc(rs(i.now))}` : ''} ${tag(i)}</small></span><b class="m">${esc(rs(i.sug))}</b></div>`).join('')}
    <button class="dw-chip dw-bs-set" data-dw="budSet" data-b="${esc(JSON.stringify(bs))}">Pasang anggaran ini</button></div>`;
}
/** Set suggested budgets in the book they were made for (after the person confirmed); undoable. */
function setBudgets(bs) {
  const s = store.data.settings, own = bs.book === 'pribadi';
  const before = { ...((own ? s.budgets : s.bookBudgets?.[bs.book]) || {}) }, next = { ...before };
  for (const i of bs.items) next[i.cat] = i.sug;
  const save = (b) => (own ? store.setSetting('budgets', b) : store.setSetting('bookBudgets', { ...(store.data.settings.bookBudgets || {}), [bs.book]: b }));
  save(next); api.refresh?.();
  toast(`${bs.items.length} anggaran dipasang`, () => { save(before); api.refresh?.(); });
}
/** Stop (on: false) or start suggesting a category; synced with the backup. */
function setNoTip(cat, on) {
  const list = (store.data.settings.dwNoTip || []).filter((c) => c !== cat);
  store.setSetting('dwNoTip', on ? list : [...list, cat]);
}
/* the small statement under it: money now, what goes out and comes in, what is left */
function ledgerHTML(ls) {
  if (!ls?.length) return '';
  return `<div class="dw-ldg">${ls.map((l, i) => `<div class="dw-ldg-r dw-ldg-${l.kind}" style="--i:${i}"><span class="dw-ldg-l"><b>${esc(l.label)}</b>${l.sub ? `<small>${esc(l.sub)}</small>` : ''}</span><em class="m${l.v < 0 && l.kind !== 'out' ? ' dw-neg' : ''}">${l.v < 0 ? '−' : l.kind === 'in' ? '+' : ''}${esc(rs(Math.abs(l.v)))}</em></div>`).join('')}</div>`;
}

/* ---------------- side by side: one bar per shop / seller, the cheaper one green ---------------- */

/* ---------------- wallets: coloured rows with the balance, tap to open the wallet ---------------- */
function walletsHTML(ws) {
  if (!ws?.length) return '';
  return `<div class="dw-wals">${ws.map((w, i) => `<button class="dw-wal" data-dw="wal" data-id="${esc(w.id)}" style="--c:${esc(w.color || '#94A3B8')};--i:${i}">
    <span class="dw-wal-dot"></span><span class="dw-wal-n"><b>${esc(w.name)}</b>${w.sub ? `<small>${esc(w.sub)}</small>` : ''}</span><em class="m${w.v < 0 ? ' dw-neg' : ''}">${esc(rs(w.v))}</em></button>`).join('')}</div>`;
}

/* ---------------- investments: one row per asset, value and gain, tap to open it ---------------- */
function holdingsHTML(hs) {
  if (!hs?.length) return '';
  const pc = (p) => (p === null || p === undefined ? '' : ` (${p >= 0 ? '+' : '−'}${String(Math.round(Math.abs(p) * 1000) / 10).replace('.', ',')}%)`);
  return `<div class="dw-wals">${hs.map((h, i) => `<button class="dw-wal" data-dw="asset" data-id="${esc(h.id)}" style="--c:${esc(h.color || '#94A3B8')};--i:${i}">
    <span class="dw-wal-dot dw-hold-dot"></span><span class="dw-wal-n"><b>${esc(h.name)}</b><small>${esc([h.kind, h.sub].filter(Boolean).join(' · '))}</small></span>
    <span class="dw-hold-v"><em class="m">${esc(rs(h.v))}</em>${Math.abs(h.gain) >= 1 ? `<small class="m ${h.gain > 0 ? 'dw-up' : 'dw-dn'}">${h.gain > 0 ? '+' : '−'}${esc(rs(Math.abs(h.gain)))}${pc(h.gainPct)}</small>` : ''}</span></button>`).join('')}</div>`;
}

/* ---------------- budgets, goals, debts: progress bars, tap to open them ---------------- */
function progressHTML(ps) {
  if (!ps?.length) return '';
  return `<div class="dw-progs">${ps.map((p, i) => {
    const pct = p.max > 0 ? p.v / p.max : 0, w = Math.max(2, Math.min(100, Math.round(pct * 100)));
    return `<button class="dw-prog dw-prog-${p.tone}" data-dw="plan" data-kind="${esc(p.kind)}" data-id="${esc(p.id)}" style="--w:${w}%;--i:${i}${p.color ? `;--c:${esc(p.color)}` : ''}">
      <span class="dw-prog-h"><b>${esc(p.label)}</b><em>${Math.round(pct * 100)}%</em></span><span class="dw-prog-t"><i></i></span><small class="m">${esc(p.sub)}</small></button>`;
  }).join('')}</div>`;
}
function barsHTML(b) {
  const items = b.items || [];
  if (items.length < 2) return '';
  const hi = Math.max(1, ...items.map((i) => i.v)), plain = !items.some((i) => i.best);
  const head = b.title || (b.unit === 'total 3 bulan' ? 'Total belanja 3 bulan terakhir' : /^sekali/.test(b.unit) ? `Rata-rata ${b.unit}` : b.unit ? `Harga terakhir per ${b.unit}` : 'Harga terakhir');
  const val = (v) => (b.unit === 'kali' ? `${v}x` : rs(v));
  return `<div class="dw-bars${plain ? ' dw-plain' : ''}"><div class="dw-bars-u">${esc(head)}</div>${items.map((it, i) => `<div class="dw-bar${it.best ? ' dw-bar-best' : ''}${it.hot ? ' dw-bar-hot' : ''}" style="--w:${Math.max(4, Math.round((it.v / hi) * 100))}%;--i:${i}">
    <span class="dw-bar-l"><span>${esc(it.label)}</span>${it.sub ? `<small>${esc(it.sub)}</small>` : ''}</span><span class="dw-bar-t"><i></i></span><b class="${b.unit === 'kali' ? '' : 'm'}">${esc(val(it.v))}</b></div>`).join('')}</div>`;
}
function chartTap(g) {
  const box = g.closest('.dw-chart'); if (!box) return;
  let pts = []; try { pts = JSON.parse(box.dataset.pts || '[]'); } catch { /* old data */ }
  const p = pts[Number(g.dataset.i)]; if (!p) return;
  box.querySelectorAll('.dw-ch-sel').forEach((x) => x.classList.remove('dw-ch-sel'));
  g.classList.add('dw-ch-sel');
  box.querySelector('.dw-ch-cap').innerHTML = `${esc(dayLbl(Date.parse(p[0] + 'T12:00:00')))} · <b class="m">${esc(perLbl(p[1], box.dataset.unit))}</b>`;
}
const TYPING = `<div class="dw-bot dw-typing" aria-label="Dwit sedang mengetik"><span class="dw-av">${FACE}</span><div class="dw-card"><i></i><i></i><i></i></div></div>`;
function dayDiv(ts) { const l = dayLbl(ts); if (l === D.lastDay) return ''; D.lastDay = l; return `<div class="dw-day">${l}</div>`; }
function render() {
  let html = introHTML(); D.lastDay = '';
  for (const m of hist()) { html += dayDiv(m.at); if (m.q) html += meHTML(m.q); if (m.a) html += botHTML(m.a); }
  body.innerHTML = html; api.icons(); syncInput();
}
function refreshHero() { const h = body.querySelector('.dw-hero'); if (h) { h.outerHTML = introHTML(); api.icons(); } syncInput(); }
function scrollEnd() { body.scrollTop = body.scrollHeight; }
/** Bring the newest question to the top so its answer reads from the start (the browser stops at the bottom). */
function scrollToLast() {
  const me = [...body.querySelectorAll('.dw-me')].pop();
  const top = me ? me.offsetTop - 10 : body.scrollHeight;
  if (reduced()) body.scrollTop = top; else body.scrollTo({ top, behavior: 'smooth' });
}
function syncInput() {
  input.placeholder = D.wantNick ? 'Ketik nama panggilanmu…' : D.fixWait && D.fix?.said ? `Ketik maksudmu untuk “${D.fix.said}”…` : 'Tanya apa aja… mis. kapan terakhir beli bakso';
  root.querySelector('.dw-send').disabled = !input.value.trim();
}

/* ---------------- talking ---------------- */
const CTX_MS = 30 * 60 * 1000;
function answerFor(text, tm) {
  const r = ask(text, env(), D.ctx?.read || null, { taughtMode: tm || undefined });
  D.last = r;
  r.answer.asked = r.follow || text; r.answer.said = (r.read.subj || []).join(' '); r.answer.typed = text;
  if (r.answer.forget) { const e = removeTaught(r.answer.forget); if (e) toast(`Ajaran “${e.word}” dihapus`, () => saveTaught(e)); }
  if (!['chat', 'unknown', 'soon'].includes(r.answer.kind)) D.ctx = { read: r.read, at: Date.now() };
  // where it points on the laptop's rekap (the button shows on the laptop only)
  try { const g = rekapTarget(r.read, r.answer, api.curBook()); if (g) r.answer.rekap = g; } catch (e) { console.error(e); }
  if (r.answer.nick) { setNick(r.answer.nick); return r.answer; }
  // payday: Dwit asked for it (remember the question), or it was said (save it; the question is asked again after)
  if (r.answer.payAsk) D.payWait = r.answer.payAsk;
  if (r.answer.noTip) setNoTip(r.answer.noTip.cat, r.answer.noTip.on);
  // a command: the app parses what to record (shown as a preview first), or opens a screen after the answer
  if (r.answer.cmd?.kind === 'record') {
    // several in one sentence: one line each, as the quick-record box reads them (a comma inside "1,5jt" stays)
    r.answer.cmd.text = r.answer.cmd.text.replace(/\s*;\s*|,(?!\d)\s*/g, '\n').trim();
    const items = (api.parse?.(r.answer.cmd.text) || []).filter((p) => p.amount > 0).map((p) => ({ type: p.type, cat: p.cat, sub: p.sub, amount: p.amount, wallet: p.wallet, to: p.to, note: p.note, date: p.date, fee: p.fee || 0, feeMem: p.feeMem ?? null, ...(p.split ? { split: p.split } : {}), ...(p.items ? { items: p.items } : {}), ...(p.mixed ? { mixed: true } : {}) }));
    if (items.length) r.answer.rec = { k: String(Date.now()) + Math.random().toString(36).slice(2, 6), items };
    else r.answer.text = 'Aku belum bisa membaca jumlahnya. Coba misalnya “catat bakso 15rb pakai gopay”.';
  }
  if (r.answer.cmd?.kind === 'open') D.openPend = r.answer.cmd;
  if (r.answer.payDay) { store.setSetting('dwPayday', r.answer.payDay); if (D.payWait) r.answer.next = undefined; }
  if (D.wantNick && looksLikeName(text, r)) {
    const n = cleanName(text);
    if (n) { setNick(n); return { kind: 'chat', text: pickOne([`Siap, ${n}! Mulai sekarang aku panggil gitu ya 😄 Mau cek apa dulu?`, `Oke ${n}, noted! Mau tanya apa nih?`, `Halo ${n}! Salam kenal. Coba tanya sesuatu soal catatanmu:`]), next: firstQuestions(env(), 3) }; }
  }
  if (D.wantNick) { D.wantNick = false; if (!store.data.settings.dwAsked) store.setSetting('dwAsked', true); refreshHero(); }
  return r.answer;
}
function setNick(n) { store.setSetting('dwNick', n); store.setSetting('dwAsked', true); D.wantNick = false; refreshHero(); }
/** A message from Dwit without a question (after a tap on "Nanti aja", "Ganti nama panggilan"). */
function botSays(a, q = '') {
  body.insertAdjacentHTML('beforeend', dayDiv(Date.now()) + (q ? meHTML(q, true) : '') + botHTML(a, true)); api.icons();
  remember(q, a); scrollToLast();
}
function send(text, label, opt = {}) {
  text = String(text || '').trim(); if (!text || D.busy) return;
  // "Ketik maksudmu": a few words stand for the misread subject of the question being corrected
  const fix = D.fix && (opt.fix || D.fixWait) ? D.fix : null;
  if (D.fixWait && fix && !opt.fix) {
    D.fixWait = false;
    const probe = ask(text, env(), null);
    if (fix.said && !(probe.read.cued && probe.read.q.units.length)) { label = label || text; text = swapSubject(norm(fix.q), fix.said.split(' '), norm(text).split(' ')); }
  }
  const shown = (label || text).slice(0, 200);
  input.value = ''; syncInput();
  body.insertAdjacentHTML('beforeend', dayDiv(Date.now()) + meHTML(shown, true) + TYPING); scrollEnd();
  let a;
  try { a = answerFor(text, opt.tm); } catch (e) { console.error(e); a = { kind: 'unknown', text: 'Waduh, aku kebingungan sama pertanyaan ini. Coba pakai kalimat lain ya.' }; }
  D.busy = true;
  setTimeout(() => {
    D.busy = false;
    body.querySelector('.dw-typing')?.remove();
    body.insertAdjacentHTML('beforeend', botHTML(a, true)); api.icons();
    remember(shown, a); syncInput(); scrollToLast();
    if (fix) { D.fix = null; if (D.last && !['chat', 'unknown', 'soon'].includes(a.kind)) offerRemember(fix.said, D.last, shown); }
    if (D.openPend) { const c = D.openPend; D.openPend = null; setTimeout(() => leave(() => api.go?.(c.to, c.id, c.mk)), reduced() ? 0 : deskOn() ? 300 : 650); }
    if (a.payDay && D.payWait) { const again = D.payWait; D.payWait = null; setTimeout(() => send(again), reduced() ? 0 : 500); }
  }, reduced() ? 0 : 380 + Math.min(480, text.length * 9));
}

/* ---------------- AI help (stage 8): ask permission with exactly what is sent, then let Dwit answer the rewrite ---------------- */
/** The sentence as typed for an answer's question (AI gets the person's own words). */
function typedOf(asked) { const m = hist().slice().reverse().find((x) => x.a?.asked === asked && x.a?.typed); return m?.a.typed || asked || ''; }
/** The question asked before this one (sent along for follow-ups like "kalau bulan lalu?"). */
function prevTyped(q) {
  const qs = hist().map((m) => m.a?.typed).filter(Boolean), i = qs.lastIndexOf(q);
  return (i > 0 ? qs[i - 1] : i < 0 ? qs[qs.length - 1] : '') || '';
}
const catNames = () => Object.values(CATS).filter((c) => !c.system && !c.hidden && (!c.book || c.book === api.curBook())).map((c) => c.n);
const walletNames = () => store.data.wallets.filter((w) => !w.book || w.book === 'pribadi' || w.book === api.curBook()).map((w) => w.name);
function aiPermHTML(p) {
  if (p.done) return `<div class="dw-rec"><span class="dw-done">${p.done === 'sent' ? 'Dikirim ke AI ✓' : 'Oke, nggak jadi dikirim.'}</span></div>`;
  const row = (k, v) => `<div class="dw-plan-r"><span>${esc(k)}</span><b>${esc(v)}</b></div>`;
  return `<div class="dw-rec dw-plan dw-aip" data-p="${esc(JSON.stringify(p))}">${row('Kalimat', `“${p.question}”`)}${p.prev ? row('Pertanyaan sebelumnya', `“${p.prev}”`) : ''}${p.cats.length ? row('Nama kategori', p.cats.join(', ')) : ''}${p.wallets.length ? row('Nama dompet', p.wallets.join(', ')) : ''}
    <div class="dw-chips"><button class="dw-chip dw-aic" data-dw="aiSend"><i data-lucide="sparkles"></i>Kirim ke AI</button><button class="dw-tip-x" data-dw="aiNo">Jangan</button></div></div>`;
}
/** "Tanya AI": first ask for permission (or say why the AI cannot be used now). */
function aiAsk(q) {
  q = String(q || '').trim(); if (!q || D.busy) return;
  const st = api.aiState?.() || 'login';
  if (st !== 'ok') {
    botSays({ kind: 'chat', text: st === 'offline' ? 'Lagi offline, jadi AI belum bisa ditanya. Sementara itu, coba kalimat seperti ini:' : 'Bantuan AI perlu cadangan online yang tersambung (Lainnya → Cadangan online), karena kunci AI-nya tersimpan di akunmu di sana. Sementara itu, coba kalimat seperti ini:', next: aiTry(3) }, 'Tanya AI');
    return;
  }
  const p = aiPayload(q, prevTyped(q), catNames(), walletNames());
  botSays({ kind: 'chat', text: 'Boleh kutanyakan ke AI (Gemini)? Yang dikirim hanya ini — tanpa angka, saldo, atau transaksimu:', aiPerm: p }, 'Tanya AI');
}
/** The permission card answered: remember it (so it shows as done later). */
function markPerm(card, p, done) {
  const e = hist().slice().reverse().find((m) => m.a?.aiPerm && !m.a.aiPerm.done && m.a.aiPerm.question === p.question);
  if (e) { e.a.aiPerm = { ...e.a.aiPerm, done }; saveHist(); }
  card.outerHTML = aiPermHTML({ ...p, done });
}
function aiSend(card) {
  let p; try { p = JSON.parse(card.dataset.p); } catch { return; }
  if (D.busy) return;
  markPerm(card, p, 'sent');
  body.insertAdjacentHTML('beforeend', dayDiv(Date.now()) + meHTML('Kirim ke AI', true) + TYPING); scrollEnd();
  D.busy = true;
  const done = (a) => {
    D.busy = false; body.querySelector('.dw-typing')?.remove();
    body.insertAdjacentHTML('beforeend', botHTML(a, true)); api.icons(); remember('Kirim ke AI', a); syncInput(); scrollToLast();
  };
  const fail = (text) => done({ kind: 'chat', text, next: aiTry(3) });
  if (!api.ai) { fail('Bantuan AI belum tersedia di versi ini.'); return; }
  api.ai({ question: p.question, prev: p.prev, cats: p.cats, wallets: p.wallets, guide: aiGuide() }).then((res) => {
    const pick = aiPick(res.options || [], (t) => ask(t, env(), null).answer);
    if (!pick.best) { fail(res.options?.length ? 'AI sudah menerjemahkannya, tapi hasilnya belum bisa kuhitung dari catatanmu. Coba kalimat seperti ini:' : 'AI juga belum menemukan maksudnya (atau itu bukan soal catatan keuanganmu). Coba kalimat seperti ini:'); return; }
    let a;
    try { a = answerFor(pick.best); } catch (e) { console.error(e); fail('Waduh, aku kebingungan sama terjemahannya. Coba pakai kalimat lain ya.'); return; }
    a.follow = pick.best; a.ai = true; a.typed = undefined;
    a.next = [...pick.others.map((o) => ({ label: `Maksudmu: ${o}?`, ask: o })), ...(a.next || [])].slice(0, 5);
    done(a);
    if (D.openPend) { const c = D.openPend; D.openPend = null; setTimeout(() => leave(() => api.go?.(c.to, c.id, c.mk)), reduced() ? 0 : 650); }
    // next time the same sentence without AI
    setTimeout(() => botSays({ kind: 'chat', text: `Ingat untuk lain kali? “${p.question}” = “${pick.best}”, jadi lain kali langsung kupahami tanpa AI.`, teach: { word: norm(p.question), kind: 'q', to: [pick.best], src: 'ai' }, teachAsk: 'remember' }), reduced() ? 0 : 500);
  }).catch((e) => {
    const c = e?.code;
    fail(c === 'missing' ? 'Fungsi AI Dwit (dwit-ask) belum dipasang di Supabase — panduannya ada di supabase/SETUP-AI.md, bagian “Bantuan AI untuk Dwit”. Sementara itu, coba kalimat seperti ini:'
      : c === 'no_key' ? 'Akun ini belum punya kunci Gemini sendiri, jadi AI belum bisa dipakai. Sementara itu, coba kalimat seperti ini:'
      : c === 'quota' ? 'Kuota harian Gemini habis untuk hari ini. Coba lagi besok, atau pakai kalimat seperti ini:'
      : c === 'offline' ? 'Koneksinya putus, jadi AI belum bisa ditanya. Coba lagi nanti, atau pakai kalimat seperti ini:'
      : 'AI lagi bermasalah, coba lagi sebentar lagi. Sementara itu, coba kalimat seperti ini:');
  });
}

/* ---------------- taught words: save (with the category guess for recording), forget, list ---------------- */
function guessFor(t) {
  if (t.kind === 'q') return null; // (a remembered sentence from AI: no category guess for recording)
  if (t.kind === 'cat') {
    if (t.sub) return { cat: t.cat, sub: t.sub };
    const m = new Map(); for (const x of store.data.txs) if (x.cat === t.cat && x.sub) m.set(x.sub, (m.get(x.sub) || 0) + 1);
    const top = [...m.entries()].sort((a, b) => b[1] - a[1])[0];
    return { cat: t.cat, sub: top ? top[0] : (CATS[t.cat]?.subs || [])[0] || '' };
  }
  if (t.kind === 'alias') return catOfPhrase(t.to[0], lex());
  const gs = t.to.map((x) => catOfPhrase(x, lex())).filter(Boolean);
  return gs.length === t.to.length && gs.every((g) => g.cat === gs[0].cat && g.sub === gs[0].sub) ? gs[0] : null;
}
function saveTaught(t) {
  const list = (store.data.settings.dwTaught || []).filter((x) => x.word !== t.word);
  const e = { ...t, src: t.src || 'ajar', at: Date.now(), learned: false };
  // the same word also guesses the category when recording — not over a word already taught there, and not for
  // another name of a word the notes already use ("kopi" = kopi janji jiwa must not change how "kopi" is guessed)
  const g = guessFor(t), common = t.kind !== 'cat' && (lex().df.get(t.word) || 0) > 0;
  if (g && g.sub && !store.data.learned[t.word] && !common) { store.learn(t.word, g.cat, g.sub); e.learned = true; }
  store.setSetting('dwTaught', [...list, e]);
}
function removeTaught(word) {
  const list = store.data.settings.dwTaught || [], e = list.find((x) => x.word === word);
  if (!e) return null;
  store.setSetting('dwTaught', list.filter((x) => x.word !== word));
  if (e.learned && store.data.learned[word]) store.unlearn(word);
  return e;
}
function taughtHTML() {
  const list = (store.data.settings.dwTaught || []).slice().sort((a, b) => b.at - a.at);
  if (!list.length) return '';
  return `<div class="dw-taught">${list.map((t) => `<div class="dw-tg"><span>${esc(describe(t))}${t.src === 'koreksi' ? '<small>dari koreksi</small>' : t.src === 'ai' ? '<small>dari terjemahan AI</small>' : ''}</span><button data-dw="teachDel" data-w="${esc(t.word)}">Hapus</button></div>`).join('')}</div>`;
}
/** After a correction: offer to remember what the misread word meant. */
function offerRemember(oldWord, r, typed) {
  const q = r.read.q, now = (r.read.subj || []).join(' ') || typed || '';
  if (!oldWord) return;
  const u = q.units.length === 1 && q.units[0].k !== 'w' ? q.units[0] : null;
  const e = u ? { word: oldWord, kind: 'cat', to: [], cat: u.cat, sub: u.k === 'sub' ? u.sub : undefined, src: 'koreksi' } : { word: oldWord, kind: 'alias', to: [now], src: 'koreksi' };
  if (!u && (!now || now === oldWord)) return;
  botSays({ kind: 'chat', text: `Ingat untuk lain kali: ${describe(e)}?`, teach: e, teachAsk: 'remember' });
}


/* ---------------- menu ---------------- */
function popHTML() {
  const s = store.data.settings, c = s.dwCompact;
  return `<div class="dw-pl">Tampilan jawaban</div>
    <div class="dw-seg" role="radiogroup"><button data-dw="mode" data-v="0" class="${c ? '' : 'dw-on'}" role="radio" aria-checked="${!c}">Lengkap</button><button data-dw="mode" data-v="1" class="${c ? 'dw-on' : ''}" role="radio" aria-checked="${!!c}">Ringkas</button></div>
    <button class="dw-pi" data-dw="insTog"><i data-lucide="lightbulb"></i><span>Wawasan saat dibuka<small>${s.dwInsOff ? 'Mati · ketuk untuk menyalakan' : 'Nyala · pengeluaran tak biasa, lebih hemat, harga naik'}</small></span></button>
    <button class="dw-pi" data-dw="rename"><i data-lucide="pencil"></i><span>Ganti nama panggilan${s.dwNick ? `<small>Sekarang: ${esc(s.dwNick)}</small>` : ''}</span></button>
    <button class="dw-pi" data-dw="taughtList"><i data-lucide="pencil"></i><span>Kata yang kuajarkan<small>${(s.dwTaught || []).length} kata · ketik “X artinya Y” untuk menambah</small></span></button>
    <button class="dw-pi dw-del" data-dw="clear"><i data-lucide="trash-2"></i><span>Hapus riwayat obrolan<small>Hanya di HP ini</small></span></button>`;
}
function togglePop() {
  if (!pop.hidden) { closePop(); return; }
  pop.innerHTML = popHTML(); pop.hidden = false; api.icons();
  root.querySelector('[data-dw="menu"]').setAttribute('aria-expanded', 'true');
}
function closePop() { if (!pop || pop.hidden) return; pop.hidden = true; root.querySelector('[data-dw="menu"]').setAttribute('aria-expanded', 'false'); }

/* ---------------- open / close ---------------- */
function fabCenter() { return { x: D.fx + FS / 2, y: D.fy + FS / 2 }; }
function reach(c) { const W = app().clientWidth, H = app().clientHeight; return Math.hypot(Math.max(c.x, W - c.x), Math.max(c.y, H - c.y)) + 8; }
export function dwitOpen(opt = {}) {
  if (D.open || !root) return; D.open = true; D.tok++;
  if (D.closedAt && Date.now() - D.closedAt > CTX_MS) D.ctx = null;
  root.getAnimations?.().forEach((a) => a.cancel());
  render(); root.hidden = false; fab.classList.add('dw-gone');
  // the laptop: a panel that slides in from the right and pushes the rekap aside
  if (deskOn()) {
    document.body.classList.add('dw-docked'); syncHid(); scrollEnd();
    if (!store.data.settings.dwDeskOpen) store.setSetting('dwDeskOpen', true);
    if (!reduced() && !opt.instant) root.animate([{ transform: 'translateX(100%)' }, { transform: 'none' }], { duration: 460, easing: 'cubic-bezier(.16,1,.3,1)' });
    if (finePointer() && !opt.instant) setTimeout(() => input.focus(), 250);
    setTimeout(postIns, reduced() ? 0 : 450);
    return;
  }
  setTimeout(postIns, reduced() ? 0 : 600);
  vvSync(); scrollEnd();
  if (!reduced()) { const c = fabCenter(); root.animate([{ clipPath: `circle(${FS / 2}px at ${c.x}px ${c.y}px)` }, { clipPath: `circle(${reach(c)}px at ${c.x}px ${c.y}px)` }], { duration: 560, easing: 'cubic-bezier(.16,1,.3,1)' }); }
  if (finePointer()) setTimeout(() => input.focus(), 250);
}
/** The "Tanya Dwit" button on the laptop rekap: open or close the panel. */
export function dwitToggle() { if (D.open) dwitClose(); else dwitOpen(); }
function dwitClose() {
  if (!D.open) return; D.open = false; D.closedAt = Date.now(); input.blur(); closePop();
  const tok = ++D.tok;
  const done = () => { if (tok !== D.tok) return; D.tok++; root.hidden = true; root.getAnimations?.().forEach((a) => a.cancel()); root.classList.remove('dw-kb'); root.style.cssText = ''; fab.classList.remove('dw-gone'); syncDot(); };
  if (deskOn()) {
    document.body.classList.remove('dw-docked');
    if (store.data.settings.dwDeskOpen) store.setSetting('dwDeskOpen', false);
    if (reduced()) { done(); return; }
    const an = root.animate([{ transform: 'none' }, { transform: 'translateX(100%)' }], { duration: 320, easing: 'cubic-bezier(.5,0,.75,0)', fill: 'forwards' });
    an.onfinish = done; setTimeout(done, 460); return;
  }
  if (reduced()) { done(); return; }
  const c = fabCenter();
  const an = root.animate([{ clipPath: `circle(${reach(c)}px at ${c.x}px ${c.y}px)` }, { clipPath: `circle(${FS / 2}px at ${c.x}px ${c.y}px)` }], { duration: 380, easing: 'cubic-bezier(.5,0,.75,0)', fill: 'forwards' });
  an.onfinish = done; setTimeout(done, 520);
}
/** Opening a screen from Dwit: on the phone Dwit closes first; on the laptop the phone panel opens next to it. */
function leave(fn, wait = 260) {
  if (deskOn()) { const was = phoneOpen(); api.phone?.(); setTimeout(fn, was ? 0 : 320); return; }
  dwitClose(); setTimeout(fn, wait);
}
/** A short message with Urungkan: the app's own on the phone; on the laptop (where the phone screen may be hidden)
 *  a toast at the top of Dwit's panel. */
function toast(msg, undo) {
  const el = root?.querySelector('.dw-toast');
  if (!deskOn() || !el || !D.open) { api.toast(msg, undo); return; }
  el.innerHTML = `<i data-lucide="sparkles"></i><span>${markMoney(esc(msg))}</span>${undo ? '<button class="dw-undo" type="button">Urungkan</button>' : ''}`; api.icons();
  el.classList.remove('dw-show'); void el.offsetWidth; el.classList.add('dw-show');
  clearTimeout(D.toastT); D.toastT = setTimeout(() => el.classList.remove('dw-show'), undo ? 4500 : 2400);
  if (undo) el.querySelector('.dw-undo').onclick = (e) => { e.stopPropagation(); el.classList.remove('dw-show'); undo(); };
}
/** Amounts hidden on the rekap (the eye button) are hidden in the panel too. */
function syncHid() { root.classList.toggle('hid', deskOn() && !!$('desk')?.classList.contains('hid')); }
/** Between the phone and the laptop layout: the button and the screen move to the page (laptop) or back into the
 *  app (phone). The laptop panel opens again if it was left open there. */
function relocate() {
  const desk = deskOn(), host = desk ? document.body : app();
  D.desk = desk;
  if (!host || !root) return;
  if (root.parentNode !== host) {
    if (D.open) { D.open = false; D.tok++; root.getAnimations?.().forEach((a) => a.cancel()); root.hidden = true; root.style.cssText = ''; fab.classList.remove('dw-gone'); }
    document.body.classList.remove('dw-docked');
    host.appendChild(fab); host.appendChild(root);
  }
  root.classList.toggle('dw-dk', desk); fab.classList.toggle('dw-dk', desk);
  const cb = root.querySelector('[data-dw="close"]');
  cb.innerHTML = `<i data-lucide="${desk ? 'panel-right-close' : 'chevron-down'}"></i>`; cb.setAttribute('aria-label', desk ? 'Tutup panel Dwit' : 'Tutup Dwit');
  root.querySelector('.dw-ht small').textContent = desk ? 'Baca catatan di perangkat ini saja' : 'Baca catatan di HP ini saja';
  api.icons(); syncHid();
  if (desk) document.body.style.setProperty('--dww', deskW() + 'px');
  place();
  if (desk && store.data.settings.dwDeskOpen && !D.open) dwitOpen({ instant: true });
}
/** The laptop panel's left edge: drag to make it wider or narrower. */
function bindGrip(grip) {
  grip.addEventListener('pointerdown', (e) => {
    if (!deskOn() || e.button > 0) return;
    e.preventDefault(); try { grip.setPointerCapture(e.pointerId); } catch { /* gone */ }
    document.body.classList.add('dw-resizing');
    let w = deskW();
    const mv = (ev) => { w = clampW(window.innerWidth - ev.clientX); document.body.style.setProperty('--dww', w + 'px'); };
    const up = () => {
      grip.removeEventListener('pointermove', mv); grip.removeEventListener('pointerup', up); grip.removeEventListener('pointercancel', up);
      document.body.classList.remove('dw-resizing'); store.setSetting('dwDeskW', w);
    };
    grip.addEventListener('pointermove', mv); grip.addEventListener('pointerup', up); grip.addEventListener('pointercancel', up);
  });
  // (double click: back to the usual width)
  grip.addEventListener('dblclick', () => { store.setSetting('dwDeskW', 420); document.body.style.setProperty('--dww', deskW() + 'px'); });
}
/** iPhone keyboard: the screen keeps its height, so Dwit is fitted to the part that is still visible. */
function vvSync() {
  const vv = window.visualViewport; if (!vv || !D.open || deskOn()) return;
  if (window.innerHeight - vv.height > 80) {
    const r = app().getBoundingClientRect();
    root.style.top = Math.max(0, vv.offsetTop - r.top) + 'px'; root.style.height = vv.height + 'px'; root.style.bottom = 'auto'; root.classList.add('dw-kb');
  } else { root.style.top = ''; root.style.height = ''; root.style.bottom = ''; root.classList.remove('dw-kb'); }
}

/* ---------------- the floating button ---------------- */
function bounds() {
  if (deskOn()) { const W = window.innerWidth, H = window.innerHeight; return { W, H, minY: 96, maxY: Math.max(96, H - FS - 24) }; }
  const W = app().clientWidth, H = app().clientHeight, tb = $('tabbar')?.offsetHeight || 90; return { W, H, minY: 84, maxY: Math.max(84, H - tb - FS - 12) };
}
const posKey = () => (deskOn() ? 'dwDeskPos' : 'dwPos');
function setFab(x, y) { D.fx = x; D.fy = y; fab.style.setProperty('--x', x + 'px'); fab.style.setProperty('--y', y + 'px'); }
function place() {
  if (!fab) return;
  const b = bounds(), p = store.data.settings[posKey()] || { s: 'r', y: 1 }, edge = deskOn() ? 24 : 12;
  setFab(p.s === 'l' ? edge : b.W - FS - edge, Math.round(b.minY + (b.maxY - b.minY) * Math.min(1, Math.max(0, p.y))));
}
function bindFab() {
  fab.addEventListener('pointerdown', (e) => {
    if (e.button > 0) return;
    const st = { x0: e.clientX, y0: e.clientY, fx: D.fx, fy: D.fy, moved: false };
    try { fab.setPointerCapture(e.pointerId); } catch { /* pointer already gone */ }
    const mv = (ev) => {
      const dx = ev.clientX - st.x0, dy = ev.clientY - st.y0;
      if (!st.moved && Math.hypot(dx, dy) < 7) return;
      if (!st.moved) { st.moved = true; fab.classList.add('dw-drag'); }
      const b = bounds(); setFab(Math.max(4, Math.min(b.W - FS - 4, st.fx + dx)), Math.max(b.minY - 30, Math.min(b.maxY + 24, st.fy + dy)));
    };
    const up = () => {
      fab.removeEventListener('pointermove', mv); fab.removeEventListener('pointerup', up); fab.removeEventListener('pointercancel', up);
      if (!st.moved) return;
      fab.classList.remove('dw-drag'); D.dragged = true; setTimeout(() => (D.dragged = false), 80);
      const b = bounds(), y = Math.max(0, Math.min(1, (D.fy - b.minY) / Math.max(1, b.maxY - b.minY)));
      store.setSetting(posKey(), { s: D.fx + FS / 2 < b.W / 2 ? 'l' : 'r', y: Math.round(y * 1000) / 1000 }); place();
    };
    fab.addEventListener('pointermove', mv); fab.addEventListener('pointerup', up); fab.addEventListener('pointercancel', up);
  });
  fab.addEventListener('click', (e) => { e.stopPropagation(); if (!D.dragged) dwitOpen(); });
  // smaller while the page scrolls, so it covers less
  document.addEventListener('scroll', (e) => {
    const t = e.target; if (D.open || !t.closest || !(t.closest('#track') || t.closest('#drill') || (deskOn() && t.id === 'desk'))) return;
    fab.classList.add('dw-mini'); clearTimeout(D.miniT); D.miniT = setTimeout(() => fab.classList.remove('dw-mini'), 900);
  }, true);
  window.addEventListener('resize', () => { place(); if (deskOn()) document.body.style.setProperty('--dww', deskW() + 'px'); });
}

/* ---------------- setup ---------------- */
/** This month's net worth record: written at most once a day; the last one of a month stands for its end (2 years kept). */
function saveWorth() {
  try {
    const s = store.data.settings; if (!s.onboarded) return;
    const today = todayStr(), key = today.slice(0, 7), snaps = s.nwSnap || {};
    if (snaps[key]?.d === today) return;
    const w = worthAt(store.data.txs, store.data.wallets, store.data.assets || [], store.data.debts || [], null, 'pribadi');
    const keep = Object.keys(snaps).filter((k) => k !== key).sort().slice(-23);
    store.setSetting('nwSnap', { ...Object.fromEntries(keep.map((k) => [k, snaps[k]])), [key]: { d: today, cash: w.cash, rdn: w.rdn, inv: w.inv, recv: w.recv, owed: w.owed, a: w.a } });
  } catch (e) { console.error(e); }
}
export function initDwit(a: Api) {
  api = a;
  const host = app() || document.body;
  fab = document.createElement('button'); fab.className = 'dw-fab'; fab.id = 'dwFab'; fab.type = 'button'; fab.setAttribute('aria-label', 'Tanya Dwit'); fab.innerHTML = FACE;
  root = document.createElement('div'); root.className = 'dw'; root.id = 'dw'; root.hidden = true; root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', 'Dwit, asisten catatan');
  root.innerHTML = `<div class="dw-h">
      <button class="dw-ib" data-dw="close" aria-label="Tutup Dwit"><i data-lucide="chevron-down"></i></button>
      <span class="dw-av">${FACE}</span><div class="dw-ht"><b>Dwit</b><small>Baca catatan di HP ini saja</small></div>
      <button class="dw-ib" data-dw="menu" aria-label="Pengaturan Dwit" aria-expanded="false"><i data-lucide="sliders-horizontal"></i></button>
      <div class="dw-pop" id="dwPop" hidden></div></div>
    <div class="dw-grip" aria-hidden="true" title="Tarik untuk mengubah lebar (klik dua kali: lebar biasa)"></div><div class="dw-toast" role="status" aria-live="polite"></div>
    <div class="dw-body" id="dwBody"></div>
    <form class="dw-in" id="dwForm" autocomplete="off">
      <input id="dwIn" type="text" enterkeyhint="send" maxlength="200" autocomplete="off" aria-label="Pertanyaan untuk Dwit">
      <button class="dw-send" type="submit" aria-label="Kirim" disabled><i data-lucide="send"></i></button></form>`;
  host.appendChild(fab); host.appendChild(root);
  // net worth, saved once a day into this month's record (after prices had a moment to refresh)
  setTimeout(saveWorth, 9000);
  body = $('dwBody'); input = $('dwIn'); pop = $('dwPop');
  bindFab(); place(); requestAnimationFrame(place);
  bindGrip(root.querySelector('.dw-grip'));
  // the laptop dashboard comes and goes with the window size: move with it
  new MutationObserver(() => { if (deskOn() !== D.desk) relocate(); }).observe(document.body, { attributes: true, attributeFilter: ['class'] });
  document.addEventListener('dip:rekap', () => { if (D.open && deskOn()) refreshHero(); });
  // the dot: after start, then whenever the data (or the day) changed
  setTimeout(syncDot, 2500);
  setInterval(() => { if (!D.open && (store.rev() !== D.dotRev || todayStr() !== D.dotDay)) syncDot(); }, 15000);
  relocate();
  $('dwForm').addEventListener('submit', (e) => { e.preventDefault(); send(input.value); });
  input.addEventListener('input', syncInput);
  input.addEventListener('focus', () => setTimeout(() => { vvSync(); scrollEnd(); }, 300));
  root.addEventListener('click', (e) => {
    if (!e.target.closest('.dw-pop') && !e.target.closest('[data-dw="menu"]')) closePop();
    const b = e.target.closest('[data-dw]'); if (!b) return;
    e.stopPropagation();
    const d = b.dataset;
    switch (d.dw) {
      case 'close': dwitClose(); break;
      case 'menu': togglePop(); break;
      case 'ask': send(d.q, d.l, { tm: d.tm, fix: !!d.fix }); break;
      case 'teachSave': { try { saveTaught(JSON.parse(d.t)); } catch { /* broken */ } const box = b.closest('.dw-teach'); if (box) box.innerHTML = '<span class="dw-done">Tersimpan ✓</span>'; break; }
      case 'recTog': { const card = b.closest('.dw-rec'); const n = card.querySelectorAll('[data-dw="recTog"]:checked').length; const sv = card.querySelector('[data-dw="recSave"]'); if (sv) { sv.disabled = !n; sv.textContent = n > 1 ? `Simpan ${n}` : 'Simpan'; } b.closest('.dw-rec-r').classList.toggle('dw-rec-off', !b.checked); break; }
      case 'recSave': {
        const card = b.closest('.dw-rec'); let items = []; try { items = JSON.parse(card.dataset.items); } catch { break; }
        const on = [...card.querySelectorAll('[data-dw="recTog"]')].map((x) => x.checked), pick = items.filter((_, i) => on[i]);
        if (!pick.length || !api.record) break;
        const ids = api.record(pick), e = recEntry(card.dataset.k);
        if (e) { e.a.rec = { ...e.a.rec, items: pick, done: true, ids }; saveHist(); }
        card.innerHTML = `<span class="dw-done">Tercatat ✓ ${pick.length > 1 ? `${pick.length} transaksi` : `${esc(rs(pick[0].amount))}`}</span>`;
        toast(pick.length > 1 ? `${pick.length} transaksi tercatat` : `Tercatat ${rs(pick[0].amount)}`, () => { api.unrecord?.(ids); if (e) { e.a.rec = { ...e.a.rec, done: false, ids: [] }; saveHist(); } card.innerHTML = '<span class="dw-done">Dibatalkan.</span>'; });
        break;
      }
      case 'recForm': { const card = b.closest('.dw-rec'), e = recEntry(card.dataset.k); const text = e?.a?.cmd?.text || ''; leave(() => api.openForm?.(text)); break; }
      case 'planSave': {
        const card = b.closest('.dw-plan'); let pl; try { pl = JSON.parse(card.dataset.p); } catch { break; }
        const res = api.plan?.(pl); if (!res) { card.innerHTML = '<span class="dw-done">Nggak bisa disimpan — datanya sudah berubah.</span>'; break; }
        const e = hist().find((m) => m.a?.plan && JSON.stringify(m.a.plan.payload) === card.dataset.p && !m.a.plan.done);
        if (e) { e.a.plan = { ...e.a.plan, done: true }; saveHist(); }
        card.innerHTML = `<span class="dw-done">${pl.op === 'txDel' ? `Terhapus ✓ ${esc(pl.what || '')}` : `Tersimpan ✓ ${esc(res.msg)}`}</span>`;
        toast(res.msg, () => { res.undo(); if (e) { e.a.plan = { ...e.a.plan, done: false }; saveHist(); } card.innerHTML = '<span class="dw-done">Dibatalkan.</span>'; });
        break;
      }
      case 'planOpen': { const to = d.to, id = d.id; leave(() => (to === 'rcpt' ? api.openRcpt?.(id) : api.openTx?.(id))); break; }
      case 'rekap': { let t; try { t = JSON.parse(d.r); } catch { break; } if (!api.deskShow?.(t)) toast('Periode itu belum ada catatannya di rekap'); break; }
      case 'aiAsk': aiAsk(d.q); break;
      case 'aiSend': { const card = b.closest('.dw-aip'); if (card) aiSend(card); break; }
      case 'aiNo': { const card = b.closest('.dw-aip'); if (card) { let p; try { p = JSON.parse(card.dataset.p); } catch { break; } markPerm(card, p, 'no'); } break; }
      case 'insNo': {
        const no = { ...(store.data.settings.dwInsNo || {}), [d.k]: d.s };
        store.setSetting('dwInsNo', Object.fromEntries(Object.entries(no).slice(-200)));
        const c = b.closest('.dw-ins-c'); if (c) { c.classList.add('dw-ins-x'); c.innerHTML = '<span class="dw-done">Oke, yang ini nggak kuangkat lagi — kecuali angkanya berubah jauh.</span>'; }
        syncDot(); break;
      }
      case 'insTog': {
        const off = !store.data.settings.dwInsOff; store.setSetting('dwInsOff', off);
        pop.innerHTML = popHTML(); api.icons(); syncDot();
        toast(off ? 'Wawasan saat dibuka dimatikan' : 'Wawasan saat dibuka dinyalakan'); break;
      }
      case 'planNo': { const card = b.closest('.dw-plan'); card.innerHTML = '<span class="dw-done">Oke, nggak jadi.</span>'; break; }
      case 'recNo': { const card = b.closest('.dw-rec'); card.innerHTML = '<span class="dw-done">Oke, nggak jadi dicatat.</span>'; break; }
      case 'budSet': {
        let bs; try { bs = JSON.parse(d.b); } catch { break; }
        const list = bs.items.map((i) => `${CATS[i.cat]?.n || i.cat} ${rs(i.sug)}`).join(', ');
        const repl = bs.items.filter((i) => i.now && i.now !== i.sug).length;
        D.budPend = bs;
        botSays({ kind: 'chat', text: `Pasang ${bs.items.length} anggaran bulanan ini${bs.book !== 'pribadi' ? ` di buku ${(BOOKS[bs.book] || { n: bs.book }).n}` : ''}? ${list}.${repl ? ` ${repl} anggaran yang sudah ada akan diganti.` : ''}`, confirm: true }, 'Pasang anggaran ini');
        break;
      }
      case 'budYes': { const bs = D.budPend; D.budPend = null; const box = b.closest('.dw-chips'); if (box) box.innerHTML = '<span class="dw-done">Sudah dipasang ✓</span>'; if (bs) setBudgets(bs); break; }
      case 'budNo': { D.budPend = null; const box = b.closest('.dw-chips'); if (box) box.innerHTML = '<span class="dw-done">Oke, nggak jadi.</span>'; break; }
      case 'tipSeen': { store.setSetting('dwTipSeen', { ...(store.data.settings.dwTipSeen || {}), [d.k]: todayStr() }); const box = b.closest('.dw-tip'); if (box) box.innerHTML = '<span class="dw-done">Oke, yang ini nggak kutampilkan 30 hari.</span>'; break; }
      case 'tipNo': {
        const name = CATS[d.c]?.n || d.c; setNoTip(d.c, false);
        b.closest('.dw-tips')?.querySelectorAll('.dw-tip').forEach((card) => { if (card.querySelector(`[data-dw="tipNo"][data-c="${d.c}"]`)) card.innerHTML = `<span class="dw-done">Oke, ${esc(name)} nggak akan kusarankan lagi.</span>`; });
        toast(`${name} nggak disarankan lagi`, () => setNoTip(d.c, true)); break;
      }
      case 'teachNo': { const box = b.closest('.dw-teach'); if (box) box.innerHTML = '<span class="dw-done">Oke, nggak disimpan.</span>'; break; }
      case 'teachDel': { const e = removeTaught(d.w); b.closest('.dw-tg')?.remove(); if (e) toast(`Ajaran “${e.word}” dihapus`, () => saveTaught(e)); break; }
      case 'taughtList': closePop(); send('apa saja yang sudah kuajarkan', 'Kata yang sudah kuajarkan'); break;
      case 'fixType': D.fixWait = true; syncInput(); input.focus(); break;
      case 'wrong': {
        D.fix = { q: d.q, said: d.s }; D.fixWait = true;
        const alts = [...(b.closest('.dw-card')?.querySelectorAll('.dw-chip.dw-alt[data-q]:not(.dw-aic)') || [])].map((x) => ({ ask: x.dataset.q, label: x.dataset.l }));
        // with no other readings there is nothing to pick: just ask for the meaning (the box below is already waiting)
        botSays({ kind: 'chat', text: !d.s ? 'Maksudmu apa? Ketik pertanyaannya dengan kata lain ya.' : alts.length ? `Maksudmu yang mana? Pilih salah satu, atau ketik maksudmu untuk “${d.s}”.` : `Maksudmu “${d.s}” itu apa? Ketik di bawah ya, nanti kujawab ulang.`, fixAlts: alts, aiQ: typedOf(d.q) });
        syncInput(); break;
      }

      case 'nick': send(`panggil aku ${d.v}`, `Panggil aku ${d.v}`); break;
      case 'nickSkip':
        store.setSetting('dwAsked', true); D.wantNick = false; refreshHero();
        botSays({ kind: 'chat', text: 'Oke! Kapan-kapan bilang aja “panggil aku …”. Sekarang mau cek apa?', next: firstQuestions(env(), 3) }, 'Nanti aja');
        break;
      case 'rename': {
        closePop(); D.wantNick = true; syncInput();
        const nm = store.data.settings.name;
        botSays({ kind: 'chat', text: 'Boleh! Mau aku panggil apa sekarang? Ketik aja namanya.', next: nm && nm !== store.data.settings.dwNick ? [{ label: `Panggil aku ${nm}`, ask: `panggil aku ${nm}` }] : [] });
        if (finePointer()) input.focus();
        break;
      }
      case 'mode': store.setSetting('dwCompact', d.v === '1'); pop.innerHTML = popHTML(); api.icons(); { const sc = body.scrollTop; render(); body.scrollTop = sc; } break;
      case 'clear': {
        closePop(); const bak = hist().slice(); if (!bak.length) { toast('Riwayat obrolan sudah kosong'); break; }
        D.hist = []; saveHist(); render();
        toast('Riwayat obrolan Dwit dihapus', () => { D.hist = bak; saveHist(); render(); scrollEnd(); });
        break;
      }
      case 'pt': chartTap(b); break;
      case 'edit': input.value = d.q || ''; syncInput(); input.focus(); break;
      case 'c2': chart2Tap(b); break;
      case 'pj': projTap(b); break;
      case 'det': { const open = b.classList.toggle('dw-on'); b.setAttribute('aria-expanded', String(open)); b.nextElementSibling?.classList.toggle('dw-show', open); break; }
      case 'wal': leave(() => api.openWallet?.(d.id), 0); break;
      case 'asset': leave(() => api.openAsset?.(d.id), 0); break;
      case 'plan': leave(() => api.openPlan?.(d.kind, d.id), 0); break;
      case 'row': {
        const book = d.book || 'pribadi';
        if (book !== api.curBook()) { toast(`Ini ada di buku ${(BOOKS[book] || { n: book }).n}. Pindah ke buku itu dulu untuk membukanya.`); break; }
        if (!store.data.txs.some((t) => t.id === d.id)) { toast('Transaksi ini sudah tidak ada'); break; }
        const open = () => (d.rcpt && store.data.txs.filter((t) => t.rcpt === d.rcpt).length > 1 ? api.openRcpt(d.rcpt) : api.openTx(d.id));
        if (deskOn()) leave(open); else open(); // (on the phone the sheet opens over Dwit)
        break;
      }
    }
  });
  // Esc closes Dwit (an open sheet above it closes first, by the app's own handler)
  window.addEventListener('keydown', (e) => {
    if (!D.open || document.body.classList.contains('dk-presenting')) return; // (Esc ends a presentation first)
    if (e.key === 'Escape') {
      if ($('layer')?.innerHTML) return;
      if (deskOn() && phoneOpen() && !root.contains(e.target)) return; // (the phone panel next to it closes first)
      e.preventDefault(); e.stopPropagation();
      if (pop && !pop.hidden) closePop(); else dwitClose();
      return;
    }
    if (!deskOn() && (e.key === 'ArrowLeft' || e.key === 'ArrowRight') && !e.target.closest?.('input,textarea')) e.stopPropagation();
  }, true);
  window.visualViewport?.addEventListener('resize', () => { vvSync(); if (document.activeElement === input) scrollEnd(); });
  window.visualViewport?.addEventListener('scroll', vvSync);
}

/** After all data was erased: the chat history goes too. */
export function dwitReset() {
  D.hist = []; try { localStorage.removeItem(HKEY); } catch { /* blocked */ }
  D.lex = null; D.wantNick = false;
  if (D.open) { D.open = false; D.tok++; root.hidden = true; root.style.cssText = ''; fab.classList.remove('dw-gone'); }
  document.body.classList.remove('dw-docked');
  place();
}
