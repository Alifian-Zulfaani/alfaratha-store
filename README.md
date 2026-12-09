# Alfaratha Store — E-Catalog, POS Kasir, Inventori, Analitik & CMS Terintegrasi Supabase

Aplikasi web terpadu untuk toko kurma pilihan dan oleh-oleh Haji/Umroh **Alfaratha Store**. Menggabungkan **Landing Page / Katalog Publik** dengan **Workspace Internal Staff (Dashboard Keuangan, POS Kasir, Manajemen Stok Multi-Varian & Mutasi, Riwayat Transaksi + Void, dan CMS Konten Etalase)** dalam satu aplikasi React + TypeScript yang terhubung *realtime* ke PostgreSQL & Storage **Supabase**.

---

## Ringkasan Fitur Utama

### 1. Etalase Publik (`/`)
- **Hero & Showcase Live:** Hero editorial dengan kartu sorotan utama yang menyinkronkan status stok secara *realtime* dari inventori (`STOK SEGAR`, `SISA X UNIT`, atau `STOK HABIS`).
- **Katalog Produk Multi-Varian, Pencarian & Detail Modal:** Pencarian instan, filter kategori retail, pengurutan (*Urutan Pilihan Toko*, *Harga Termurah*, *Harga Termahal*, *Rating Tertinggi*), tampilan awal 12 produk pilihan beserta tombol *Tampilkan Semua* agar render ringan, empty state + reset filter, modal detail lengkap (`ProductDetailModal` *lazy-loaded*), serta order langsung ke **WhatsApp**.
- **Paket Oleh-Oleh Haji & Umroh:** Toggle perbandingan harga satuan vs Paket Jamaah (membaca `minBulkUnits` & persentase hemat secara dinamis, default `≥ 20 dus`), deskripsi target audiens (`targetAudience`), dan batas tampil aman **3 kartu aktif** agar grid 3 kolom tetap sejajar.
- **Konten Dinamis Berbasis CMS:** Seluruh teks Hero (beserta gambar showcase dari Supabase Storage), 4 Metrik Kepercayaan, 4 Bento Keunggulan, 3 Langkah Pemesanan, 2 Testimoni teratas (disertai badge `purchasedProduct`), 4 FAQ teratas (disertai `faq.badge`), CTA + Peta Google Maps *on-demand*, hingga nomor WhatsApp tujuan ditarik langsung dari Supabase (dengan banner fallback jika gagal sinkron).

### 2. Workspace Admin & Kasir (`/admin/*`, diproteksi Login Staff & RBAC)
Aplikasi membedakan hak akses ke dalam 3 peran (**`Supervisor`**, **`Admin Gudang`**, dan **`Kasir`**) terpusat di `src/utils/rbac.ts` dan database RLS:
- **Dashboard Keuangan & Operasional (`/admin/dashboard` — Khusus `Supervisor`):**
  - Filter periode kalender berbasis **WIB (UTC+7)**: `Hari Ini`, `7 Hari`, `30 Hari`, `Bulan Ini`, dan `Semua`.
  - 4 KPI inti: **Omzet Penjualan Bersih** (mengecualikan transaksi berstatus `voided`), **Keuntungan Kotor & Margin (%)** berbasis snapshot HPP (`cost_price`), **Kerugian Penyusutan Stok** (dari mutasi `rusak` & `koreksi` negatif berbasis snapshot HPP), dan **Laba Bersih Barang**.
  - Grafik interaktif **Recharts** (*lazy-loaded* lewat `DashboardCharts.tsx`), **Top 5 Produk Margin Tertinggi**, valuasi aset gudang, serta peringatan **Stok Menipis** dan **Kadaluarsa (`≤ 90 hari`)**.
- **Kasir / POS Terminal (`/admin/pos` — Semua Role Staff):**
  - Keranjang transaksi cepat dengan **draft otomatis di `sessionStorage`** per kasir, input kuantitas angka manual maupun `+` / `-`, nomor WhatsApp pelanggan opsional, serta shortcut keyboard `F2` / `/` (cari) dan `F9` (checkout, nonaktif saat keranjang kosong).
  - Mode harga **Eceran** vs **Paket Jamaah**: diskon otomatis **flat `-20%`** hanya untuk item reguler (`!isGrosirFixed`) ketika total unit *eligible* `≥ 20`. Item bertarif grosir tetap (`is_grosir_fixed = true`, seperti paket 20 dus/kartonan) tidak mendapat diskon ganda.
  - Pembayaran `Cash / QRIS / Transfer / EDC` serta cetak struk termal (`≤ 82mm`) atau kirim struk digital WhatsApp.
