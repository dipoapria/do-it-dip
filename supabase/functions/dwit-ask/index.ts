// Supabase Edge Function: Dwit's AI help (stage 8). Rewrites one question Dwit did not understand into up to 3
// questions in the patterns Dwit knows; Dwit then computes the answer from the records on the device. It never answers
// or computes anything itself.
//
//   { question, prev?, cats?, wallets?, guide? } → { options: string[], model }
//
// What arrives here is only what the person agreed to send on the permission card: the question, the question before
// it, and the names of their categories and wallets (no amounts, balances or transactions). Nothing is stored.
// Only signed-in users can call it (keep "Verify JWT" on); it uses the same per-account Gemini keys as read-receipt
// (GEMINI_KEYS / GEMINI_API_KEY + GEMINI_OWNER_EMAIL).
// Deploy: Supabase dashboard → Edge Functions → Deploy a new function → "Via Editor", name it dwit-ask.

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

const clip = (s: unknown, n: number) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, n);
const names = (xs: unknown, max: number) => (Array.isArray(xs) ? xs : []).map((x) => clip(x, 40)).filter(Boolean).slice(0, max);
const FALLBACK_GUIDE = 'Habis berapa: "habis berapa makan bulan ini", "pengeluaran kemarin". Kapan: "kapan terakhir beli bakso". Berapa kali: "berapa kali beli kopi bulan ini". Cari: "cari transaksi bakso", "transaksi terbesar bulan lalu". Saldo: "saldo bsb". Kenapa: "kenapa bulan ini boros".';

function prompt(q: string, prev: string, cats: string[], wallets: string[], guide: string) {
  return `Kamu membantu Dwit, asisten catatan keuangan pribadi berbahasa Indonesia, memahami pertanyaan penggunanya.
Tugasmu HANYA menulis ulang pertanyaan pengguna menjadi pertanyaan yang Dwit pahami. Jangan menjawab, jangan menghitung,
dan jangan menambah angka, nama, atau waktu yang tidak disebut pengguna.

Pola pertanyaan yang Dwit pahami (contoh):
${guide}

Nama kategori di catatannya: ${cats.length ? cats.join(', ') : '(tidak dikirim)'}
Nama dompetnya: ${wallets.length ? wallets.join(', ') : '(tidak dikirim)'}
Pertanyaan sebelumnya (hanya untuk memahami pertanyaan lanjutan): ${prev ? `"${prev}"` : '(tidak ada)'}
Pertanyaan pengguna: "${q}"

Tulis 1 sampai 3 pertanyaan pengganti, yang paling mungkin dimaksud lebih dulu. Masing-masing satu pertanyaan lengkap
yang berdiri sendiri (kalau ini pertanyaan lanjutan, gabungkan dengan pertanyaan sebelumnya), huruf kecil, singkat,
memakai pola dan kata seperti contoh, dengan nama kategori/dompet persis seperti daftar di atas.
Kalau pertanyaannya bukan soal catatan keuangan pengguna, atau meminta saran beli/jual investasi, kembalikan daftar kosong.
Jawab HANYA dengan JSON: {"options": ["..."]}`;
}

async function gemini(key: string, text: string) {
  let last = '';
  for (const model of MODELS) {
    const body = {
      contents: [{ role: 'user', parts: [{ text }] }],
      generationConfig: { temperature: 0.2, responseMimeType: 'application/json', maxOutputTokens: 400 },
    };
    const res = await fetch(`${API}/${model}:generateContent`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key }, body: JSON.stringify(body) });
    if (res.status === 429 || res.status >= 500) { last = `${model}: ${res.status}`; continue; }
    if (!res.ok) { last = `${model}: ${res.status} ${(await res.text()).slice(0, 200)}`; continue; }
    const data = await res.json();
    const out = (data?.candidates?.[0]?.content?.parts || []).map((p: { text?: string }) => p.text ?? '').join('');
    if (out.trim()) return { model, text: out };
    last = `${model}: jawaban kosong`;
  }
  throw new Error(last || 'Gemini tidak menjawab');
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ error: 'method' }, 405);
  let input: Record<string, unknown>;
  try { input = await req.json(); } catch { return json({ error: 'Permintaan tidak valid.' }, 400); }
  const q = clip(input.question, 300);
  if (!q) return json({ error: 'Pertanyaannya kosong.' }, 400);
  const key = keyFor(emailOf(req));
  if (!key) return json({ error: 'Akun ini belum punya kunci Gemini sendiri.', code: 'no_key' }, 403);
  const text = prompt(q, clip(input.prev, 300), names(input.cats, 80), names(input.wallets, 30), clip(input.guide, 5000) || FALLBACK_GUIDE);
  try {
    const g = await gemini(key, text);
    let options: string[] = [];
    try {
      const a = g.text.indexOf('{'), b = g.text.lastIndexOf('}');
      const parsed = JSON.parse(g.text.slice(a, b + 1));
      options = (Array.isArray(parsed?.options) ? parsed.options : []).map((o: unknown) => clip(o, 200)).filter(Boolean).slice(0, 3);
    } catch { options = []; }
    return json({ options, model: g.model });
  } catch (e) {
    const m = (e as Error).message;
    return json({ error: /429/.test(m) ? 'Kuota harian Gemini habis untuk hari ini.' : 'Gemini tidak dapat menjawab saat ini.', code: /429/.test(m) ? 'quota' : 'ai', detail: m.slice(0, 300) }, 502);
  }
});
