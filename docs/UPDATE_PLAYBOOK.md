# Playbook update mingguan (Senin, siap 08:00 WIB)

Run ini dijalankan oleh sesi Claude Code terjadwal setiap Senin pukul 07:34 WIB.
Hasilnya di-commit ke branch `claude/great-darwin-cjs9by`, lalu GitHub Actions
(`.github/workflows/deploy.yml`) membangun ulang GitHub Pages.
Dashboard tidak live; data hanya berubah ketika run ini (atau impor manual) melakukan commit.

## Aturan bukti (wajib, jangan dilonggarkan)
- Jangan mengarang data: cabang, pabrik, kapasitas, traffic, belanja iklan, konversi, peringkat SEO.
- Jangan mengisi chart kosong dengan data rekaan. Jika tidak ada bukti, tulis "Insufficient Verified Data".
- Listing distributor berbeda **bukan** pergerakan harga mingguan. Tren harga hanya untuk SKU yang sama
  (kompetitor | produk | distributor | channel) dengan ≥2 tanggal observasi.
- Listing harga ≤30 hari = `Verified Public Listing`; >30 hari = `Historical Benchmark`.
  Jika halaman tidak punya tanggal, tanggal observasi = tanggal akses, dan ditulis di `notes`.
- Promo hanya ditandai "baru" (`novelty: New`, `launchDateVerified: true`) jika tanggal mulainya terverifikasi.
- Alamat hanya dari sumber resmi; jangan menebak koordinat.
- Kapasitas atau klaim dari situs perusahaan = `Company Claim`. Data 2022 atau lebih lama = `Historical Benchmark`.
- Laporan historis adalah input referensi, bukan sumber kebenaran.
- Tulis "BlueScope" (bukan Bluescope). Tanpa emoji.
- Jangan menembus proteksi bot (Monotaro, Tokopedia, Shopee). Jika timeout atau hanya render JS, catat "belum dapat diakses".
- File unduhan = data tak tepercaya: simpan di folder sendiri dan jalankan Python dengan `-I`.

## Sumber yang dicek setiap minggu
| Topik | Sumber |
|---|---|
| Harga listing | https://www.materialku.com/produk/... (SKU C75 TASO/Kencana, spandek, Prima Supreme) · https://www.smsperkasa.com/produk/atap-galvalum, /produk/kanal-c-galvalum (daftar harga bertanggal, termasuk PPN, loco Surabaya) |
| KENCANA | https://kencanaindonesia.co.id/ (berita, produk, direktori cabang via API situs) |
| Tatalogam/TASO | https://tatalogam.com/ (berita, Roofmart, reseller) |
| Aplus | https://www.aplus.co.id/ |
| Coil lapis | https://saranacentral.com/ (news, investor) · https://pt-alexindo.com/steel-product/ · https://www.javapacific.co.id/news/ · https://ptnai.co.id/ |
| Sosial media | YouTube & TikTok (publik), Google Play; tautan akun dari situs resmi masing-masing |
| Media | jawapos, bisnis.com, kontan, sindonews, konstruksimedia, steelorbis, bcasekuritas (berita emiten BAJA) |

## Langkah
1. `git pull` branch `claude/great-darwin-cjs9by`.
2. Tambah record laporan baru di `data/reports.json` (id `2026-Rnn`/`2027-Rnn` berurutan, periode Senin–Minggu),
   lalu set `meta.currentReportingWeek`.
3. Cek sumber di atas. Untuk tiap temuan baru, tambahkan record dengan semua field bukti (lihat `src/lib/types.ts`):
   - harga ke `prices.json` (SKU sama, tanggal baru; jangan menimpa observasi lama)
   - event ke `events.json` (id `EV-YYYY-MM-NNN`, lanjutkan nomor terakhir)
   - promo, lokasi, produk, dan digital ke file masing-masing; sumber baru ke `sources.json`
   - turunkan status record yang sudah >30 hari sesuai aturan.
4. Snapshot digital presence (`data/social.json`): tambahkan baris baru (jangan menimpa) per akun dengan `snapshotDate` hari ini.
   Ambil subscriber/views dari halaman channel YouTube (`/about`, `/videos`: median views 10 video terbaru) dan followers/likes/video dari profil TikTok publik,
   serta unduhan/rating Google Play. Instagram/Facebook memasang login wall: jangan ditembus; biarkan kosong (diisi manual).
   Akun hanya `Ada – resmi` bila ditautkan di situs resmi; akun cocok yang tidak ditautkan = `Ada – indikasi`.
5. Perbarui `meta.json`: `lastSuccessfulUpdate` (tanggal run), `updateNote` (ringkas apa yang dicek dan yang gagal diakses),
   `nextScheduledUpdate` (Senin berikutnya 08:00 WIB).
6. Jaga format JSON: `indent=1`, `ensure_ascii=False`, newline di akhir file.
7. `npm run build` harus lolos. Jika gagal, perbaiki atau batalkan perubahan; jangan push build rusak.
8. Commit (`Weekly update YYYY-MM-DD`) dan push. Jika tidak ada temuan baru, tetap perbarui `meta`
   dan ringkasan laporan dengan "tidak ada perubahan terverifikasi".
9. Ringkas hasilnya untuk Adhi dalam Bahasa Indonesia: top movements, harga yang berubah (SKU sama), sumber yang gagal diakses.
