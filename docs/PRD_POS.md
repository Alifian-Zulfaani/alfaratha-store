# PRD — Sistem POS, Inventori & CMS Terintegrasi (Alfaratha Store)

## 1. Tujuan & Arsitektur Sistem

Mengintegrasikan Storefront publik (`/`), Portal Login Staff (`/login`), dan Workspace Internal (`/admin/*`) dalam satu aplikasi React 19 + TypeScript + Vite menggunakan `react-router-dom`.

- **Backend Penuh via Supabase:**
  - **Supabase Auth:** Login staff berbasis email/username (`@alfaratha.store`) dan proteksi route (`ProtectedRoute`).
  - **Supabase PostgreSQL + RLS:** Penyimpanan persisten pada tabel `products`, `product_variants`, `staff_profiles`, `transactions`, `transaction_items`, `stock_logs`, `package_bundles`, `testimonials`, `faqs`, dan `site_contents`, diamankan dengan Row Level Security (`private.is_staff()`).
  - **PostgreSQL RPCs:** Operasi atomik untuk `create_product_with_variant`, `add_product_variant`, `delete_product_variant`, checkout kasir (`transactions` + decrement stok + snapshot harga modal/HPP `cost_price` + `stock_logs`), dan penyesuaian stok manual.
  - **Supabase Storage (`store-media`):** Bucket publik untuk unggahan gambar produk dan showcase hero langsung dari modal Admin (`storageApi.ts` & `ImagePickerField.tsx`).
- **UX Global & Routing:**
  - `ToastProvider` & `ToastViewport` (`src/context/ToastContext.tsx`, `src/components/ui/ToastViewport.tsx`) menampilkan notifikasi non-blocking di pojok kanan atas untuk setiap aksi sukses, error, maupun peringatan.
  - `RouteErrorBoundary` & `Suspense` lazy loading menjaga halaman publik ringan dan stabil.
  - `vercel.json` memastikan seluruh rute SPA (`/login`, `/admin/*`) merender `index.html` dengan HTTP `200` saat refresh.

## 2. Alur Autentikasi & Layout Admin (`/login` & `AdminLayout.tsx`)

- **Akses Publik (`/`) & Login (`/login`):**
  - Tautan `"Login Staff"` tersedia di Footer storefront menuju `/login`.
  - `LoginPage.tsx` menampilkan badge `"Internal POS & Inventori"`, logo `BrandLogo`, input username/email & kata sandi (`autoComplete`), serta tombol `"Isi Akun Demo"` (`kasir@alfaratha.store`) untuk pengujian cepat.
- **Proteksi & Navigasi Admin (`AdminLayout.tsx`):**
  - User yang belum terautentikasi otomatis diarahkan ke `/login` oleh `ProtectedRoute`.
  - `/admin` otomatis mengarah ke `/admin/dashboard`.
  - Sidebar gelap (`#18221E` / header `#0F1714`) dengan mode *collapse/expand* desktop dan drawer mobile memuat menu: `Dashboard`, `Kasir (POS)`, `Stok & Inventori` (disertai badge jumlah SKU stok menipis), `Riwayat Transaksi`, `Konten Etalase`, dropdown profil ke `/admin/profile`, tombol `"Lihat Etalase Toko"`, serta dialog konfirmasi keluar.

## 3. Modul Dashboard Analitik (`/admin/dashboard` — `DashboardPage.tsx`)

1. **Filter Rentang Waktu:** `Hari Ini`, `7 Hari Terakhir`, `30 Hari Terakhir`, dan `Semua Waktu`.
2. **KPI Keuangan & Penyusutan (`src/utils/financeAnalytics.ts`):**
   - **Penjualan Bersih (Omzet)** beserta jumlah faktur, diskon jamaah, dan rata-rata transaksi.
   - **Keuntungan Kotor** berdasarkan snapshot HPP (`cost_price` saat transaksi terjadi) dan persentase margin.
   - **Kerugian Penyusutan Stok** (total nominal HPP dari stok rusak dan koreksi opname minus).
   - **Laba Bersih Barang** (Keuntungan Kotor dikurangi Kerugian Penyusutan Stok).
3. **Visualisasi & Ringkasan Toko:**
   - Grafik tren harian/bulanan Omzet, Modal (HPP), Laba Kotor, Kerugian, serta komposisi metode bayar via **Recharts** (`DashboardCharts.tsx`).
   - Tabel `Top 5 Produk Margin Tertinggi` (responsif di `375px` tanpa overflow).
   - Kartu **`Ringkasan Nilai Stok Saat Ini`** (nilai modal stok & potensi jual retail) beserta daftar perhatian stok menipis/habis dan produk mendekati kadaluarsa (`<= 90 hari`).

## 4. Modul Kasir / POS (`/admin/pos` — `PosTerminalPage.tsx`)

1. **Katalog Kasir Real-Time:** Mengambil sumber produk & varian yang sama persis dengan Landing Page (perubahan stok langsung tersinkron ke etalase publik), lengkap dengan pencarian cepat (termasuk shortcut `/`) dan filter kategori.
2. **Keranjang & Mode Harga:**
   - Tambah item, ubah jumlah (`+` / `-`), dan validasi stok agar pembelian tidak melebihi stok tersedia.
   - Toggle mode harga: **Eceran / Retail** vs **Paket Jamaah** (diskon otomatis min. 20 unit).
