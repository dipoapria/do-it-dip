// Supabase Edge Function: data and an AI-written analysis of one Indonesian share (IDX), for the "Analisis lengkap"
// card in Do it Dip. Only signed-in users can call it (keep "Verify JWT" on). Uses the same per-account Gemini keys as
// read-receipt (GEMINI_KEYS / GEMINI_API_KEY + GEMINI_OWNER_EMAIL).
//
//   { mode: 'history', code }            → 5 years of daily closes + dividends (Yahoo Finance, no key needed)
//   { mode: 'analysis', code, facts }    → company, financials, valuation, peers, dividends, news, risks (Gemini + Google Search)
//   { mode: 'ask', code, question, context } → a short answer about this share (Gemini + Google Search)
//
// The analysis is information and education only: it never says buy, sell or hold, and gives no price targets.
// Deploy: Supabase dashboard → Edge Functions → Deploy a new function → "Via Editor", name it stock-analysis.

const MODELS = ['gemini-3.5-flash-lite', 'gemini-3.1-flash-lite'];
const API = 'https://generativelanguage.googleapis.com/v1beta/models';
const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

function emailOf(req: Request): string {
  try {
    const tok = (req.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '');
    const p = tok.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    return String(JSON.parse(atob(p + '='.repeat((4 - (p.length % 4)) % 4))).email ?? '').trim().toLowerCase();
  } catch { return ''; }
}
function keyFor(email: string): string | null {
  if (!email) return null;
  try {
    const map = JSON.parse(Deno.env.get('GEMINI_KEYS') || '{}') as Record<string, string>;
    for (const [e, k] of Object.entries(map)) if (e.trim().toLowerCase() === email && k) return k.trim();
  } catch { /* malformed GEMINI_KEYS */ }
  const owner = (Deno.env.get('GEMINI_OWNER_EMAIL') || '').trim().toLowerCase();
  const legacy = Deno.env.get('GEMINI_API_KEY');
  return legacy && owner && owner === email ? legacy : null;
}

/* ---------- Yahoo Finance: daily closes and dividends ---------- */
async function history(code: string) {
  const res = await fetch(`https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(code)}.JK?range=5y&interval=1d&events=div`, { headers: { 'User-Agent': 'Mozilla/5.0' } });
  if (!res.ok) throw new Error(`Yahoo ${res.status}`);
  const r = (await res.json())?.chart?.result?.[0];
  if (!r || r.meta?.currency !== 'IDR') throw new Error('Kode saham tidak ditemukan di bursa Indonesia');
  const ts: number[] = r.timestamp || [], q = r.indicators?.quote?.[0] || {}, close: (number | null)[] = q.close || [], vol: (number | null)[] = q.volume || [];
  const bars: [number, number, number][] = [];
  ts.forEach((t, i) => { const c = close[i]; if (c && c > 0) bars.push([t, Math.round(c), Math.round(vol[i] || 0)]); });
  const divs: [number, number][] = Object.values(r.events?.dividends || {}).map((d: { date: number; amount: number }) => [d.date, Math.round(d.amount * 100) / 100]);
  divs.sort((a, b) => a[0] - b[0]);
  return { bars, divs, name: r.meta?.longName || r.meta?.shortName || code, price: r.meta?.regularMarketPrice || bars.at(-1)?.[1] || null };
}