- **Stok & Inventori (`/admin/inventory` — `Supervisor` & `Admin Gudang`):**
  - **Manajemen Multi-Varian Penuh:** Tambah produk baru beserta SKU awal, tambah varian kemasan baru pada produk yang sudah ada, edit detail produk/varian (termasuk flag `is_grosir_fixed`), serta hapus varian/produk (**hapus hanya untuk `Supervisor`**). Informasi HPP (`cost_price`) & valuasi aset modal disembunyikan dari `Admin Gudang` dan `Kasir`.
  - **Monitoring & Audit:** Filter kategori dan status stok, highlight kadaluarsa berbasis WIB, penyesuaian stok (`restock`, `rusak`, `retur`, `koreksi`), tab **Riwayat Mutasi (`?tab=mutasi`)**, upload foto terkompresi WebP ke **Supabase Storage (`store-media`)**, dan **Export Excel (`.xlsx`)** dengan tanggal WIB asli (`Date` cell).
- **Riwayat Transaksi (`/admin/transactions` — Semua Role Staff):**
  - Pencarian faktur (`INV-YYMMDD-XXXXX`), nama/WA pelanggan, atau kasir; filter metode bayar dan status transaksi (`Semua`, `Selesai`, `Void`); pratinjau ulang & cetak struk; estimasi **`Laba`** dan aksi **Batalkan / Void Transaksi** (`void_pos_transaction`, **khusus `Supervisor`** dengan alasan wajib dan pengembalian stok atomik); serta **Export Excel Penjualan (`.xlsx`)** 2 sheet (*Rekap Transaksi* & *Detail Item Terjual*, kolom finansial HPP/Laba hanya diekspor untuk Supervisor).
- **Konten Etalase CMS (`/admin/cms` — Khusus `Supervisor`):**
  - 6 tab manajemen konten publik (*Paket Oleh-Oleh*, *Testimoni*, *FAQ*, *Hero & Keunggulan*, *Alur & Header*, *Toko & Kontak*) dilengkapi fitur **Tarik Data Katalog** untuk sinkronisasi Hero Showcase, validasi panjang teks, upload foto ke Supabase Storage, dan proteksi perubahan belum disimpan (*beforeunload* + konfirmasi pindah tab).
- **Profil Staff (`/admin/profile` — Semua Role Staff):**
  - Pembaruan nama tampilan & cabang petugas aktif (kolom `email`, `username`, dan `role` dikunci read-only di UI & trigger database) serta statistik faktur aktif petugas.

---

## Tech Stack

| Layer | Teknologi | Keterangan |
| :--- | :--- | :--- |
| **Frontend** | React `^19.0.0`, TypeScript `^5.7.3` | Strict typing terpusat di `src/types/index.ts` |
| **Bundler** | Vite `^6.2.0` | Route lazy-loading, code-splitting (`ToastViewport`, `DashboardCharts`), inline CSS build |
| **Routing & SEO** | React Router DOM `^7.18.7` | Public routes (`/`), guarded routes (`/admin/*`), `RouteSeoManager` (`noindex` admin), PWA manifest |
| **Styling & UI** | Tailwind CSS `^3.4.17`, Lucide React, Framer Motion | Desain *Calm Organic Modernism* responsif (`375px`, `768px`, `1440px`), *lazy-loaded toast animations* |
| **Charts & Export** | Recharts `^3.11.3`, ExcelJS `^4.4.0` | Grafik analitik dashboard & export workbook `.xlsx` berformat tanggal WIB |
| **Backend & DB** | Supabase (`@supabase/supabase-js` `2.119.2`) | PostgreSQL, PostgREST API, Auth, RBAC RLS, PL/pgSQL `SECURITY DEFINER` RPC, Realtime, Storage (`store-media`) |

---