3. **Metode Pembayaran & Checkout Atomik:**
   - Pilihan metode: `Tunai / Cash` (dilengkapi quick-cash & kalkulasi kembalian otomatis), `QRIS`, `Transfer Bank`, dan `Debit EDC`.
   - Input nama pelanggan/rombongan & catatan opsional.
   - Checkout menyimpan faktur secara atomik di Supabase, memotong stok, mencatat `stock_logs`, memberi notifikasi toast, dan menampilkan `ReceiptModal`.
4. **Struk Digital & Cetak (`ReceiptModal.tsx`):** Mendukung `window.print()` (area `#receipt-print-root` maks lebar termal `82mm`) dengan logo toko serta tombol kirim ringkasan struk ke WhatsApp pelanggan.

## 5. Modul Stok & Inventori (`/admin/inventory` — `InventoryPage.tsx`)

- **Penyederhanaan Operasional 1 Toko:**
  - Filter lokasi, kolom tabel *"Lokasi Gudang"*, kolom Excel *"Lokasi Simpan"*, serta pilihan `"Lokasi Penyimpanan"` di modal form produk **dihapus dari UI** agar antarmuka ringkas sesuai operasional 1 toko.
  - Secara internal `ProductFormModal` tetap mengisi `'Etalase Toko'` (atau mempertahankan nilai sebelumnya saat edit) ke `storeApi.ts` agar tetap kompatibel dengan constraint database dan RPC Supabase yang sudah ada.
- **Tab Daftar Stok:**
  - KPI total SKU, total unit, stok menipis/habis, dan estimasi nilai aset modal/jual.
  - Pencarian SKU/nama/kemasan, filter kategori, dan tab status (`Semua`, `Stok Aman`, `Menipis`, `Habis`).
  - CRUD produk & varian via `ProductFormModal` (`Nama Produk`, `Kategori`, `Asal / Origin`, `Badge Kartu Etalase`, foto via `ImagePickerField` upload/preset/URL, deskripsi, kemasan, SKU, harga modal, harga jual, tanggal kadaluarsa, stok awal, min. stok).
  - Penyesuaian stok cepat (`Restock Supplier Masuk`, `Retur Pelanggan`, `Stok Rusak / Kadaluarsa`, `Retur ke Supplier`, `Koreksi Opname`) melalui `StockAdjustmentModal` dengan catatan wajib dan proyeksi stok akhir.
  - Hapus aman via `DeleteInventoryModal` + `TablePagination`.
  - **Ekspor Excel (`.xlsx`):** `exportInventoryToExcel()` menggunakan `exceljs` untuk mengunduh laporan stok & nilai modal terformat.
- **Tab Riwayat Mutasi Stok (`?tab=mutasi` — `StockMutationsView.tsx`):**
  - Mencatat seluruh pergerakan stok otomatis dari kasir (`penjualan`) maupun penyesuaian stok manual, lengkap dengan filter petugas, tipe mutasi, periode, pencarian no. faktur/SKU, serta ekspor Excel (`exportMutationsToExcel()`).

## 6. Riwayat Transaksi (`/admin/transactions` — `TransactionsPage.tsx`)

- Tabel daftar faktur penjualan (`No. Faktur`, waktu, kasir, pelanggan, ringkasan item, metode bayar, total tagihan, estimasi laba).
- Filter pencarian nomor faktur/pelanggan/kasir, filter metode pembayaran, modal lihat ulang/cetak/kirim struk (`ReceiptModal`), pagination, serta ekspor Excel (`exportTransactionsToExcel()`).

## 7. Konten Etalase / CMS (`/admin/cms` — `ContentCmsPage.tsx`) & Profil (`/admin/profile`)

- **Konten Etalase (`/admin/cms`):** Terdiri dari 6 tab pengelolaan konten Landing Page secara real-time tanpa edit kode:
  1. `Paket Oleh-Oleh` (`PackageBundleModal.tsx` — edit harga satuan/jamaah, isian dus, bonus, badge favorit, aktif/nonaktif, urutan).
  2. `Testimoni` (`TestimonialModal.tsx` — nama, peran, kota, rating, isi ulasan, catatan produk, status tayang, urutan).
  3. `FAQ` (`FaqModal.tsx` — pertanyaan, jawaban, tag kategori, status tayang, urutan).
  4. `Hero & Keunggulan` (`HeroAndStrengthsEditor` di `SiteSectionsEditor.tsx` — termasuk upload foto showcase via `ImagePickerField`, rating/ulasan & deskripsi showcase, 4 Kartu Metrik Kepercayaan, dan 4 Kartu Bento Keunggulan).
  5. `Alur & Header` (`StepsAndCtaEditor` di `SiteSectionsEditor.tsx` — 3 langkah pemesanan, Final CTA + 3 poin jaminan + teks kartu peta, serta judul & subjudul section katalog/paket/testimoni/FAQ).
  6. `Toko & Kontak` (`GeneralContactEditor` di `SiteSectionsEditor.tsx` — nama toko, email toko, nomor & format WhatsApp, jam operasional, tooltip WA, tagline, link Google Maps, badge kepercayaan footer, hak cipta, dan catatan penyimpanan footer).
- **Profil Akun Staff (`/admin/profile` — `ProfilePage.tsx`):** Pengelolaan `Nama Tampilan Staff` dan `Nama Toko` (`staff_profiles.branch`) serta informasi email/peran akun aktif.
