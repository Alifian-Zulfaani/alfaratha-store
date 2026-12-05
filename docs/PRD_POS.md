# PRD — Sistem POS, Inventori, Analitik & CMS Terintegrasi (Alfaratha Store)

## 1. Tujuan & Arsitektur Sistem

Mengintegrasikan Storefront publik (`/`), Portal Login Staff (`/login`), dan Workspace Internal (`/admin/*`) dalam satu aplikasi React 19 + TypeScript + Vite menggunakan `react-router-dom`.

- **Backend Penuh via Supabase:**
  - **Supabase Auth:** Login staff berbasis email/username (`@alfaratha.store`) dan proteksi route (`ProtectedRoute`).
  - **Supabase PostgreSQL + RBAC RLS:** Penyimpanan persisten pada 10 tabel (`products`, `product_variants`, `staff_profiles`, `transactions`, `transaction_items`, `stock_logs`, `package_bundles`, `testimonials`, `faqs`, dan `site_contents`), diamankan dengan **RBAC 3 Role (`Supervisor`, `Admin Gudang`, `Kasir`)** melalui fungsi `private.has_role(...)` & `private.is_staff()` (`SECURITY DEFINER`).
  - **Privilege & Cost Protection:** Hak `SELECT` kolom `cost_price` pada `product_variants` dicabut dari `anon`; trigger `guard_staff_profile_immutable_columns` mencegah self-escalation role/identitas; trigger `guard_variant_sensitive_columns` melarang manipulasi langsung `stock` serta membatasi perubahan `cost_price` hanya untuk `Supervisor`.
  - **PostgreSQL `SECURITY DEFINER` RPCs:** Operasi atomik di server untuk `process_pos_checkout` (checkout + validasi stok + diskon jamaah + `cashier_id` + snapshot `cost_price` & `category`), `void_pos_transaction` (pembatalan faktur khusus `Supervisor` + pengembalian stok & mutasi `retur`), `update_product_with_variant` (update produk + varian atomik, HPP hanya `Supervisor`), `adjust_variant_stock`, `create_product_with_variant`, `add_product_variant`, dan `delete_product_variant` (hapus khusus `Supervisor`).
  - **Supabase Storage (`store-media`):** Bucket publik untuk unggahan gambar produk dan showcase hero langsung dari modal Admin (`storageApi.ts` & `ImagePickerField.tsx`), dengan izin tulis terbatas pada `Supervisor` & `Admin Gudang`.
- **UX Global, Performa & Routing:**
  - `ToastProvider` me-*lazy-load* `ToastViewport` (`framer-motion`) hanya ketika toast aktif pertama kali, menampilkan notifikasi non-blocking di pojok kanan atas.
  - Seluruh 10 modal di storefront maupun admin memakai `useAccessibleModal` (`focus trap`, tombol `Escape`, pemulihan fokus).
  - `RouteErrorBoundary`, `Suspense` lazy routes, dan `RouteSeoManager` (mengatur judul halaman serta `meta[name="robots"] = "noindex, nofollow"` untuk `/login` dan `/admin/*`).
  - `vercel.json` memastikan seluruh rute SPA (`/login`, `/admin/*`) merender `index.html` dengan HTTP `200` saat refresh.

## 2. Alur Autentikasi, RBAC & Layout Admin (`/login` & `AdminLayout.tsx`)

- **Akses Publik (`/`) & Login (`/login`):**
  - Tautan `"Login Staff"` tersedia di Footer storefront menuju `/login`.
  - `LoginPage.tsx` menampilkan badge `"Internal POS & Inventori"`, logo `BrandLogo`, input username/email & kata sandi (`autoComplete`) dengan tombol **Lihat/Sembunyikan Password** (`Eye`/`EyeOff`).
  - Tombol pengisian akun demo dihapus dari build produksi dan hanya muncul di development lokal bila `VITE_ENABLE_DEMO_LOGIN=true` beserta kredensial dev disetel di `.env`.
