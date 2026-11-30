# Alfaratha Store — E-Catalog, POS Kasir, Inventori, Analitik & CMS Terintegrasi Supabase

Aplikasi web terpadu untuk toko kurma premium dan oleh-oleh Haji/Umroh **Alfaratha Store**. Menggabungkan **Landing Page / Katalog Publik** dengan **Workspace Internal Staff (Dashboard Keuangan, POS Kasir, Manajemen Stok Multi-Varian & Mutasi, Riwayat Transaksi, dan CMS Konten Etalase)** dalam satu aplikasi React + TypeScript yang terhubung *realtime* ke PostgreSQL & Storage **Supabase**.

---

## Ringkasan Fitur Utama

### 1. Etalase Publik (`/`)
- **Katalog Produk Multi-Varian & Pencarian Instan:** Filter kategori retail, pemilih kemasan per produk (`product_variants`), info stok realtime, dan tombol order langsung ke **WhatsApp** dengan format pesan otomatis.
- **Paket Oleh-Oleh Haji & Umroh:** Toggle perbandingan harga satuan vs grosir jamaah (≥ 20 box) dengan batas aman maksimal **3 kartu aktif** agar grid 3 kolom selalu sejajar.
- **Konten Dinamis Berbasis CMS:** Seluruh teks Hero (beserta gambar showcase dari Supabase Storage), 4 Metrik Kepercayaan, 4 Bento Keunggulan, 3 Langkah Pemesanan, 2 Testimoni teratas, 4 FAQ teratas, CTA + Peta Google Maps *on-demand*, hingga nomor WhatsApp tujuan ditarik langsung dari Supabase.

### 2. Workspace Admin & Kasir (`/admin/*`, diproteksi Login Staff)
- **Dashboard Keuangan & Operasional (`/admin/dashboard`):**
  - Filter periode (`Hari Ini`, `7 Hari`, `30 Hari`, `Bulan Ini`, `Semua`).
  - 4 KPI inti: **Omzet Penjualan Bersih**, **Keuntungan Kotor & Margin (%)** berbasis snapshot HPP (`cost_price`), **Kerugian Penyusutan Stok** (dari mutasi `rusak` & `koreksi` negatif), dan **Laba Bersih Barang**.
  - Grafik interaktif **Recharts** (*Tren Omzet/Modal/Laba Kotor/Kerugian Harian* & *Donut Komposisi Kategori + Pembayaran*), **Top 5 Produk Margin Tertinggi**, valuasi aset gudang, serta peringatan **Stok Menipis** dan **Kadaluarsa (`≤ 90 hari`)**.
- **Kasir / POS Terminal (`/admin/pos`):** Keranjang transaksi cepat, mode harga **Eceran** vs **Paket Jamaah** (diskon otomatis **15%** atau **20%** untuk total ≥ 20 unit), metode bayar `Cash / QRIS / Transfer / EDC`, shortcut keyboard `F2` (cari) & `F9` (checkout), serta cetak/kirim struk digital WhatsApp.
- **Stok & Inventori (`/admin/inventory`):**
  - **Manajemen Multi-Varian Penuh:** Buat produk baru beserta SKU awal, tambah varian kemasan baru pada produk yang sudah ada, edit detail induk/varian, serta hapus varian spesifik (dengan pengaman minimal 1 varian) atau hapus seluruh produk induk.
  - **Filter & Monitoring:** Filter lokasi simpan (`Ruang Pendingin`, `Gudang Kering`, `Gudang Palet`, `Etalase Toko`), status stok, tanggal kadaluarsa, penyesuaian stok (`restock`, `rusak`, `retur`, `koreksi`), tab **Riwayat Mutasi (`?tab=mutasi`)**, upload foto terkompresi WebP ke **Supabase Storage (`store-media`)**, dan **Export Excel (`.xlsx`)**.