## Cara Kerja Sistem (Arsitektur Inti)

```mermaid
flowchart LR
    UI["Landing Page & Admin UI"] <--> CTX["StoreContext (React State)"]
    CTX -->|SELECT Batch & RPC| API["staffApi / inventoryApi / transactionsApi / cmsApi / storageApi"]
    API -->|HTTPS + JWT / RPC / Storage| SB["Supabase PostgreSQL + RBAC RLS + store-media"]
    SB -->|WebSocket postgres_changes| CTX
```

### 1. Manajemen State & Fetch Paginasi Batch
- **Penyimpanan Data:** Seluruh data katalog, CMS, transaksi, dan mutasi stok disimpan di **React Context State (`StoreContext`)** — tidak disimpan sebagai cache basi di `localStorage`. `localStorage` hanya menyimpan sesi Supabase Auth, sedangkan `sessionStorage` dipakai sementara di POS kasir untuk draft keranjang dan di landing page untuk status penutupan pill bantuan WA.
- **Initial Load:** UI langsung merender data fallback bersih (`buildOptimisticProducts` di `src/utils/optimisticCatalog.ts` & `cmsDefaults.ts`) sambil memuat data Supabase secara paralel (`refreshProducts()` dan `refreshCmsContent()`). Jika gagal memuat dari database, katalog menampilkan banner pemberitahuan non-mengganggu agar pengguna tahu data sedang memakai katalog bawaan.
- **Paginasi Batch:** Helper `fetchAllPaginated()` & `fetchAllSupabaseRange()` di `src/services/supabasePagination.ts` mengambil data dalam batch `1000` baris dengan pengurutan deterministik serta deduplikasi ID untuk endpoint publik (`publicApi.ts`) maupun terautentikasi (`inventoryApi.ts`, `transactionsApi.ts`). Data internal (`transactions`, `stock_logs`) hanya diambil bila sesi staff terautentikasi.

### 2. Sinkronisasi Realtime & Upload Media Storage
- `StoreContext` mendelegasikan WebSocket `alfaratha-realtime-sync` (`postgres_changes`, debounce `280 ms`) ke hook `useStoreRealtime` untuk memantau perubahan pada tabel katalog, CMS, transaksi, dan mutasi stok.
- **Upload Media (`store-media`):** `src/services/storageApi.ts` bersama `ImagePickerField` mengonversi dan mengecilkan gambar (JPG/PNG/WebP) di browser ke format WebP (`≤ 1200px`, kualitas `0.85`) sebelum diunggah ke bucket `store-media` (maks `5 MB`, akses tulis hanya `Supervisor` & `Admin Gudang`).

### 3. Keamanan (Supabase Auth, RBAC & Column/Trigger Lockdown)
- Staff login menggunakan email atau username (dipetakan ke `@alfaratha.store` oleh `resolveStaffEmail()`) via `supabase.auth.signInWithPassword`.
- Seluruh 10 tabel dan bucket `store-media` dilindungi **RLS** menggunakan `private.has_role(allowed_roles text[])` dan `private.is_staff()` (`SECURITY DEFINER`):
  - **Publik (`anon`):** Hanya dapat `SELECT` katalog produk & CMS. Akses kolom sensitif `cost_price` pada `product_variants` dicabut total dari `anon` (grant kolom eksplisit); tabel `transactions`, `transaction_items`, `stock_logs`, dan `staff_profiles` tertutup total bagi `anon`.
  - **Proteksi Anti-Eskalasi & Integritas:** Trigger `guard_staff_profile_immutable_columns` mencegah perubahan kolom `id`, `username`, `email`, maupun `role` lewat aplikasi; trigger `guard_variant_sensitive_columns` mencegah perubahan langsung `stock` serta membatasi perubahan `cost_price` hanya untuk `Supervisor`. Penulisan langsung ke `transactions`, `transaction_items`, dan `stock_logs` dari client ditutup seluruhnya.