- **Matriks Hak Akses Role (`src/utils/rbac.ts`):**
  - **`Supervisor`:** Akses penuh ke seluruh modul (`Dashboard`, `Kasir POS`, `Stok & Inventori` termasuk HPP & hapus produk/varian, `Riwayat Transaksi` termasuk estimasi laba & **Void**, `Konten Etalase CMS`, `Profil`). Rute default `/admin`: **`/admin/dashboard`**.
  - **`Admin Gudang`:** Akses `Stok & Inventori` (tambah/edit produk & varian, restock/opname, riwayat mutasi — **tanpa melihat/mengubah HPP & tanpa hapus produk/varian**), `Kasir (POS)`, `Riwayat Transaksi` (tanpa kolom/nominal HPP & tanpa aksi Void), dan `Profil`. Rute default `/admin`: **`/admin/inventory`**.
  - **`Kasir`:** Akses `Kasir (POS)`, `Riwayat Transaksi` (melihat/mencetak struk tanpa HPP/laba & tanpa Void), dan `Profil`. Rute default `/admin`: **`/admin/pos`**.
- **Proteksi & Navigasi Admin (`AdminLayout.tsx`):**
  - `ProtectedRoute` memverifikasi status login dan izin rute berbasis `canRoleAccessPath`; pengguna tanpa izin rute diarahkan ke rute default role-nya.
  - Sidebar gelap (`#18221E` / header `#0F1714`) dengan mode *collapse/expand* desktop dan drawer mobile otomatis menyaring item navigasi sesuai role petugas aktif, menampilkan badge jumlah SKU stok menipis pada menu Inventori, dropdown profil, tombol `"Lihat Etalase Toko"`, serta dialog konfirmasi keluar.

## 3. Modul Dashboard Analitik (`/admin/dashboard` — `DashboardPage.tsx`, Khusus `Supervisor`)

1. **Filter Rentang Waktu Berbasis WIB (UTC+7):** 5 opsi periode yaitu `Hari Ini`, `7 Hari`, `30 Hari`, `Bulan Ini`, dan `Semua` (`financeAnalytics.ts`).
2. **KPI Keuangan & Penyusutan (Mengecualikan Transaksi `voided`):**
   - **Penjualan Bersih (Omzet)** beserta jumlah faktur aktif, total diskon jamaah, dan rata-rata transaksi.
   - **Keuntungan Kotor** berdasarkan snapshot HPP (`transaction_items.cost_price`) dan persentase margin.
   - **Kerugian Penyusutan Stok** (total nominal `cost_price * |delta|` dari mutasi `rusak` dan `koreksi` negatif memakai snapshot HPP pada `stock_logs`).
   - **Laba Bersih Barang** (Keuntungan Kotor dikurangi Kerugian Penyusutan Stok).
3. **Visualisasi & Ringkasan Toko:**
   - Grafik tren harian/bulanan dan donut kategori + metode bayar dimuat secara *lazy* via `DashboardCharts.tsx` (**Recharts**), memanfaatkan snapshot `category` historis pada `transaction_items`.
   - Tabel `Top 5 Produk Margin Tertinggi` (responsif di `375px` tanpa overflow).
   - Kartu **`Ringkasan Nilai Stok Saat Ini`** (nilai modal stok & potensi jual retail) beserta daftar perhatian stok menipis/habis dan produk mendekati kadaluarsa (`<= 90 hari`, label kontras `#6F5330` di `#F5EFE6`).

## 4. Modul Kasir / POS (`/admin/pos` — `PosTerminalPage.tsx`)