- **Riwayat Transaksi (`/admin/transactions`):** Pencarian faktur (`TRX-YYYY-XXXX`), filter metode bayar, pratinjau ulang struk transaksi, serta **Export Excel Penjualan (`.xlsx`)** 2 sheet (*Rekap Transaksi* lengkap dengan HPP/Laba Kotor/Margin + *Detail Item Terjual*).
- **Konten Etalase CMS (`/admin/cms`):** 6 tab manajemen konten publik (*Paket Oleh-Oleh*, *Testimoni*, *FAQ*, *Hero & Keunggulan*, *Alur & Header*, *Toko & Kontak*) dengan validasi panjang teks, upload foto showcase Hero ke Supabase Storage, dan kunci slot tampil agar layout tetap konsisten.
- **Profil Staff (`/admin/profile`):** Pembaruan nama tampilan & cabang petugas yang login serta ringkasan statistik faktur yang ditangani.

---

## Tech Stack

| Layer | Teknologi | Keterangan |
| :--- | :--- | :--- |
| **Frontend** | React `^19.0.0`, TypeScript `^5.7.3` | Strict typing terpusat di `src/types/index.ts` |
| **Bundler** | Vite `^6.2.0` | Route lazy-loading, manual chunk splitting, inline CSS build |
| **Routing** | React Router DOM `^7.18.7` | Public routes (`/`, `/login`) & guarded routes (`/admin/*`) |
| **Styling & UI** | Tailwind CSS `^3.4.17`, Lucide React, Framer Motion | Desain *Calm Organic Modernism* responsif (`375px`, `768px`, `1440px`) |
| **Charts & Export** | Recharts `^3.11.3`, ExcelJS `^4.4.0` | Grafik analitik dashboard & export workbook `.xlsx` berformat |
| **Backend & DB** | Supabase (`@supabase/supabase-js` `2.119.2`) | PostgreSQL, PostgREST API, Auth, RLS, PL/pgSQL RPC, Realtime, Storage (`store-media`) |

---

## Cara Kerja Sistem (Arsitektur Inti)

```mermaid
flowchart LR
    UI["Landing Page & Admin UI"] <--> CTX["StoreContext (React State)"]
    CTX -->|SELECT Batch & Mutasi| API["storeApi.ts / cmsApi.ts / storageApi.ts"]
    API -->|HTTPS + JWT / RPC / Storage| SB["Supabase PostgreSQL + RLS + store-media"]
    SB -->|WebSocket postgres_changes| CTX
```

### 1. Manajemen State & Fetch Paginasi Batch (Tanpa Cache Basi di `localStorage`)
- **Penyimpanan Data:** Seluruh data produk, paket, testimoni, FAQ, transaksi, mutasi stok, dan konfigurasi etalase disimpan di **React Context State (`StoreContext`)** — **tidak di-cache di `localStorage`**. Satu-satunya yang tersimpan di `localStorage` adalah token sesi login Supabase Auth (`persistSession: true` di `src/lib/supabase.ts`).
- **Initial Load:** Saat aplikasi dibuka, UI langsung menampilkan data fallback bawaan (`buildOptimisticProducts` & `cmsDefaults.ts`) sesaat agar tidak kosong, sambil memanggil API Supabase secara paralel (`refreshProducts()` dan `refreshCmsContent()`). Begitu respons tiba, state langsung diganti dengan data database. Data sensitif (`transactions`, `stock_logs`) hanya di-fetch jika ada sesi staff yang valid.
- **Paginasi Batch Tanpa Batas 500 Baris:** Pada `src/services/storeApi.ts`, helper `fetchAllBatched()` mengambil data `products`, `transactions`, dan `stock_logs` dalam batch `1000` baris via `.range()` dengan pengurutan deterministik `(created_at DESC, id DESC)` serta deduplikasi ID. Dataset di bawah 1.000 baris selesai dalam 1 request, sedangkan dataset lebih besar digabung otomatis tanpa terpotong batas default PostgREST.

### 2. Sinkronisasi Realtime & Upload Media Storage
- `StoreContext` membuka koneksi WebSocket ke channel `alfaratha-realtime-sync` (`postgres_changes`) yang memantau seluruh tabel inti pada publikasi `supabase_realtime` dengan debounce `250 ms`.
- **Upload Media (`store-media`):** `src/services/storageApi.ts` bersama komponen `ImagePickerField` mengonversi dan mengecilkan gambar (JPG/PNG/WebP) di browser ke format WebP (maksimal `1200px`, kualitas `0.85`) sebelum diunggah ke bucket publik Supabase Storage `store-media` (batas `5 MB`, akses tulis dibatasi untuk staff terautentikasi).

