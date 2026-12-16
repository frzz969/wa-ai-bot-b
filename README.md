<h1 align="center">Sonez Bot (WA AI Bot B)</h1>

<div align="center">

[![Stars](https://img.shields.io/github/stars/frzz969/wa-ai-bot-b?style=flat-square)](https://github.com/frzz969/wa-ai-bot-b/stargazers)
[![Forks](https://img.shields.io/github/forks/frzz969/wa-ai-bot-b?style=flat-square)](https://github.com/frzz969/wa-ai-bot-b/network/members)
[![Issues](https://img.shields.io/github/issues/frzz969/wa-ai-bot-b?style=flat-square)](https://github.com/frzz969/wa-ai-bot-b/issues)
[![Last commit](https://img.shields.io/github/last-commit/frzz969/wa-ai-bot-b?style=flat-square)](https://github.com/frzz969/wa-ai-bot-b/commits)
[![Repo size](https://img.shields.io/github/repo-size/frzz969/wa-ai-bot-b?style=flat-square)](https://github.com/frzz969/wa-ai-bot-b)
[![License: MIT](https://img.shields.io/github/license/frzz969/wa-ai-bot-b?style=flat-square)](LICENSE)
[![Node.js >=18](https://img.shields.io/badge/Node.js-%3E%3D18-339933?style=flat-square&logo=node.js&logoColor=white)](package.json)
[![Baileys](https://img.shields.io/badge/Baileys-7.0.0--rc14-25D366?style=flat-square)](package.json)

Bot WhatsApp modular berbasis [Baileys](https://github.com/WhiskeySockets/Baileys) yang menggabungkan AI, utilitas, downloader, manajemen grup, tools informasi/API, dan fitur catatan, dengan struktur plugin yang mudah dikembangkan.

Nama proyek di kode: **wa-ai-bot-b** (Sonez Bot).

</div>

## Fitur utama

- **AI chat**: Gemini dengan fallback Groq, dukungan konteks percakapan, dan mode curhat (`.talk`).
- **AI tools**: Q&A, ringkas/explain, TTS, pembuatan QR/stiker, dan lain-lain (daftar lengkap lewat `.menu`).
- **Downloader/media**: YouTube, IG, TikTok, FB (tergantung `yt-dlp`/FFmpeg). Contoh perintah ada di bagian Instalasi.
- **Info dan API publik (tanpa API key publik)**:
  - `.akademik` / `.jurnal` / `.paper`: pencarian publikasi (OpenAlex/Crossref)
  - `.crossref`: metadata publikasi
  - `.wiki` / `.wikipedia`: ringkasan Wikipedia (ID)
  - `.cuaca` / `.weather`: cuaca (Open-Meteo)
  - `.kurs` / `.rate`: kurs referensi (Frankfurter)
- **Catatan pribadi**: `.catatan` / `.notes`, simpan dengan konfirmasi `iya/batal`, data lokal JSON.
- **Grup dan moderasi**: welcome/leave, antilink/badword, XP/level dasar, dan utilitas grup (lihat menu).
- **IQC**: `.iqc ...` membuat gambar quote WhatsApp secara lokal, tanpa screenshot API eksternal.

## Kebutuhan

- **Node.js** >= 18 (sesuai `engines` di `package.json`)
- **FFmpeg** dan **yt-dlp** untuk fitur downloader tertentu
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

## Instalasi

### Laptop/PC

```bash
git clone https://github.com/frzz969/wa-ai-bot-b.git
cd wa-ai-bot-b
npm install
cp .env.example .env
npm start
```

Di Windows PowerShell 5.1 jalankan perintah terpisah, tidak memakai `&&`.

Script yang tersedia di `package.json` hanya `npm start` (`node index.js`).

## Environment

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
- `GEMINI_API_KEY` / `GROQ_API_KEY` untuk fitur AI, sesuai konfigurasi. Jangan commit file `.env`.

## Termux (ringkas)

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

Jika `sharp` bermasalah, sesuaikan dengan panduan Termux di lingkunganmu (WASM/global libvips).

## Contoh perintah

```text
.akademik artificial intelligence in education
.wiki Soekarno
.cuaca Bandung
.kurs 100 USD IDR
.catatan add beli susu
.catatan
```

Catatan: hasil API publik bersifat informatif. Kurs yang ditampilkan adalah referensi, bukan kurs transaksi bank.

## Storage

- Default: data JSON di folder `database/` yang dikelola aplikasi. Folder ini tidak di-commit ke Git.
- SQLite opsional melalui `DB_BACKEND=sqlite` dan skrip migrasi bila tersedia di repo.

## Keamanan dan privasi

Jangan commit/push berkas berikut:

```text
.env
session/
node_modules/
database/
data/
```

Repo menyertakan `.gitignore` untuk hal di atas. Tetap lakukan `git status` dan review `git diff` sebelum push.

- Log aplikasi dapat menyertakan informasi teknis. Hindari membagikan log mentah yang berisi data pribadi.
- Fitur catatan (`.catatan`) menyimpan data lokal di JSON tanpa enkripsi, tidak disarankan untuk data sensitif.

## Catatan

- Beberapa fitur bergantung pada layanan pihak ketiga dan bisa timeout atau rate limit.
- Downloader bergantung pada `yt-dlp` dan dukungan platform target.
- Dokumentasi ini disederhanakan. Gunakan `.menu` di bot untuk daftar perintah terbaru.

## Lisensi

MIT, lihat file [LICENSE](LICENSE).