1. **Katalog Kasir Real-Time:** Mengambil sumber produk & varian yang sama persis dengan Landing Page (perubahan stok langsung tersinkron ke etalase publik), dilengkapi pencarian cepat (shortcut `F2` dan `/`), filter kategori, badge **`Grosir Tetap`** untuk varian `is_grosir_fixed`, dan indikator warna stok menipis (`#6F5330`).
2. **Keranjang, Draft Lokal & Mode Harga (`src/utils/pricing.ts`):**
   - **Persistensi Draft:** Isi keranjang, mode harga, identitas pelanggan, catatan, dan metode bayar disimpan otomatis di `sessionStorage` berdasarkan ID kasir (`alfaratha_pos_draft_v1:<userId>`) agar aman dari refresh halaman tak disengaja.
   - Tambah item, tombol `-`/`+`, maupun **input angka kuantitas manual langsung** dengan validasi tidak melebihi stok tersedia.
   - **Mode Harga Eceran vs Paket Jamaah:** Diskon otomatis **flat `-20%`** hanya berlaku bila mode **`Paket Jamaah`** dipilih dan total unit item reguler (`!isGrosirFixed`) mencapai **`≥ 20` unit**. Varian bertarif grosir tetap (`is_grosir_fixed = true`, mis. kartonan atau paket 20 dus) dihitung dengan harga tetapnya tanpa diskon ganda.
3. **Metode Pembayaran & Checkout Atomik:**
   - Pilihan metode: `Tunai / Cash` (dilengkapi quick-cash & kalkulasi kembalian otomatis), `QRIS`, `Transfer Bank`, dan `Debit EDC`.
   - Input nama pelanggan/rombongan, **nomor HP / WhatsApp pelanggan** (opsional, untuk kirim struk langsung via WA), serta catatan transaksi.
   - Shortcut **`F9`** untuk memproses checkout hanya aktif ketika keranjang terisi & modal konfirmasi tidak sedang terbuka.
   - Checkout menyimpan faktur dengan format **`INV-YYMMDD-XXXXX`** secara atomik via `process_pos_checkout`, memotong stok, mencatat `stock_logs`, membersihkan draft keranjang, memberi notifikasi toast, dan menampilkan `ReceiptModal`.
4. **Struk Digital & Cetak (`ReceiptModal.tsx`):** Mendukung `window.print()` (area `#receipt-print-root` maks lebar termal `82mm`) dengan logo toko serta tombol kirim ringkasan struk ke WhatsApp pelanggan (otomatis mengarah ke nomor WA pelanggan jika diisi).

## 5. Modul Stok & Inventori (`/admin/inventory` — `InventoryPage.tsx`, `Supervisor` & `Admin Gudang`)

- **Penyederhanaan Operasional 1 Toko & Perlindungan HPP:**
  - Filter lokasi, kolom tabel *"Lokasi Gudang"*, kolom Excel *"Lokasi Simpan"*, serta pilihan `"Lokasi Penyimpanan"` di modal form produk disederhanakan dari UI agar ringkas untuk operasional 1 toko (`ProductFormModal` mengisi `'Etalase Toko'` atau mempertahankan nilai sebelumnya).
  - Seluruh angka **Harga Modal (HPP)**, KPI **Estimasi Nilai Modal & Jual**, dan tombol/modal **Hapus Produk atau Varian** disembunyikan dari `Admin Gudang` dan hanya tampil bagi `Supervisor`.
- **Tab Daftar Stok:**
  - KPI total SKU, total unit, stok menipis/habis, serta nilai aset stok (khusus `Supervisor`).
  - Pencarian SKU/nama/kemasan, filter kategori, dan tab status (`Semua`, `Stok Aman`, `Menipis`, `Habis`), dengan penandaan kadaluarsa & sisa hari berbasis tanggal **WIB**.
  - CRUD produk & varian via `ProductFormModal` (termasuk checkbox **`Tarif Grosir / Kartonan Tetap` (`isGrosirFixed`)**; mode edit mengeksekusi RPC `update_product_with_variant`).
  - Penyesuaian stok cepat (`Restock Supplier Masuk`, `Retur Pelanggan`, `Stok Rusak / Kadaluarsa`, `Retur ke Supplier`, `Koreksi Opname`) melalui `StockAdjustmentModal` dengan catatan wajib dan proyeksi stok akhir.
  - Hapus aman (khusus `Supervisor`) via `DeleteInventoryModal` + `TablePagination`.
  - **Ekspor Excel (`.xlsx`):** `exportInventoryToExcel()` menggunakan `exceljs` dengan tanggal berformat sel `Date` **WIB** dan opsi `includeFinancials` (kolom HPP & valuasi modal hanya disertakan jika `Supervisor`).