/* ---------- Gemini with Google Search ---------- */
async function gemini(key: string, prompt: string, search: boolean) {
  let last = '';
  for (const model of MODELS) {
    for (const thinking of [true, false]) {
      const body = {
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        ...(search ? { tools: [{ google_search: {} }] } : {}),
        generationConfig: { temperature: 0.3, ...(thinking ? { thinkingConfig: { thinkingLevel: 'low' } } : {}) },
      };
      const res = await fetch(`${API}/${model}:generateContent`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key }, body: JSON.stringify(body) });
      if (res.status === 400) { const t = await res.text(); last = `${model}: ${t.slice(0, 200)}`; if (/thinking/i.test(t)) continue; break; }
      if (res.status === 429 || res.status >= 500) { last = `${model}: ${res.status}`; break; }
      if (!res.ok) { last = `${model}: ${res.status} ${(await res.text()).slice(0, 200)}`; break; }
      const data = await res.json(), cand = data?.candidates?.[0];
      const text = (cand?.content?.parts || []).map((p: { text?: string }) => p.text ?? '').join('');
      const sources = (cand?.groundingMetadata?.groundingChunks || []).map((c: { web?: { uri?: string; title?: string } }) => c.web).filter((w: { uri?: string } | undefined) => w?.uri).slice(0, 14).map((w: { uri: string; title?: string }) => ({ url: w.uri, title: w.title || w.uri }));
      if (text.trim()) return { model, text, sources };
      last = `${model}: jawaban kosong`;
    }
  }
  throw new Error(last || 'Gemini tidak menjawab');
}
const firstJson = (t: string) => { const a = t.indexOf('{'), b = t.lastIndexOf('}'); if (a < 0 || b <= a) throw new Error('bukan JSON'); return JSON.parse(t.slice(a, b + 1)); };

const RULES = `Aturan penting:
- Ini informasi dan edukasi untuk pemegang saham awam, BUKAN rekomendasi. Jangan pernah menyarankan beli, jual, tahan,
  tambah, kurangi, atau "akumulasi", dan jangan memberi target harga. Jelaskan fakta, angka, artinya, dan hal yang perlu dipantau.
- Pakai data terbaru dari pencarian web (laporan keuangan resmi, IDX, berita tepercaya). Sebutkan periode setiap angka
  (mis. "9M 2026", "TTM", "FY 2025"). Jangan mengarang angka; tulis null kalau tidak ketemu.
- Bahasa Indonesia yang jelas. Setiap "text" ditulis gaya analis singkat; setiap "simple" ditulis untuk orang awam,
  kalimat pendek, tanpa singkatan teknis, pakai perumpamaan sehari-hari bila membantu.`;

