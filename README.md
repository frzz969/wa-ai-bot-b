# Sonez Bot (WA AI Bot B) 🤖

Bot WhatsApp modular berbasis [Baileys](https://github.com/WhiskeySockets/Baileys) yang menggabungkan AI, utilitas, downloader, manajemen grup, tools informasi/API, dan fitur catatan — dengan struktur plugin yang mudah dikembangkan.

> Nama internal proyek: **wa-ai-bot-b** (Sonez Bot).

## ✨ Fitur utama

- **AI chat**: Gemini + Groq (fallback/hedging), dukungan konteks percakapan dan mode curhat (`.talk`).
- **AI tools**: Q&A, ringkas/explain, TTS, pembuatan QR/stiker, dan lain-lain (lihat `.menu`).
- **Downloader/media**: YouTube/IG/TikTok/FB (tergantung `yt-dlp`/FFmpeg) — perintah contoh di bawah.
- **Info & API (tanpa API key publik)**: pencarian publik via perintah baru:
  - `.akademik` / `.jurnal` / `.paper` — pencarian publikasi (OpenAlex/Crossref)
  - `.crossref` — metadata publikasi
  - `.wiki` / `.wikipedia` — ringkasan Wikipedia (ID)
  - `.cuaca` / `.weather` — cuaca (Open-Meteo)
  - `.kurs` / `.rate` — kurs referensi (Frankfurter)
- **Catatan pribadi**: `.catatan` / `.notes` (simpan dengan konfirmasi `iya/batal`, data lokal JSON).
- **Grup & moderasi**: welcome/leave, antilink/badword, XP/level dasar, dan utilitas grup (lihat menu).
- **IQC**: `.iqc ...` buat gambar quote WhatsApp lokal (tanpa screenshot API eksternal).

## 🛠️ Kebutuhan

- **Node.js** >= 18
- **FFmpeg** dan **yt-dlp** (untuk fitur downloader tertentu)
- (Opsional) **libvips** / build toolchain untuk `sharp` di beberapa platform

Cek cepat:

```bash
ffmpeg -version
yt-dlp --version
```

Perintah downloader contoh:

```text
.play I Lay My Love On You - Westlife
.ytmp3 https://youtu.be/ID_VIDEO
.ytmp4 https://youtu.be/ID_VIDEO
.tiktok https://vt.tiktok.com/ID_VIDEO
.fbdl https://www.facebook.com/ID_VIDEO
.igdl https://www.instagram.com/reel/ID_REEL/
```

`.iqc`, stiker, dan TTS tidak memerlukan FFmpeg/yt-dlp (sesuai implementasi fitur).

## 🚀 Instalasi

### Laptop/PC

```bash
git clone https://github.com/frzz969/wa-ai-bot-b.git
cd wa-ai-bot-b
npm install
cp .env.example .env
npm start
```

Di Windows PowerShell 5.1 jalankan perintah terpisah (tidak pakai `&&`).

## 🔑 Environment

Salin `.env.example` ke `.env`, lalu isi minimal:

```env
PREFIX=.
PAIRING_NUMBER=6281234567890
OWNER_NUMBER=6281234567890
GEMINI_API_KEY=
GROQ_API_KEY=
DB_BACKEND=json
```

- `PAIRING_NUMBER` boleh kosong untuk mode QR.
- `GEMINI_API_KEY` / `GROQ_API_KEY` untuk fitur AI (sesuai konfigurasi). Jangan commit file `.env`.

## 📱 Termux (ringkas)

```bash
pkg update
pkg install nodejs git ffmpeg python
pip install yt-dlp
cd wa-ai-bot-b
npm install
cp .env.example .env
nano .env
npm start
```

Jika `sharp` bermasalah, lihat catatan di dokumentasi proyek sebelumnya atau sesuaikan dengan panduan Termux (WASM/global libvips) sesuai lingkunganmu.

## 🧩 Contoh perintah baru

```text
.akademik artificial intelligence in education
.wiki Soekarno
.cuaca Bandung
.kurs 100 USD IDR
.catatan add beli susu
.catatan
```

Catatan: hasil API publik bersifat informatif; kurs ditampilkan sebagai **referensi**, bukan kurs transaksi bank.

## 🗄️ Storage

- Default: data JSON di folder `database/` (dikelola oleh aplikasi). File ini **tidak** di-commit ke Git.
- SQLite opsional tersedia melalui `DB_BACKEND=sqlite` dan skrip migrasi (lihat script di repo jika ada).

## 🔒 Keamanan & privasi (penting)

**Jangan** commit/push:

```text
.env
session/
node_modules/
database/
data/
```

Repo sudah menyertakan `.gitignore` untuk hal di atas. Tetap lakukan `git status` / review `git diff` sebelum push.

Catatan:
- Log aplikasi dapat menyertakan informasi teknis; hindari membagikan log mentah yang berisi data pribadi.
- Fitur catatan (`.catatan`) menyimpan data lokal di JSON (tidak terenkripsi) — tidak disarankan untuk data sensitif.

## ⚠️ Catatan

- Beberapa fitur bergantung layanan pihak ketiga (bisa timeout/rate limit).
- Downloader bergantung pada `yt-dlp` dan dukungan platform target.
- Dokumentasi ini disederhanakan; gunakan `.menu` di bot untuk daftar perintah terbaru.

## 📜 Lisensi

Belum ditentukan (sesuaikan jika kamu menambahkan lisensi).