### 4. Operasi Kritis Atomik via PL/pgSQL RPC (`SECURITY DEFINER`)
Seluruh mutasi POS dan inventori berjalan atomik di server melalui fungsi `SECURITY DEFINER` dengan validasi role internal (`auth.uid()`):
- `process_pos_checkout` (`Kasir`, `Admin Gudang`, `Supervisor`): Mengunci varian dengan `FOR UPDATE OF pv`, memvalidasi stok & metode bayar, menghitung diskon `-20%` khusus item `!is_grosir_fixed` jika unit *eligible* `≥ 20`, membuat nomor faktur **`INV-YYMMDD-XXXXX`**, menyimpan `cashier_id` dan **snapshot `cost_price` + `category`** di `transaction_items` & `stock_logs`, lalu memotong stok.
- `void_pos_transaction` (**Khusus `Supervisor`**): Membatalkan faktur secara atomik (`status = 'voided'`), mencatat metadata pembatalan & alasan wajib, mengembalikan stok seluruh item faktur, dan menulis log `stock_logs` bertipe `retur`.
- `update_product_with_variant` (`Admin Gudang`, `Supervisor`): Memperbarui induk produk & detail varian dalam satu transaksi atomik; pembaruan `cost_price` hanya dieksekusi jika pemanggil ber-role `Supervisor`.
- `adjust_variant_stock`, `create_product_with_variant`, `add_product_variant` (`Admin Gudang`, `Supervisor`): Penyesuaian stok dengan validasi anti-negatif, pembuatan produk/varian baru, serta pencatatan snapshot `cost_price` + `category` di `stock_logs`.
- `delete_product_variant` (**Khusus `Supervisor`**): Menghapus varian secara aman sambil menjaga minimal 1 varian aktif per produk induk.

### 5. Optimasi Build & Aksesibilitas
- **Initial Load Ringan Tanpa Client Auth Penuh:** Pengunjung publik (`/`) hanya mengunduh `publicApi.ts` (~`3 KB` berbasis `fetch` REST read-only), tidak memuat SDK penuh `@supabase/supabase-js` (`GoTrueClient`/`RealtimeClient`) ke bundle awal utama. Modul auth & realtime dimuat dinamis hanya bila terdapat sesi login tersimpan, saat membuka `/login` atau `/admin/*`, maupun setelah idle (`12 detik`).
- **Preload LCP & Optimasi Bundle:** Gambar hero `/images/ajwa.webp` dipreload dari `index.html` (`fetchpriority="high"`), `vite.config.ts` menyematkan `<link rel="preconnect">` ke host Supabase dari `.env`, logo `public/logo-mark.webp` dioptimalkan ke `96×96` WebP, dan section katalog di-mount pasca-paint Frame 1 (`requestAnimationFrame`) + section bawah dimuat bertahap (`scroll`/`touchstart`/`keydown`/`#hash` atau fallback `10 detik`).
- **Aksesibilitas Modal:** Seluruh 10 modal menggunakan hook `useAccessibleModal` (focus trap, tombol `Escape`, serta pemulihan fokus ke elemen pemicu saat ditutup).
- **SEO & PWA Metadata:** `RouteSeoManager` mengatur `document.title` per rute serta `meta[name="robots"]` menjadi `noindex, nofollow` di `/login` dan `/admin/*`, dilengkapi `public/manifest.webmanifest`, `public/robots.txt`, dan `public/sitemap.xml`.

---

## Rute & Skema Database

### Rute Aplikasi (`src/App.tsx`)
| Path | Akses | Halaman |
| :--- | :--- | :--- |
| `/` | Publik | Landing Page & Katalog Produk |
| `/login` | Publik (`noindex`) | Portal Login Staff |
| `/admin` | Staff (Terautentikasi) | Auto-redirect sesuai role (`Supervisor → dashboard`, `Admin Gudang → inventory`, `Kasir → pos`) |
| `/admin/dashboard` | `Supervisor` | Dashboard Keuangan, Grafik & Peringatan Stok |
| `/admin/pos` | `Kasir`, `Admin Gudang`, `Supervisor` | Terminal Kasir POS |
| `/admin/inventory` | `Admin Gudang`, `Supervisor` | Manajemen Stok, Multi-Varian SKU & Riwayat Mutasi |
| `/admin/transactions` | `Kasir`, `Admin Gudang`, `Supervisor` | Riwayat Transaksi, Struk, Void (Supervisor) & Export Excel |
| `/admin/cms` | `Supervisor` | CMS Konten Etalase Publik |
| `/admin/profile` | `Kasir`, `Admin Gudang`, `Supervisor` | Profil Akun Staff |

