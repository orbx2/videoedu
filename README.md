# Video Edukasi Stickman (Remotion + Edge-TTS + GitHub Actions)

Template proyek video pendek vertikal (`1080×1920`, `30 fps`) bergaya **Stickman + Ilustrasi Doodle** dengan voiceover Bahasa Indonesia gratis (**Edge-TTS**) dan subtitle karaoke kata per kata. Dirancang khusus agar **aman untuk laptop kantoran** karena render final HD dilakukan gratis di cloud lewat **GitHub Actions**.

## Struktur Proyek

- `src/data/story-script.json` — Naskah narasi, pose stickman, warna aksen, dan jenis visual tiap adegan (`"illustration"` untuk doodle SVG bawaan, atau `"image": "images/nama-file.png"` jika ingin memakai gambar PNG AI sendiri).
- `src/data/captions.json` — Timestamp karaoke kata per kata (dihasilkan otomatis oleh skrip TTS).
- `public/images/` — Tempat menaruh gambar ilustrasi PNG opsional (otomatis menyatu ke latar kertas dengan efek multiply).
- `public/audio/` — File suara MP3 per adegan hasil Edge-TTS.
- `src/components/SceneIllustration.tsx` — Ilustrasi doodle SVG animasi bawaan (otomatis aktif tanpa perlu generate gambar eksternal).
- `src/components/Stickman.tsx` — Karakter stickman SVG animasi (ekspresi, kedip mata, gerak mulut saat bicara, dan efek gambar tangan).
- `src/components/KaraokeCaptions.tsx` — Subtitle karaoke di zona aman Shorts/Reels.
- `.github/workflows/render.yml` — Workflow render MP4 HD otomatis di GitHub Actions.

## Perintah Penting (Windows PowerShell)

> Catatan: Gunakan `npm.cmd` / `npx.cmd` jika PowerShell memblokir skrip `npm.ps1`.

1. **Generate suara & timestamp subtitle:**
   ```powershell
   npm.cmd run tts
   ```
2. **Preview interaktif di browser lokal (ringan):**
   ```powershell
   npm.cmd run studio
   ```
3. **Render 1 frame gambar untuk cek tampilan cepat:**
   ```powershell
   npm.cmd run still
   ```
4. **Render draft resolusi kecil di laptop (opsional):**
   ```powershell
   npm.cmd run render:draft
   ```

## Cara Render HD Gratis di Cloud (GitHub Actions)

1. Buat repository baru di GitHub (boleh *private* atau *public*).
2. Push folder proyek ini ke GitHub:
   ```powershell
   git init
   git add .
   git commit -m "Initial stickman video project"
   git branch -M main
   git remote add origin https://github.com/USERNAME/NAMA-REPO.git
   git push -u origin main
   ```
3. Buka tab **Actions** di halaman repository GitHub Anda, pilih workflow **Render Stickman Video (Cloud)**, lalu klik **Run workflow**.
4. Tunggu ~1–3 menit sampai selesai, lalu buka hasil run tersebut dan unduh file **`stickman-short-mp4`** di bagian **Artifacts**.

## Render 3D Cepat di GPU Vast.ai (komposisi `Cartoon3DShort`)

Komposisi `Cartoon3DShort` memakai `three.js` (karakter *bean-head* 2D di dunia 3D toon). Render 3D di CPU lambat, jadi gunakan GPU sewaan.

1. Sewa instance Ubuntu + NVIDIA di vast.ai, buka terminal/SSH.
2. Clone repo lalu jalankan skrip:
   ```bash
   git clone https://github.com/orbx2/videoedu.git
   cd videoedu
   bash scripts/vast-render.sh
   ```
3. Hasil ada di `out/cartoon-3d.mp4` (unduh lewat `scp` / Jupyter file browser).
4. Jika `--gl=egl` gagal, coba `GL=angle bash scripts/vast-render.sh`.

Pratinjau lokal: `npm.cmd run studio` lalu pilih `Cartoon3DShort`. Cek 1 frame: `npm.cmd run still:3d`.
