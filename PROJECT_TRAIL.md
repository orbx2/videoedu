# Project Trail: `videoedu` — Stickman & 3D Toon Educational Shorts

Dokumentasi jejak evolusi (*project trail*), arsitektur, temuan teknis, serta panduan produksi video pendek edukasi vertikal (`1080×1920`, `30 fps`) yang dirancang khusus agar bisa dikembangkan dari **laptop kantoran tanpa GPU**, dengan rendering dilakukan di **GitHub Actions (gratis)** atau **Vast.ai**.

- **Repository:** `https://github.com/orbx2/videoedu`
- **Format Output:** `1080×1920` (9:16), `30 fps`, durasi ~30,5 detik (`916` frame)
- **Topik Demo:** *"Kenapa Kita Sering Lupa Nama Orang? (Baker-Baker Paradox)"*
- **Stack Utama:** Remotion, React 19, TypeScript, Three.js, Node.js (`msedge-tts`), GitHub Actions, Vast.ai

---

## 1. Jejak Evolusi Proyek (Audit Trail)

### Iterasi 1 (`edbcb01`) — Starter 2D Stickman + Edge-TTS + GitHub Actions
- **Tujuan:** Membuktikan alur kerja AI coding + Remotion berjalan di Antigravity tanpa membebani laptop kantoran.
- **Implementasi:**
  - Setup proyek Remotion + TypeScript (`StickmanShort`).
  - Voiceover Bahasa Indonesia gratis via Node.js `msedge-tts` (`id-ID-ArdiNeural`, kecepatan `+6%`), menghasilkan 4 MP3 per adegan di `public/audio/`.
  - Fallback ilustrasi doodle SVG animasi di `src/components/SceneIllustration.tsx` (karena layanan `image-generator` sempat mengembalikan `HTTP 503 UNAVAILABLE`), tetap mempertahankan dukungan hybrid `public/images/*.png` dengan `mix-blend-mode: multiply`.
  - Workflow `.github/workflows/render.yml` untuk render MP4 HD otomatis di server GitHub Actions.
