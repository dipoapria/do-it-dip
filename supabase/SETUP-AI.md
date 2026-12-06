# Baca struk dengan AI (Gemini) — pemasangan

Foto struk dikirim ke Supabase Edge Function `read-receipt`, yang memanggil Gemini 3.5 Flash Lite
(cadangan: Gemini 3.1 Flash Lite). API key Gemini hanya tersimpan di Supabase, tidak pernah ada di aplikasi
atau di repo. Hanya akun yang login ke cadangan online yang bisa memakainya.

## 1. API key Gemini (Google AI Studio)

1. Buka https://aistudio.google.com dengan akun Google pribadi.
2. Buat project baru khusus Do it Dip (batas pemakaian dihitung per project).
3. **Get API key → Create API key** di project itu. Salin key-nya. Jangan aktifkan billing (tetap gratis).
4. Di **Rate Limit**, pastikan Gemini 3.5 Flash Lite punya batas harian (RPD) lebih dari 0.

## 2. Edge Function di Supabase

1. Supabase dashboard → project Do it Dip → **Edge Functions** → **Deploy a new function** → **Via Editor**.
2. Nama fungsi: `read-receipt` (persis).
3. Hapus isi contoh, tempel seluruh isi `supabase/functions/read-receipt/index.ts`, lalu **Deploy**.
4. Biarkan **Verify JWT** menyala (hanya pengguna yang login yang boleh memanggil).

## 3. Simpan key sebagai rahasia

Edge Functions → **Secrets** → **Add new secret**:

- Name: `GEMINI_API_KEY`
- Value: API key dari langkah 1
- Name: `GEMINI_OWNER_EMAIL`
- Value: email akun Do it Dip Anda (hanya akun ini yang boleh memakai `GEMINI_API_KEY`)

Pengguna lain memakai kunci Gemini miliknya sendiri lewat secret `GEMINI_KEYS`, lihat `SETUP-PASANGAN.md`.

## 4. Di aplikasi

Lainnya → **Baca struk** → **AI (Gemini)** (bawaan). Cadangan online harus tersambung.
Saat offline, kuota habis, atau fungsi bermasalah, aplikasi otomatis memakai OCR di HP.

## Ganti model

Ubah daftar `MODELS` di `supabase/functions/read-receipt/index.ts` (yang pertama = utama), lalu deploy ulang.

## OCR di HP (cadangan, tetap dipelihara)

`src/scan.ts`, `src/imgproc.ts`, `src/receipt.ts` dan lab pengukur `tools/ocr-lab/` tetap ada agar OCR bisa
dikembangkan lagi kapan saja (lihat ROADMAP, bagian catatan teknis).

## Harga saham otomatis (opsional)

Fungsi kedua, `stock-price`, mengambil harga saham Indonesia terbaru untuk fitur Investasi.

1. Supabase → **Edge Functions** → **Deploy a new function** → **Via Editor**, nama: `stock-price` (persis).
2. Tempel seluruh isi `supabase/functions/stock-price/index.ts`, lalu **Deploy**. Biarkan **Verify JWT** menyala.
3. Tidak perlu secret apa pun.

Sumber harganya tidak resmi (data publik Yahoo Finance, kode saham + ".JK") dan bisa tertunda atau berhenti.
Kalau gagal, aplikasi tetap memakai harga yang diisi manual di halaman aset.

## Analisis saham (fungsi `stock-analysis`)

Kartu **Analisis lengkap** di detail saham memakai fungsi ini: riwayat harga & dividen 5 tahun (Yahoo Finance) dan
analisis Gemini dengan **Google Search** (laporan keuangan, rasio, pesaing, berita, risiko, beserta sumbernya), plus
Tanya AI. Kunci Gemini yang dipakai sama dengan baca struk (`GEMINI_KEYS` / `GEMINI_API_KEY` + `GEMINI_OWNER_EMAIL`),
jadi tidak perlu secret baru.

1. Edge Functions → **Deploy a new function** → **Via Editor** → nama `stock-analysis`.
2. Tempel seluruh isi `supabase/functions/stock-analysis/index.ts` → **Deploy**. Biarkan **Verify JWT** menyala.
3. Di HP: Dompet → Investasi → ketuk saham (mis. BBCA) → **Analisis lengkap** → **Buat analisis AI**.

Catatan:
- Satu analisis = satu atau dua permintaan Gemini dengan pencarian web; Tanya AI = satu permintaan per pertanyaan.
  Hasil disimpan dan ikut cadangan online, jadi membuka ulang tidak memakai kuota.
- Kalau pencarian web tidak tersedia untuk kunci/kuota Anda, fungsi otomatis mencoba tanpa pencarian dan aplikasi
  memberi tanda "dibuat tanpa pencarian web" (angka bisa tidak terbaru).
- Analisis bersifat informasi dan edukasi: tidak memberi saran beli/jual/tahan atau target harga.

## Bantuan AI untuk Dwit (fungsi `dwit-ask`)

Saat Dwit tidak paham sebuah kalimat, ia bisa menawarkan **Tanya AI**. Setiap kali, Dwit menunjukkan dulu persis apa
yang akan dikirim — kalimatnya, satu pertanyaan sebelumnya, dan nama kategori & dompet (tanpa angka, saldo, atau
transaksi) — dan baru mengirim setelah Anda mengetuk **Kirim ke AI**. Gemini hanya menulis ulang kalimat itu menjadi
pertanyaan yang Dwit pahami; angkanya tetap dihitung Dwit dari catatan di HP. Fungsi ini tidak menyimpan apa pun.
Kunci Gemini yang dipakai sama dengan baca struk (`GEMINI_KEYS` / `GEMINI_API_KEY` + `GEMINI_OWNER_EMAIL`), jadi tidak
perlu secret baru.

1. Edge Functions → **Deploy a new function** → **Via Editor** → nama `dwit-ask` (persis).
2. Tempel seluruh isi `supabase/functions/dwit-ask/index.ts` → **Deploy**. Biarkan **Verify JWT** menyala.
3. Di HP (cadangan online tersambung): buka Dwit, ketik kalimat yang tidak dipahami → **Tanya AI** → **Kirim ke AI**.

Dua akun (Anda dan pasangan):
- Cukup **dipasang sekali**: kedua akun ada di project Supabase yang sama, dan fungsi berlaku untuk seluruh project.
- Kuncinya dipilih menurut email yang login, sama seperti baca struk: akun Anda memakai `GEMINI_API_KEY`
  (`GEMINI_OWNER_EMAIL`), akun pasangan memakai kuncinya sendiri dari `GEMINI_KEYS`. Kuota harian masing-masing terpisah.
- Pasangan perlu login ke cadangan online di HP-nya sendiri. Kalau emailnya belum ada di `GEMINI_KEYS`, Dwit di HP-nya
  akan bilang "Akun ini belum punya kunci Gemini sendiri" (lihat `SETUP-PASANGAN.md`).
- Coba dari kedua HP, masing-masing satu kalimat.

Catatan:
- Satu pertanyaan = satu permintaan Gemini (Flash Lite, kuota harian yang sama dengan baca struk).
- Terjemahan bisa diingat ("Ingat untuk lain kali"), sehingga kalimat yang sama berikutnya dipahami tanpa AI. Daftarnya
  ada di menu Dwit → Kata yang kuajarkan, dan bisa dihapus.
- Kalau fungsi belum dipasang, Dwit akan bilang "Fungsi AI Dwit (dwit-ask) belum dipasang di Supabase".