### 3. Keamanan (Supabase Auth & Row Level Security)
- Staff login menggunakan email atau username (username otomatis dipetakan ke `@alfaratha.store` oleh `resolveStaffEmail()`) melalui `supabase.auth.signInWithPassword`.
- Seluruh 10 tabel dan bucket `store-media` mengaktifkan **RLS (`ENABLE ROW LEVEL SECURITY`)** dengan fungsi helper `private.is_staff()` (`SECURITY DEFINER`) yang mengecek keberadaan `auth.uid()` di `staff_profiles`:
  - **Publik (`anon`):** Hanya diberi hak `SELECT` pada katalog, konten etalase (`products`, `product_variants`, `package_bundles`, `testimonials`, `faqs`, `site_contents`), dan objek bucket `store-media`.
  - **Staff Terautentikasi:** Dapat menulis data sesuai kebijakan tabel; `transactions`, `transaction_items`, `stock_logs`, dan `staff_profiles` tertutup total bagi pengunjung anonim.

### 4. Transaksi, Snapshot HPP & Manajemen Varian Atomik via PostgreSQL RPC
Operasi kritis dieksekusi di sisi database menggunakan fungsi PL/pgSQL (`SECURITY INVOKER`):
- `process_pos_checkout`: Mengunci baris varian dengan `FOR UPDATE OF pv`, memvalidasi stok, menghitung subtotal + diskon mode `jamaah` di server, membuat nomor faktur (`TRX-YYYY-XXXX`), mengurangi stok, menyimpan **snapshot `cost_price`** di `transaction_items` demi akurasi laba kotor historis, serta menulis `stock_logs` dalam satu transaksi atomik.
- `adjust_variant_stock`: Mengunci varian, memvalidasi stok akhir tidak negatif, memperbarui `stock`, dan menulis riwayat ke `stock_logs`.
- `create_product_with_variant`: Membuat entri `products`, `product_variants` awal, serta log restock awal secara atomik.
- `add_product_variant` & `delete_product_variant`: Menambah varian SKU baru ke produk induk yang sudah ada (beserta log restock awal jika stok > 0) dan menghapus satu varian spesifik secara aman sambil menjaga minimal 1 varian aktif pada setiap produk.

### 5. Optimasi Build Produksi (`vite.config.ts`)
- **Code Splitting & Lazy Loading:** Halaman admin (`/login`, `/admin/*`) di-*lazy load* via `React.lazy()` di `src/App.tsx`, dan section bawah di `LandingPage.tsx` dimuat bertahap setelah interaksi pengguna (atau fallback 6 detik).
- **Manual Chunks & Inline CSS:** Vendor `react`/`react-dom` dipisah ke `vendor-react`, ikon ke `vendor-icons`, dan plugin `inlineCssPlugin()` menyematkan CSS build langsung ke `<head>` pada HTML.

---

## Rute & Skema Database

### Rute Aplikasi (`src/App.tsx`)
| Path | Akses | Halaman |
| :--- | :--- | :--- |
| `/` | Publik | Landing Page & Katalog Produk |
| `/login` | Publik | Portal Login Staff |
| `/admin/dashboard` | Staff | Dashboard Keuangan, Grafik & Peringatan Stok |
| `/admin/pos` | Staff | Terminal Kasir POS |
| `/admin/inventory` | Staff | Manajemen Stok, Multi-Varian SKU & Riwayat Mutasi |
| `/admin/transactions` | Staff | Riwayat Transaksi, Struk & Export Excel |
| `/admin/cms` | Staff | CMS Konten Etalase Publik |
| `/admin/profile` | Staff | Profil Akun Staff |

### Tabel Database (`supabase/migrations/`)
| Tabel / Bucket | File Migrasi | Fungsi |
| :--- | :--- | :--- |
| `products`, `product_variants` | `20261126000001_initial_schema.sql` | Data produk induk dan detail multi-varian SKU/harga/modal/stok/lokasi |
| `staff_profiles` | `20261126000001_initial_schema.sql` | Profil petugas kasir/gudang terhubung `auth.users` |
| `transactions`, `transaction_items` | `20261126000001_initial_schema.sql` & `20261129000001_transaction_cost_snapshot.sql` | Header faktur dan snapshot item + `cost_price` saat checkout |
| `stock_logs` | `20261126000001_initial_schema.sql` | Jejak audit setiap perubahan stok |
| `package_bundles`, `testimonials`, `faqs`, `site_contents` | `20261127000001_cms_tables.sql` | Data dinamis seluruh section Landing Page dari CMS |
| `storage.buckets` (`store-media`) | `20261128000001_storage_media.sql` | Penyimpanan foto produk & showcase Hero publik |
| RPC `add_product_variant`, `delete_product_variant` | `20261130000001_variant_management_rpcs.sql` | Operasi atomik tambah & hapus varian tunggal |