- **Hasil Render Cloud:** Berhasil di GitHub Actions dalam **`2m 0s`**, menghasilkan artefak `stickman-short-mp4` (`video.mp4` ukuran **`3,26 MB`**).
- **Catatan Evaluasi:** Hasil bersih dan jelas, namun stickman terasa kaku/*soulless* karena pose diam terlalu lama dan audio belum memiliki BGM maupun SFX.

### Iterasi 2 (`8672586`) — Dynamic Stickman Puppet + BGM & SFX Prosedural
- **Tujuan:** Menghilangkan kesan *slideshow* statis dan menambah ritme komedi.
- **Implementasi:**
  - Menambahkan sistem **multi-beat** (`beats` dengan `atRatio`, `pose`, `cameraZoom`, `sfx`) pada `src/data/story-script.json` sehingga pose dan sudut kamera berubah setiap ~2–3 detik.
  - Meng-upgrade `src/components/Stickman.tsx` dengan *squash-and-stretch*, anggukan bicara, kedip mata, keringat dingin animasi (`shocked`), melirik ke kartu visual (`pointing`), garuk kepala (`confused`), hingga lompat gembira (`happy`).
  - Membuat generator audio prosedural bebas *copyright* (`scripts/generate-audio-fx.mjs`) yang menghasilkan 5 file WAV di `public/audio/fx/`: `bgm.wav`, `whoosh.wav`, `pop.wav`, `ding.wav`, dan `uhoh.wav`.
  - Menambahkan *punch-zoom* kamera terisolasi di `src/compositions/StickmanShort.tsx` tanpa mengganggu *badge* atas maupun zona aman *subtitle* karaoke.

### Iterasi 3 (`ea70c79`) — Full 3D Toon World (`Cartoon3DShort`)
- **Inspirasi:** Studi terhadap `references/STYLE_BIBLE.md` dan `references/reports/characters.md` dari repo `mromidev/claude-animated-shorts` (karakter 2D *bean-head* dengan garis tinta tebal-tipis di dalam dunia 3D ber-outline).
- **Keputusan Arsitektur:** Menggunakan **`three` murni** di atas `<canvas width={1080} height={1920}>` yang disinkronkan secara deterministik ke `useCurrentFrame()`, guna menghindari konflik *peer-dependency* React 19 / `@react-three/fiber`.
- **Implementasi:**
  - `src/three/beanToon.ts`: Karakter 2D *bean-head* pada kanvas `600×1000` dengan kontur *superellipse* asimetris (`H/W = 0.94`, `egg = -0.12`, `n_top = 1.75`, `n_bot = 2.3`), garis tinta plum (`#241726`) yang lebih tebal di sisi bawah/bayangan, bayangan bulan sabit lembut, *bean torso* 3,5× tinggi kepala, tangan titik tinta (*ink-dot hands*), serta 8 ekspresi + topi/rambut (`hair`, `cap`, `chef`).
  - `src/three/world3d.ts`: 4 diorama dunia 3D terpisah di sumbu X (`ZONE_DX = 40`) dengan outline tinta gelap (`0x1a1423`), langit gradasi vertex-color, pencahayaan siang/pikiran/golden-hour, dan kamera 3D *smootherstep* + *dutch tilt*:
    1. **Zone 0 (Plaza Kafe):** bangunan warna hangat, meja kafe, pohon, 3 karakter *bean-head* + balon komik.
    2. **Zone 1 (Ruang Otak):** model otak 3D raksasa, lemari arsip terbuka, 8 *sticky note* beterbangan.
    3. **Zone 2 (Bakery vs Name Tag):** konter toko roti + roti & *chef* di kiri, papan *name tag* kosong melayang di kanan.
    4. **Zone 3 (Golden Sunset):** bohlam ide raksasa bercahaya, *sun disc*, ikon lencana nama & senyum, bintang animasi.
  - `src/compositions/Cartoon3DShort.tsx` & `scripts/vast-render.sh`: Komposisi 3D lengkap + skrip render otomatis untuk instance GPU Vast.ai.
- **Hasil Render Vast.ai:** Berhasil merender `out/cartoon-3d.mp4` (`916` frame) dalam **`163.9s` (~2m 44s)** dengan ukuran **`10,6 MB`** menggunakan `--gl=angle-egl --concurrency=4`.

---

## 2. Arsitektur & Peta File

| Lokasi | Peran |
| :--- | :--- |
| [src/data/story-script.json](src/data/story-script.json) | Sumber tunggal naskah narasi, badge, warna aksen, visual, dan *beats* |
| [src/data/story.ts](src/data/story.ts) | Tipe TypeScript (`SceneConfig`, `SceneBeat`, `StickmanPose`) & loader skrip |
| [src/data/captions.json](src/data/captions.json) | Durasi tiap adegan dan timestamp kata untuk sinkronisasi karaoke |
| [scripts/generate-tts.mjs](scripts/generate-tts.mjs) | Generator voiceover Edge-TTS (`id-ID-ArdiNeural`) + mode `--retime` offline |
| [scripts/generate-audio-fx.mjs](scripts/generate-audio-fx.mjs) | Generator WAV prosedural bebas *copyright* (`bgm`, `whoosh`, `pop`, `ding`, `uhoh`) |
| [scripts/vast-render.sh](scripts/vast-render.sh) | Skrip setup & render otomatis `Cartoon3DShort` di Vast.ai (Ubuntu/PyTorch) |
| [src/components/Stickman.tsx](src/components/Stickman.tsx) | Karakter stickman 2D SVG dinamis (v2) |
| [src/components/SceneIllustration.tsx](src/components/SceneIllustration.tsx) | Ilustrasi doodle SVG animasi bawaan untuk mode 2D |
| [src/components/BakerDiagram.tsx](src/components/BakerDiagram.tsx) | Kartu perbandingan *Tukang Roti vs Pak Roti* untuk mode 2D |
| [src/components/KaraokeCaptions.tsx](src/components/KaraokeCaptions.tsx) | Subtitle karaoke kata per kata di zona aman Shorts/Reels (`bottom: 220px`) |
| [src/components/PaperBackground.tsx](src/components/PaperBackground.tsx) | Latar kertas berpola titik & *progress bar* atas (mode 2D) |
| [src/compositions/StickmanShort.tsx](src/compositions/StickmanShort.tsx) | Komposisi 2D lengkap (`StickmanShort`) |
| [src/three/beanToon.ts](src/three/beanToon.ts) | Renderer kanvas karakter 2D *bean-head* + balon komik untuk dunia 3D |
| [src/three/timeline.ts](src/three/timeline.ts) | Pemetaan frame global ke adegan, *beat*, dan status bicara karakter 3D |
| [src/three/world3d.ts](src/three/world3d.ts) | Pembangun 4 zona dunia 3D toon, pencahayaan, langit, dan interpolasi kamera |
| [src/compositions/Cartoon3DShort.tsx](src/compositions/Cartoon3DShort.tsx) | Komposisi 3D lengkap (`Cartoon3DShort`) dengan `THREE.WebGLRenderer` |
| [src/Root.tsx](src/Root.tsx) | Pendaftaran kedua komposisi (`StickmanShort` dan `Cartoon3DShort`) |
| [.github/workflows/render.yml](.github/workflows/render.yml) | Workflow GitHub Actions untuk render cloud gratis `StickmanShort` |

---

## 3. Temuan Teknis & Troubleshooting Nyata

1. **Windows PowerShell ExecutionPolicy (`npm.ps1` diblokir):**
   - Menjalankan `npm` atau `npx` langsung gagal di PowerShell; selalu gunakan `npm.cmd` dan `npx.cmd` saat bekerja di Windows lokal.
2. **Edge-TTS (`msedge-tts`) + Bahasa Indonesia (`id-ID-ArdiNeural`):**
   - Server Microsoft tidak mengirimkan metadata `WordBoundary` untuk suara ini, dan koneksi WebSocket kadang terputus sebelum `turn.end`.
   - Solusi di `scripts/generate-tts.mjs`: retry hingga 3× dengan `tts.close()` di blok `finally`, serta perhitungan durasi kata tertimbang berdasarkan panjang karakter + jeda tanda baca (mendukung `node scripts/generate-tts.mjs --retime` secara offline).
3. **WebGL di Container PyTorch Vast.ai:**
   - `--gl=egl` gagal dengan `GL_VENDOR = Disabled` karena container PyTorch umumnya hanya mengekspos CUDA compute tanpa kapabilitas grafis EGL penuh.
   - **`--gl=angle-egl`** berhasil merender 916 frame `Cartoon3DShort` dalam 163,9 detik (`10,6 MB`).
   - **`--gl=swangle`** adalah fallback *software WebGL* universal yang berjalan di semua mesin Linux/Docker (termasuk runner CPU GitHub Actions gratis).
4. **Warning Three.js ShadowMap:**
   - Log render memunculkan peringatan `THREE.WebGLShadowMap: PCFSoftShadowMap has been removed. Using PCFShadowMap instead.` — hasil tetap ter-render normal, namun di iterasi berikutnya sebaiknya diganti ke `THREE.PCFShadowMap` di `src/compositions/Cartoon3DShort.tsx`.

---

## 4. SOP Produksi Video / Episode Baru

1. **Ubah Naskah & Adegan:** Edit `src/data/story-script.json` (judul, `narration`, `badge`, `accent`, dan `beats`).
2. **Regenerasi Suara & Timestamp Karaoke:**
   ```powershell
   npm.cmd run tts
   ```
3. **Cek Cepat di Laptop (Opsional, Ringan):**
   ```powershell
   npm.cmd run typecheck
   npm.cmd run studio
   ```
4. **Push ke GitHub:**
   ```powershell
   git add .
   git commit -m "New episode: <judul>"
   git push
   ```
5. **Render Cloud:**
   - **Gratis (2D `StickmanShort`):** Otomatis jalan di tab **Actions** GitHub → unduh artefak `stickman-short-mp4`.
   - **3D (`Cartoon3DShort`) di Vast.ai:** Tarik perubahan terbaru di instance Vast.ai (`git pull`), jalankan `bash scripts/vast-render.sh`, unduh `out/cartoon-3d.mp4` dari Jupyter, lalu **Destroy** instance.

---

## 5. Backlog Pengembangan Berikutnya (v4)

- [ ] Tambahkan *post-processing* **Depth of Field (blur latar)** dan *bloom* ringan pada lampu/bohlam 3D seperti referensi `mromidev`.
- [ ] Tambahkan tekstur lukis (*painted Canvas2D textures*) pada dinding, lantai, dan kayu konter agar tidak terlihat polos.
- [ ] Tambahkan keramaian karakter latar (*crowd*) yang bergerak pelan di Zona 0 (Plaza Kafe) dan Zona 2 (Bakery).
- [ ] Haluskan palet warna lantai Zona 3 (Golden Sunset) agar tidak terlalu oranye jenuh.
- [ ] Ganti `THREE.PCFSoftShadowMap` → `THREE.PCFShadowMap` untuk menghilangkan warning konsol.
- [ ] Tambahkan opsi input `composition` pada `.github/workflows/render.yml` agar `Cartoon3DShort` juga bisa dirender gratis di GitHub Actions memakai `--gl=swangle` tanpa harus menyewa GPU.
