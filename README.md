# Free Convert

Konversi dan kompres file langsung di browser. Tanpa upload ke server, cepat, privat.

Live: https://free-convert.web.id

## Fitur

- Gambar: JPG ↔ PNG ↔ WebP (kompres + konversi)
- Resize gambar (batasi lebar maks: 1920/1280/800px)
- Data: CSV ↔ Excel (XLSX) ↔ JSON
- Gambar → PDF (gabung beberapa gambar jadi satu PDF)
- Kompres PDF (render ulang halaman; teks jadi gambar — cocok untuk scan/foto)
- PDF → JPG (tiap halaman jadi gambar)
- Gabung PDF (beberapa PDF jadi satu, isi dokumen tetap utuh)
- Pisah PDF (ambil halaman tertentu, misal 1-3,5)
- PDF → PNG (tiap halaman jadi PNG)
- Putar gambar (90/180/270°)
- Crop gambar (potong ke rasio 1:1/16:9/4:3)
- Gabung gambar jadi satu (vertikal/horizontal)
- Watermark gambar (teks diagonal berulang)
- Hapus background gambar (AI di browser; hasil PNG transparan)
- Tambah teks ke PDF (stempel posisi preset)
- Hapus proteksi PDF (pembatasan copy/print/edit — bukan password buka)
- OCR: ekstrak teks dari gambar (tesseract.js, Indonesia + Inggris)
- Buat QR code dari teks/URL
- Encode/decode Base64
- Slider kualitas untuk gambar (JPG/WebP), kompres PDF, PDF → JPG, watermark
- Batch (beberapa file sekaligus); hasil banyak file otomatis jadi satu ZIP
- Progres per-file + peringatan ukuran besar
- Riwayat lokal konversi terakhir (disimpan di browser)
- Preview thumbnail gambar sebelum konversi
- Mode gelap (tersimpan di browser)
- Halaman alat terpisah per fungsi + FAQ untuk SEO (mis. /kompres-gambar)
- Blog panduan + breadcrumb + structured data (JSON-LD) untuk SEO
- Semua diproses di browser — file tidak dikirim ke server

Konversi dokumen Office (Word/Excel/PowerPoint → PDF) butuh pemrosesan di
server dan belum tersedia. Ditandai "Segera hadir" di UI.

## Model

Gratis sepenuhnya, didanai iklan. Tanpa langganan, tanpa batas file.

Slot iklan ada di `src/components/AdSlot.tsx` (masih placeholder). Untuk
pasang Google AdSense:

1. Daftar + verifikasi domain `free-convert.web.id` di AdSense.
2. Tambahkan script AdSense di `src/app/layout.tsx` (via `next/script`).
3. Ganti isi `AdSlot.tsx` dengan unit iklan (`<ins class="adsbygoogle">` +
   `(adsbygoogle = window.adsbygoogle || []).push({})`).

AdSense butuh domain yang sudah live dan konten yang memadai sebelum
disetujui.

## Stack

Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS 4

Library konversi: `jspdf` (buat PDF), `pdf-lib` (gabung/pisah/hapus proteksi
PDF), `pdfjs-dist` (baca/render PDF), `xlsx` (data), `fflate` (ZIP),
`@imgly/background-removal` (hapus background, WASM/ONNX di browser),
Canvas API (gambar + watermark).

## Jalankan lokal

```bash
npm install
npm run dev     # http://localhost:3000
npm run build   # build produksi
```

## Deploy ke Vercel

1. Push repo ini ke GitHub (sudah dilakukan).
2. Buka https://vercel.com → New Project → import repo `free-convert-claude`.
3. Vercel auto-deteksi Next.js. Biarkan setting default, klik Deploy.
4. Tidak ada environment variable yang wajib.

## Pasang domain free-convert.web.id

1. Di dashboard Vercel project → Settings → Domains → tambah
   `free-convert.web.id`.
2. Vercel kasih target DNS. Di panel domain (Pandi/registrar):
   - Untuk apex `free-convert.web.id`: buat record `A` → `76.76.21.21`,
     atau `CNAME`/`ALIAS` ke `cname.vercel-dns.com` jika registrar
     mendukung CNAME di apex.
   - Untuk `www`: `CNAME` → `cname.vercel-dns.com`.
3. Tunggu propagasi DNS (beberapa menit sampai beberapa jam). Vercel
   terbitkan SSL otomatis.

Cek nilai DNS terbaru di halaman Domains Vercel — angka di atas bisa berubah.

## Rencana lanjutan

- Pasang pembayaran (Midtrans/Lemonsqueezy) untuk aktifkan Pro.
- Konversi dokumen Office via engine server (LibreOffice).
- Kompres PDF.

## QA

```bash
npm test
./node_modules/.bin/tsc --noEmit
npm run lint
npm run build
```

Tes (vitest): base64 (UTF-8, URL-safe), `parseRanges`, gabung/pisah PDF, konversi CSV/XLSX (CSV dibaca sebagai teks UTF-8), registry tool dan artikel. `onnxruntime-web` dipasang eksplisit karena peer dependency `@imgly/background-removal` hilang jika memakai `npm i --legacy-peer-deps`.

Uji browser (Playwright, manual): konversi gambar (resize, rotasi, latar putih JPG), gabung/crop gambar, gambar ke PDF, PDF ke JPG/PNG, kompres/pisah/gabung PDF, watermark, tambah teks PDF, penolakan file salah tipe. Semua lulus. Pada Base64, hasil lama dikosongkan saat input tidak valid.
