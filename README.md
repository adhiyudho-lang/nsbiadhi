# NS BlueScope Indonesia Market Intelligence Dashboard

Dashboard competitor intelligence untuk industri baja residensial Indonesia (baja ringan, atap metal, sistem atap & aksesori, distribusi dan digital commerce). Dashboard ini dibuat untuk Country President, VP Marketing & Sales, Digital Transformation, Commercial, Product Management, dan leadership Steel Solution by BlueScope.

**URL publik (setelah GitHub Pages aktif):** https://adhiyudho-lang.github.io/nsbiadhi/

## Mengaktifkan akses publik (sekali saja)

1. Buka **Settings → Pages** di repo `adhiyudho-lang/nsbiadhi`.
2. Pada *Build and deployment → Source*, pilih **GitHub Actions**.
3. Buka **Settings → Environments → github-pages**. Pada *Deployment branches*, izinkan `main` (dan `claude/great-darwin-cjs9by` bila ingin deploy dari branch ini). Cara lainnya: merge branch ke `main`.
4. Jalankan ulang workflow **Deploy dashboard to GitHub Pages** (tab *Actions → Run workflow*), atau push commit baru.

> Repo ini public, jadi siapa pun yang memegang link dapat membuka dashboard. Halaman diberi `noindex` agar tidak diindeks mesin pencari. Isi data di folder `data/` juga dapat dibaca publik. Jika data menjadi sensitif, pindahkan ke hosting dengan autentikasi, misalnya Vercel + password protection atau Cloudflare Access.

## Struktur

```
data/                 Dataset JSON (source of truth yang dipublikasikan)
  meta.json           Tanggal update terakhir yang berhasil & catatan
  competitors.json  events.json  products.json  prices.json  promotions.json
  locations.json  digital.json  recommendations.json  reports.json  sources.json
src/lib/              Data & business logic (tanpa UI)
  types.ts            Model data + field evidence wajib
  data.ts             Loader + overlay lokal (impor/edit di browser)
  logic.ts            Filter global, skoring, normalisasi harga, validasi sumber
  io.ts               Impor CSV/Excel/JSON, ekspor CSV/Excel/JSON
  store.tsx           State (filter, drawer, mode editor/summary)
src/components/       Presentasi: Shell, Drawer, charts, ui, tabs/*
scripts/gen-map.mjs   Membuat path SVG peta Indonesia (BAKOSURTANAL 1:250.000)
```

Stack: Next.js 15 (static export) · TypeScript · Tailwind CSS 4 · Recharts · d3-geo (pra-render peta).

## Update data mingguan (Senin 08:00 WIB)

Dashboard tidak live dan tidak mensimulasikan update. Ada dua jalur pembaruan:

- **Otomatis (terjadwal):** sesi Claude Code terjadwal berjalan setiap Senin pukul 07:34 WIB. Sesi ini mengecek sumber publik sesuai [`docs/UPDATE_PLAYBOOK.md`](docs/UPDATE_PLAYBOOK.md), memperbarui `data/*.json`, lalu commit dan push. GitHub Actions kemudian membangun ulang Pages. Situs yang memblokir bot (Tokopedia, Shopee, Monotaro) tidak dapat dicek otomatis.
- **Manual (impor file):**

1. Kumpulkan intelijen, lalu isi template CSV/Excel. Template diunduh dari tab **Kelola Data**.
2. Di dashboard, aktifkan **Editor** → tab **Kelola Data** → pilih dataset → unggah file → periksa preview → **Konfirmasi impor**. Data tersimpan di browser Anda saja (label "lokal").
3. Verifikasi record (tombol *Verifikasi* hanya aktif jika URL sumber terlampir).
4. Untuk mempublikasikan: unduh `<dataset>.json` dari tab Kelola Data → ganti file di `data/` (bisa lewat GitHub web: *Add file → Upload files*) → perbarui `data/meta.json` (`lastSuccessfulUpdate`, `updateNote`). GitHub Actions membangun ulang situs dalam ±2 menit.

Mode editor adalah kontrol tampilan, **bukan autentikasi**. Perubahan di browser tidak memengaruhi pengguna lain sampai file JSON di-commit.

## Evidence governance

Setiap record intelijen membawa: ID, competitor, category, region, event/publication/verification date, description, source URL & type, evidence status, confidence, business impact, recommended action, reporting week.

| Status | Arti |
|---|---|
| Verified | Didukung sumber bertanggal yang dapat diakses (wajib URL + tanggal verifikasi) |
| Company Claim | Dipublikasikan perusahaan, belum diverifikasi independen |
| Market Indication | Bukti tidak lengkap / tidak langsung |
| Historical Benchmark | Referensi historis, belum tentu terkini |
| Unverified | Bukti belum cukup |

Untuk harga, *Verified Public Listing*, *Verified Quotation*, dan *Verified Transaction* dibedakan. Perbandingan harga hanya dilakukan dalam satu grup spesifikasi (kategori · tebal · BMT/TCT · grade · coating mass). Tren harga hanya dihitung per SKU + penjual + channel yang sama.

### Rumus (dapat direproduksi)

- Skor record = impact (High 3 · Medium 2 · Low 1) × confidence (Tinggi 1 · Sedang 0,7 · Rendah 0,4) × bobot bukti (Verified 1 · Company Claim 0,7 · Market Indication 0,5 · Historical 0,4 · Unverified 0,2)
- Indeks tekanan kompetitif = Σ skor ÷ (3 × jumlah record) × 100
- Prioritas "What Should BlueScope Do Next?" = Σ skor event pemicu × bobot prioritas (P1 1,5 · P2 1 · P3 0,6)
- Harga/m' = harga per batang ÷ panjang; harga/m² efektif = harga/m' ÷ lebar efektif (m)

## Status data saat ini

Seed awal hanya berisi contoh intelijen dari brief (Kencana ZIGMA, aplikasi desain Kencana, AZ100, sistem atap terintegrasi Tatalogam, AI omnichannel & e-catalog REI Tatalogam, konten edukasi Kencana, digital quotation distributor regional). Semua record berstatus Company Claim / Market Indication **tanpa URL sumber**, sehingga wajib direvalidasi. Data harga, promosi, dan lokasi distribusi masih kosong: tab terkait menampilkan *Insufficient Verified Data* sampai laporan Oktober–Desember 2026 diimpor.

## Pengembangan lokal

```bash
npm ci
npm run dev        # http://localhost:3000
npm run build      # static export ke out/
```