- **Tab Riwayat Mutasi Stok (`?tab=mutasi` — `StockMutationsView.tsx`):**
  - Mencatat seluruh pergerakan stok otomatis dari penjualan/pembatalan kasir maupun penyesuaian stok manual, lengkap dengan tab tipe mutasi (`Semua`, `Penjualan POS`, `Restock Masuk`, `Stok Rusak`, **`Retur / Void`**, `Koreksi Opname`), filter petugas, periode, pencarian no. faktur/SKU, serta ekspor Excel (`exportMutationsToExcel()`, kolom HPP/Kerugian hanya untuk `Supervisor`).

## 6. Riwayat Transaksi (`/admin/transactions` — `TransactionsPage.tsx`)

- Tabel daftar faktur penjualan (`No. Faktur INV-...`, badge **`VOID`** untuk yang dibatalkan, waktu **WIB**, kasir, pelanggan + no. HP, ringkasan item, metode bayar, total tagihan, serta sublabel estimasi **`Laba`** khusus `Supervisor`).
- Filter pencarian nomor faktur/nama/no. HP pelanggan/kasir, filter metode pembayaran, dan **filter status faktur** (`Semua`, `Selesai`, `Void`).
- Modal lihat ulang/cetak/kirim struk (`ReceiptModal` beserta informasi pembatalan bila `voided`) dan tombol **Void Faktur (`VoidTransactionModal`, khusus `Supervisor`)** yang mewajibkan alasan pembatalan, memanggil `void_pos_transaction`, serta mengembalikan stok otomatis.
- Pagination (`TablePagination`) & ekspor Excel 2 sheet (`exportTransactionsToExcel()` dengan format `Date` WIB serta kolom HPP/Laba/Margin hanya untuk `Supervisor`).

## 7. Konten Etalase / CMS (`/admin/cms` — `ContentCmsPage.tsx`, Khusus `Supervisor`) & Profil (`/admin/profile`)

- **Konten Etalase (`/admin/cms`):** Terdiri dari 6 tab pengelolaan konten Landing Page secara real-time dengan proteksi perubahan belum disimpan (*beforeunload* + dialog konfirmasi saat berpindah tab di tab form):
  1. `Paket Oleh-Oleh` (`PackageBundleModal.tsx` — edit harga satuan/jamaah, min. unit grosir, isian dus, bonus, `targetAudience` *"Cocok Untuk"*, badge favorit, aktif/nonaktif, urutan).
  2. `Testimoni` (`TestimonialModal.tsx` — nama, peran, kota, rating, isi ulasan, badge `purchasedProduct`, status tayang, urutan).
  3. `FAQ` (`FaqModal.tsx` — pertanyaan, jawaban, tag kategori `badge`, status tayang, urutan).
  4. `Hero & Keunggulan` (`HeroAndStrengthsEditor` di `SiteSectionsEditor.tsx` — termasuk tombol **`Tarik Data Katalog`** untuk menyinkronkan foto, lokasi, rating, deskripsi, dan harga Hero Showcase langsung dari produk katalog, upload foto via `ImagePickerField`, 4 Kartu Metrik Kepercayaan, dan 4 Kartu Bento Keunggulan).
  5. `Alur & Header` (`StepsAndCtaEditor` di `SiteSectionsEditor.tsx` — 3 langkah pemesanan, Final CTA + 3 poin jaminan + teks kartu peta, serta judul & subjudul section katalog/paket/testimoni/FAQ).
  6. `Toko & Kontak` (`GeneralContactEditor` di `SiteSectionsEditor.tsx` — nama toko, email toko, nomor & format WhatsApp, jam operasional, tooltip WA, tagline, link & embed Google Maps, badge kepercayaan footer, hak cipta, dan catatan penyimpanan footer).
- **Profil Akun Staff (`/admin/profile` — `ProfilePage.tsx`):** Pengelolaan `Nama Tampilan Staff` dan `Nama Toko` (`staff_profiles.branch`) — sementara kolom `username`, `email`, dan `role` dikunci *read-only* baik di UI maupun trigger database — dilengkapi statistik jumlah & omzet faktur aktif petugas.
