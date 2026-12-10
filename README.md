# Sonez Bot

Bot WhatsApp modular berbasis Baileys untuk AI chat, downloader media, utilitas, moderasi grup, dan catatan pribadi.

![Node.js](https://img.shields.io/badge/Node.js-%3E%3D18-339933?logo=node.js&logoColor=white)
![Baileys](https://img.shields.io/badge/Baileys-7.0.0--rc14-25D366?logo=whatsapp&logoColor=white)

## Overview

Sonez Bot berjalan sebagai satu proses Node.js dan terhubung ke WhatsApp lewat Baileys. Perintah dimuat dari folder `plugins/` dan `src/commands/`, sementara data runtime disimpan lokal di folder `database/`. Nama internal proyek: `wa-ai-bot-b`.

## Features

| Fitur | Isi | Contoh |
| --- | --- | --- |
| AI chat | Gemini dan Groq, ingatan 10 pesan, mode curhat | `.ai ...`, `.talk` |
| AI tools | Tanya, ringkas, explain, TTS, QR, stiker | `.ask`, `.summarize`, `.tts`, `.qr` |
| Downloader | YouTube, TikTok, Facebook, Instagram lewat `yt-dlp` | `.play`, `.ytmp3`, `.tiktok`, `.fbdl`, `.igdl` |
| Info publik | Publikasi, Wikipedia ID, cuaca, kurs referensi | `.akademik`, `.wiki`, `.cuaca`, `.kurs` |
| Catatan | Simpan catatan lokal dengan konfirmasi `iya`/`batal` | `.catatan add beli susu` |
| Grup | Welcome/leave, antilink, badword, warn, voting | `.welcome`, `.antilink` |
| IQC | Quote iPhone online lewat Jere API; render lokal opsional | `.iqc` |

## Tech Stack

| Bagian | Teknologi |
| --- | --- |
| Runtime | Node.js 18 atau lebih baru |
| WhatsApp | `@whiskeysockets/baileys` 7.0.0-rc14 |
| AI | Google Gemini API, Groq API |
| Media | `yt-dlp`, FFmpeg, `sharp` |
| Storage | JSON file; SQLite opsional lewat `better-sqlite3` |
| Proses | `dotenv`, `pino`, `qrcode-terminal` |

## Project Structure

```text
.
├── index.js          # koneksi Baileys, pairing/QR, reconnect
├── config.js         # konfigurasi dari .env
├── handlers/         # router pesan, menu, state
├── plugins/          # perintah per kategori
├── lib/              # AI, downloader, media, grup, storage
├── src/              # command modular, guard, storage SQLite
├── scripts/          # migrasi JSON ke SQLite
├── database/         # data JSON runtime (di-ignore Git)
├── media/            # bank soal kuis
└── assets/           # font dan aset gambar
```

## Requirements

- Node.js 18 atau lebih baru.
- FFmpeg dan `yt-dlp` untuk downloader tertentu. `.iqc`, stiker, dan TTS tidak memerlukannya.
- `libvips` atau build toolchain bila `sharp` gagal dipasang.

Cek cepat:

```bash
node -v
ffmpeg -version
yt-dlp --version
```

## Installation

### PC

```bash
git clone https://github.com/frzz969/wa-ai-bot-b.git
cd wa-ai-bot-b
npm install
cp .env.example .env
npm start
```

Di Windows PowerShell 5.1, jalankan perintah satu per satu karena `&&` tidak didukung.

### Termux

```bash
pkg update
pkg install nodejs git ffmpeg python
pip install yt-dlp
git clone https://github.com/frzz969/wa-ai-bot-b.git
cd wa-ai-bot-b
npm install
cp .env.example .env
nano .env
npm start
```

`sharp` butuh binary native. Bila `npm install` gagal di Termux, pasang `libvips` sesuai panduan Termux atau gunakan lingkungan yang menyediakan binary `sharp`.

### Konfigurasi

**Jangan commit `.env`.** File itu menyimpan API key dan sudah masuk `.gitignore`.

| Variabel | Wajib | Keterangan |
| --- | --- | --- |
| `PREFIX` | tidak | Default `.` |
| `PAIRING_NUMBER` | tidak | Nomor pairing tanpa `+` atau spasi; kosongkan untuk QR terminal |
| `OWNER_NUMBER` | disarankan | Nomor owner; hanya nomor ini yang boleh memakai `.run` |
| `GEMINI_API_KEY` | untuk AI | API key Gemini |
| `GROQ_API_KEY` | untuk AI | API key Groq, dipakai sebagai fallback |
| `JERE_API_KEY` | untuk fitur Jere | API key Jere, termasuk `.iqc` online |
| `AMPRIVATE_KEY` | tidak | Key bypass AM; kosong berarti memakai key publik |
| `IQCLOCAL_ENABLED` | tidak | `1` mengaktifkan `.iqclocal`; default `0` |
| `PUBLIC_API_BASE` | tidak | Override host API publik |
| `DB_BACKEND` | tidak | `json` (default) atau `sqlite` |
| `SQLITE_FILE` | tidak | Path SQLite; default `data/bot.db` |

## Usage

```text
.menu
.ai jelaskan fotosintesis
.talk
.akademik artificial intelligence in education
.wiki Soekarno
.cuaca Bandung
.kurs 100 USD IDR
.catatan add beli susu
.play I Lay My Love On You - Westlife
.ytmp3 https://youtu.be/ID_VIDEO
.tiktok https://vt.tiktok.com/ID_VIDEO
```

Hasil API publik bersifat informatif. Kurs ditampilkan sebagai referensi, bukan kurs transaksi bank.

### Penyimpanan

Default: data JSON di `database/`, dikelola aplikasi dan di-ignore Git.

SQLite opsional:

```bash
npm i better-sqlite3
DB_BACKEND=sqlite node scripts/migrate-json-to-sqlite.js
```

Skrip migrasi membuat backup `database/` sebelum menulis `data/bot.db`. Setelah itu, isi `DB_BACKEND=sqlite` di `.env`.

### Keamanan

- `.env` menyimpan API key. Jangan commit atau bagikan isinya.
- Folder `session/` berisi kredensial WhatsApp. Jangan commit atau kirim ke orang lain.
- `database/` berisi data runtime: nomor, saldo, XP, dan catatan. Jangan push.
- `.catatan` disimpan sebagai JSON lokal tanpa enkripsi. Jangan pakai untuk data sensitif.
- Log bisa memuat informasi teknis. Sensor sebelum membagikan log mentah.

### Batasan

- Gemini, Groq, Jere, dan API publik bisa timeout atau kena rate limit.
- Downloader bergantung pada `yt-dlp`, FFmpeg, dan dukungan platform. Batas ukuran WhatsApp sekitar 16 MB untuk video dan 10 MB untuk audio.
- `.iqc` online bergantung pada Jere API. `.iqclocal` adalah cadangan offline dan mati secara default.
- Dokumentasi ini ringkas. Daftar perintah terbaru ada di `.menu`.

## Author

**Faras Fadhil Firdaus**

GitHub: [@frzz969](https://github.com/frzz969)

Portfolio: [frzz969.github.io/portofolio-faraz](https://frzz969.github.io/portofolio-faraz/)