### Tabel Database & Migrasi (`supabase/migrations/`) — 7 File
| Ruang Lingkup | File Migrasi | Fungsi |
| :--- | :--- | :--- |
| `products`, `product_variants`, `staff_profiles`, `transactions`, `transaction_items`, `stock_logs` | `20261126000001_initial_schema.sql` | Skema awal katalog, staf, transaksi POS, mutasi stok, RLS, & realtime |
| `package_bundles`, `testimonials`, `faqs`, `site_contents` | `20261127000001_cms_tables.sql` | Data dinamis seluruh section Landing Page dari CMS |
| `storage.buckets` (`store-media`) | `20261128000001_storage_media.sql` | Bucket publik penyimpanan foto produk & showcase Hero |
| Snapshot HPP Transaksi | `20261129000001_transaction_cost_snapshot.sql` | Kolom `cost_price` pada `transaction_items` & snapshot saat checkout |
| Manajemen Multi-Varian | `20261130000001_variant_management_rpcs.sql` | RPC atomik `add_product_variant` dan `delete_product_variant` |
| **RBAC, Privilege Lockdown & Diskon Jamaah** | `20261204000001_priority1_security_rbac_pos.sql` | `private.has_role()`, kolom `is_grosir_fixed`, penguncian `cost_price` dari `anon`, trigger anti-eskalasi, RLS & RPC `SECURITY DEFINER` |
| **Integritas Data, Void & Snapshot Historis** | `20261204000002_priority2_integrity_void_and_snapshots.sql` | Kolom & RPC `void_pos_transaction`, `update_product_with_variant`, snapshot `cost_price` & `category` di `stock_logs`/`transaction_items`, trigger `updated_at`, & perbaikan `cashier_id` |

---

## Struktur Direktori

```text
alfaratha/
├── docs/                # PRD.md, PRD_POS.md & DESIGN_SYSTEM.md
├── public/
│   ├── images/          # Aset gambar WebP produk bawaan
│   ├── manifest.webmanifest, robots.txt, sitemap.xml & favicons
├── src/
│   ├── components/
│   │   ├── auth/        # ProtectedRoute untuk proteksi rute & RBAC admin
│   │   ├── cms/         # CmsFormPrimitives, BundlesTabView, TestimonialsTabView, FaqsTabView, HeroAndStrengthsEditor, StepsAndCtaEditor, GeneralContactEditor, & modal CRUD CMS
│   │   ├── layout/      # Navbar, Footer, AdminLayout sidebar
│   │   ├── pos/         # PosCatalogPanel, PosCartPanel, DashboardCharts, InventoryStockView, StockMutationsView, modal produk/varian (+ ProductParentPicker/Fields), hapus, void, stok & struk
│   │   ├── sections/    # Section Landing Page (Hero, ProductCatalog, ProductCard, ProductDetailModal, Paket, FAQ, dll.)
│   │   └── ui/          # BrandLogo, ConfirmModal, ModalShell, KpiStatCard, ImagePickerField, RouteErrorBoundary, TablePagination, ToastViewport, FloatingActions
│   ├── context/         # StoreContext (state & auth orchestration) & ToastContext (lazy viewport)
│   ├── data/            # Fallback defaults bersih (products.ts, packages.ts, testimonials.ts, faqs.ts, cmsDefaults.ts)
│   ├── hooks/           # useAccessibleModal, useAsyncMutation, useExcelExport, usePagination, useDismissableLayer, useUnsavedChanges, useCmsSectionSaver, usePosDraft, usePosShortcuts, useStoreRealtime, & __tests__/
│   ├── lib/             # Konfigurasi env ringan (supabaseEnv.ts) & lazy Supabase client (supabase.ts)
│   ├── pages/           # LandingPage, LoginPage, & pages/admin/* (Dashboard, POS, Inventory, Transactions, CMS, Profile)
│   ├── services/        # publicApi.ts, staffApi.ts, inventoryApi.ts, transactionsApi.ts, cmsApi.ts, storageApi.ts, supabasePagination.ts, supabaseErrors.ts
│   ├── test/            # setup.ts (guard node/jsdom untuk Vitest)
│   ├── types/           # Kontrak interface TypeScript terpusat
│   └── utils/           # rbac, pricing, dateFormat, slug, optimisticCatalog, storeLabels, stockUtils, sessionStorage, catalogMappers, cmsMappers, financeAnalytics, excelExport, whatsapp, & __tests__/
└── supabase/
    ├── migrations/      # 7 file skema DDL, RBAC RLS, storage bucket, PL/pgSQL SECURITY DEFINER RPC & realtime
    └── seed.sql         # Data awal 26 produk, 53 varian SKU (dengan is_grosir_fixed), paket, testimoni & FAQ
```