---

## Struktur Direktori

```text
alfaratha/
├── docs/                # PRD, PRD_POS & DESIGN_SYSTEM.md
├── public/images/       # Aset gambar WebP produk bawaan
├── src/
│   ├── components/
│   │   ├── auth/        # ProtectedRoute untuk proteksi rute admin
│   │   ├── cms/         # Modal & editor form Konten Etalase (/admin/cms)
│   │   ├── layout/      # Navbar, Footer, AdminLayout sidebar
│   │   ├── pos/         # DashboardCharts, modal produk/varian, hapus, stok, mutasi & struk
│   │   ├── sections/    # Section Landing Page (Hero, Katalog, Paket, FAQ, dll.)
│   │   └── ui/          # ConfirmModal, ImagePickerField, RouteErrorBoundary, TablePagination, ToastViewport, FloatingActions
│   ├── context/         # StoreContext (state, auth, Supabase realtime) & ToastContext (notifikasi kanan atas)
│   ├── data/            # Fallback defaults (cmsDefaults.ts & data awal)
│   ├── lib/             # Inisialisasi client Supabase (supabase.ts)
│   ├── pages/           # LandingPage, LoginPage, & pages/admin/* (Dashboard, POS, Inventory, dll.)
│   ├── services/        # storeApi.ts, cmsApi.ts, storageApi.ts
│   ├── types/           # Kontrak interface TypeScript terpusat
│   └── utils/           # financeAnalytics.ts, excelExport.ts, whatsapp.ts
└── supabase/
    ├── migrations/      # 5 file skema DDL, RLS policies, storage bucket, PL/pgSQL RPC & realtime
    └── seed.sql         # Data awal 26 produk induk & 53 varian SKU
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
```

### 2. Setup Database Supabase
Jalankan file SQL berikut secara berurutan di **Supabase SQL Editor** pada proyek Anda:
1. `supabase/migrations/20261126000001_initial_schema.sql` — tabel katalog, POS, stok, RLS, RPC, & realtime.
2. `supabase/migrations/20261127000001_cms_tables.sql` — tabel CMS etalase, RLS, & realtime.
3. `supabase/migrations/20261128000001_storage_media.sql` — bucket publik `store-media` & policy RLS storage.
4. `supabase/migrations/20261129000001_transaction_cost_snapshot.sql` — kolom snapshot `cost_price` di `transaction_items` & pembaruan `process_pos_checkout`.
5. `supabase/migrations/20261130000001_variant_management_rpcs.sql` — fungsi RPC atomik `add_product_variant` dan `delete_product_variant`.
6. `supabase/seed.sql` — mengisi data awal 26 produk dan 53 varian SKU *(bagian teks `site_contents` otomatis fallback per-section ke `src/data/cmsDefaults.ts` jika baris belum ada; paket, testimoni, dan FAQ dapat ditambah langsung melalui `/admin/cms`)*.
7. Buat akun user di **Authentication → Users** lalu daftarkan UUID-nya ke tabel `public.staff_profiles` agar akun memiliki izin akses staff (`private.is_staff()`).

### 3. Script Perintah
| Perintah | Fungsi |
| :--- | :--- |
| `npm run dev` | Menjalankan server development Vite (`http://localhost:5173`) |
| `npm run build` | Type-check TypeScript (`tsc -b`) dan build produksi ke `dist/` |
| `npm run preview` | Pratinjau lokal hasil build produksi di port `5173` |

### Akun Demo (Lingkungan Development / Portofolio)
Pada halaman `/login` tersedia tombol **"Isi Akun Demo"** untuk pengujian cepat:
- **Email / Username:** `kasir@alfaratha.store` (atau ketik `kasir`)
- **Password:** `alfaratha2025`