function analysisPrompt(code: string, name: string, facts: unknown, today: string) {
  return `Kamu analis saham Indonesia. Hari ini ${today}. Buat analisis lengkap saham ${code} (${name}) di Bursa Efek Indonesia.
Fakta harga dari aplikasi (sudah benar, pakai untuk valuasi): ${JSON.stringify(facts)}.

${RULES}

Jawab HANYA dengan satu objek JSON (tanpa teks lain) dengan bentuk:
{
 "asOf": "YYYY-MM-DD",
 "summary": { "points": ["3-5 poin terpenting"], "simple": ["poin yang sama dalam bahasa awam"] },
 "aspects": {
   "fundamental": { "level": "good|mid|bad", "text": "...", "simple": "..." },
   "valuation":   { "level": "good|mid|bad", "text": "murah/wajar/mahal dibanding sejarah & pesaing, dengan angka", "simple": "..." },
   "dividend":    { "level": "good|mid|bad", "text": "...", "simple": "..." },
   "risk":        { "level": "good|mid|bad", "text": "good = risiko rendah", "simple": "..." }
 },
 "profile": { "name": "...", "sector": "...", "industry": "...", "about": "apa usahanya, 2-4 kalimat", "simple": "...",
   "segments": [{ "name": "...", "share": "porsi pendapatan/laba" }], "shareholders": [{ "name": "...", "pct": "..." }],
   "marketCap": "Rp... T", "listed": "tahun IPO", "isBank": true },
 "financials": { "period": "...", "rows": [{ "label": "Pendapatan / Laba bersih / EPS / Total aset / Kredit / DPK / ...", "value": "Rp...", "change": "+x% YoY", "note": "..." }],
   "text": "...", "simple": "..." },
 "ratios": [{ "key": "PER|PBV|ROE|ROA|DER|NIM|NPL|CAR|LDR|Dividend yield|Payout ratio|...", "value": "...", "context": "rata-rata 5 tahun / industri ...", "note": "..." }],
 "valuation": { "text": "...", "simple": "..." },
 "peers": [{ "code": "...", "name": "...", "per": "...", "pbv": "...", "roe": "...", "yield": "..." }],
 "dividends": { "rows": [{ "year": 2025, "perShare": "Rp...", "yield": "...", "payout": "..." }], "next": "jadwal berikutnya bila sudah diumumkan, atau pola biasanya", "text": "...", "simple": "..." },
 "news": [{ "date": "YYYY-MM-DD", "title": "...", "summary": "...", "source": "nama media" }],
 "catalysts": ["hal yang bisa mendorong kinerja/harga"],
 "risks": ["risiko utama, spesifik untuk perusahaan ini"],
 "watch": ["hal konkret yang perlu dipantau pemegang saham, mis. tanggal laporan, rasio tertentu"],
 "technical": { "text": "baca tren harga dari fakta di atas (MA, RSI, rentang 52 minggu)", "simple": "..." }
}
Isi minimal 4 peers bila ada, 5-8 berita terbaru (12 bulan terakhir), 4-6 risiko, 4-6 katalis, 4-6 hal dipantau.`;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ error: 'method' }, 405);
  let input: { mode?: string; code?: string; facts?: unknown; question?: string; context?: string };
  try { input = await req.json(); } catch { return json({ error: 'Permintaan tidak valid.' }, 400); }
  const code = String(input.code || '').toUpperCase();
  if (!/^[A-Z0-9]{2,6}$/.test(code)) return json({ error: 'Kode saham tidak valid.' }, 400);
  const today = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);

  if (input.mode === 'history') {
    try { return json({ code, ...(await history(code)), at: new Date().toISOString() }); }
    catch (e) { return json({ error: `Riwayat harga ${code} belum bisa diambil (${(e as Error).message}).` }, 502); }
  }

  const key = keyFor(emailOf(req));
  if (!key) return json({ error: 'Akun ini belum punya kunci Gemini sendiri.', code: 'no_key' }, 403);

  if (input.mode === 'ask') {
    const q = String(input.question || '').trim().slice(0, 500);
    if (!q) return json({ error: 'Tulis pertanyaannya dulu.' }, 400);
    const prompt = `Kamu menjelaskan saham ${code} di Bursa Efek Indonesia kepada pemegang sahamnya. Hari ini ${today}.
Konteks analisis yang sudah ada (ringkas): ${String(input.context || '').slice(0, 3000)}
Pertanyaan: ${q}

${RULES}
Jawab dalam bahasa Indonesia, maksimal 180 kata, langsung ke inti, sebutkan angka dan periodenya bila relevan. Akhiri dengan satu
kalimat "Singkatnya: ..." dalam bahasa awam. Jika pertanyaan meminta saran beli/jual/tahan atau target harga, jelaskan dengan
sopan bahwa aplikasi hanya memberi informasi, lalu berikan fakta yang relevan untuk ia pertimbangkan sendiri.`;
    try { const g = await gemini(key, prompt, true); return json({ answer: g.text.trim(), sources: g.sources, model: g.model, at: new Date().toISOString() }); }
    catch (e) {
      try { const g = await gemini(key, prompt, false); return json({ answer: g.text.trim(), sources: [], model: g.model, grounded: false, at: new Date().toISOString() }); }
      catch { return json({ error: /429/.test((e as Error).message) ? 'Kuota harian Gemini habis untuk hari ini.' : 'Gemini tidak dapat menjawab saat ini.', detail: (e as Error).message.slice(0, 300) }, 502); }
    }
  }

  // full analysis
  let name = code;
  try { name = (await history(code)).name; } catch { /* name stays the code */ }
  const prompt = analysisPrompt(code, name, input.facts ?? {}, today);
  let grounded = true, g;
  try { g = await gemini(key, prompt, true); }
  catch (e) {
    grounded = false;
    try { g = await gemini(key, prompt, false); }
    catch { return json({ error: /429/.test((e as Error).message) ? 'Kuota harian Gemini habis untuk hari ini.' : 'Gemini tidak dapat menganalisis saat ini.', detail: (e as Error).message.slice(0, 300) }, 502); }
  }
  try {
    const ai = firstJson(g.text);
    return json({ code, name, ai, sources: g.sources, grounded, model: g.model, at: new Date().toISOString() });
  } catch {
    return json({ error: 'Jawaban AI tidak lengkap. Coba Perbarui sekali lagi.', detail: g.text.slice(0, 300) }, 502);
  }
});