---

## Setup & Menjalankan Secara Lokal

### 1. Instalasi & Konfigurasi Environment
```bash
npm install
cp .env.example .env   # Windows PowerShell: Copy-Item .env.example .env
```
Isi `.env` dengan kredensial proyek Supabase Anda:
```env
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_your_key_here
VITE_SITE_URL=https://alfaratha.store
```

### 2. Setup Database Supabase
Jalankan file SQL berikut secara berurutan di **Supabase SQL Editor** pada proyek Anda:
1. `supabase/migrations/20261126000001_initial_schema.sql` — tabel katalog, POS, stok, RLS, RPC, & realtime.
2. `supabase/migrations/20261127000001_cms_tables.sql` — tabel CMS etalase, RLS, & realtime.
3. `supabase/migrations/20261128000001_storage_media.sql` — bucket publik `store-media` & policy RLS storage.
4. `supabase/migrations/20261129000001_transaction_cost_snapshot.sql` — kolom snapshot `cost_price` di `transaction_items` & pembaruan `process_pos_checkout`.
5. `supabase/migrations/20261130000001_variant_management_rpcs.sql` — fungsi RPC atomik `add_product_variant` dan `delete_product_variant`.
6. `supabase/migrations/20261204000001_priority1_security_rbac_pos.sql` — RBAC 3 role (`private.has_role`), `is_grosir_fixed`, penguncian `cost_price`, trigger anti-eskalasi, & RPC `SECURITY DEFINER`.
7. `supabase/migrations/20261204000002_priority2_integrity_void_and_snapshots.sql` — sistem pembatalan faktur `void_pos_transaction`, `update_product_with_variant`, snapshot `cost_price`/`category` di `stock_logs`, & trigger `updated_at`.
8. `supabase/seed.sql` — mengisi data awal 26 produk, 53 varian SKU (termasuk `is_grosir_fixed`), paket oleh-oleh, testimoni, dan FAQ *(bagian teks `site_contents` otomatis fallback per-section ke `src/data/cmsDefaults.ts` jika baris belum ada)*.
9. Buat akun staff di **Authentication → Users** lalu daftarkan UUID serta role-nya (`Supervisor`, `Admin Gudang`, atau `Kasir`) ke tabel `public.staff_profiles`.

### 3. Script Perintah
| Perintah | Fungsi |
| :--- | :--- |
| `npm run dev` | Menjalankan server development Vite (`http://localhost:5173`) |
| `npm run build` | Type-check TypeScript (`tsc -b`) dan build produksi ke `dist/` |
| `npm run lint` | Pemeriksaan static analysis ESLint, TypeScript, dan React Hooks |
| `npm run preview` | Pratinjau lokal hasil build produksi di port `5173` |
| `npm test` | Menjalankan seluruh unit test Vitest sekali jalan (`vmThreads` + `@vitest-environment node` untuk util murni) |
| `npm run test:watch` | Menjalankan Vitest dalam mode watch |

### Login Pengujian Lokal (Opsional, Khusus Mode Development)
Tombol pengisian akun demo sudah **dihapus dari build produksi**. Untuk kemudahan pengujian lokal di `npm run dev`, Anda dapat mengaktifkan variabel lingkungan berikut di `.env` (jangan aktifkan di production):
```env
VITE_ENABLE_DEMO_LOGIN=true
VITE_DEMO_EMAIL=staff@alfaratha.store
VITE_DEMO_PASSWORD=kata-sandi-dev-anda
```
