# Product Requirements Document (PRD) — Alfaratha Store Landing Page

## 1. Ringkasan Produk, Positioning & Identitas Brand

- **Nama Brand:** Alfaratha Store
- **Bidang Usaha:** Toko Kurma Pilihan, Kismis, Kacang Arab, Air Zamzam, Cokelat & Paket Oleh-Oleh Haji & Umroh (skala 1 toko).
- **Prinsip Copywriting (Jujur & Tidak Overclaim):**
  - Seluruh teks menonjolkan keunggulan nyata toko: seleksi produk pilihan yang rapi, penyimpanan sejuk & higienis, kemasan siap bagi, dan respons admin yang ramah serta cepat.
  - **Dilarang** memasang klaim yang tidak sesuai skala atau belum terverifikasi, seperti `"Pusat Kurma"`, `"100% Impor Resmi"`, `"Cold Storage 4°C"`, `"sertifikat karantina resmi"`, `"10.000+ Paket"`, `"Grade Super"` pada semua item non-grade, `"Garansi 100% Asli Madinah & Makkah"`, atau `"Lokasi Gudang"`.
- **Kontak Toko Aktif:** WhatsApp `6281554431137` (`+62 815-5443-1137`), Email `admin@alfaratha.store`, Jam Operasional `Senin – Minggu: 07:30 – 22:00 WIB`, lokasi Google Maps toko (`Alfaratha Kurma`).
- **Target Audiens:**
  1. Jamaah Haji & Umroh (serta keluarga jamaah) yang mencari paket oleh-oleh praktis tanpa repot membawa beban berlebih di bagasi.
  2. Konsumen harian & keluarga Muslim yang mencari kurma, madu, kismis, dan camilan Timur Tengah untuk konsumsi rutin maupun bulan Ramadhan.
  3. Pemesan paket dalam jumlah banyak untuk acara pengajian, takjil masjid, atau tasyakuran keluarga.
- **Tujuan Utama (Primary Goal):** Mengonversi pengunjung menjadi pembeli langsung melalui **WhatsApp Order Otomatis** (`src/utils/whatsapp.ts`) serta konsultasi jadwal kirim atau pemesanan paket custom.

## 2. Sumber Data & CMS

- Seluruh konten dinamis Landing Page dimuat dari **Supabase PostgreSQL** (`public.products`, `public.product_variants`, `public.package_bundles`, `public.testimonials`, `public.faqs`, dan `public.site_contents`) melalui `StoreContext.tsx` & `cmsApi.ts` (kolom HPP `cost_price` tidak pernah diekspos ke pengguna publik/`anon`).
- Tersedia fallback lokal bersih di `src/data/` (`cmsDefaults.ts`, `products.ts`, `packages.ts`, `testimonials.ts`, `faqs.ts`) apabila data belum termuat atau koneksi backend gagal (disertai banner pemberitahuan non-blokir pada katalog).
- Pengelolaan konten Landing Page dilakukan oleh staff berwenang melalui menu `/admin/cms` dan `/admin/inventory`.

## 3. Arsitektur Halaman & Urutan Section (`src/pages/LandingPage.tsx`)

Untuk menjaga performa initial load tetap ringan dan memastikan Hero LCP langsung ter-render pada Frame 1 (`<link rel="preload" as="image" href="/images/ajwa.webp" fetchpriority="high" />`), `ProductCatalog` di-mount pasca-paint Frame 1 (`requestAnimationFrame`, langsung aktif bila URL memiliki `#hash`), sedangkan bagian di bawah *fold* (`PackageBundles`, `BentoAdvantages`, `OrderSteps`, `Testimonials`, `FAQSection`, `FinalCTA`, `Footer`, `FloatingActions`) dimuat secara *lazy* saat pengguna menggulir/menyentuh layar (`scroll`, `touchstart`, `keydown`), mengakses `#hash` / klik menu anchor navbar, atau fallback 10 detik. Selain itu, halaman publik menggunakan `publicApi.ts` (REST `fetch` ringan) tanpa memuat SDK penuh `@supabase/supabase-js` ke bundle awal, dan notifikasi toast (`ToastViewport`) serta `ProductDetailModal` di-*lazy-load* saat dibutuhkan.

### 1. Sticky Glassmorphic Navbar (`src/components/layout/Navbar.tsx`)
- **Kiri:** Logo emblem `BrandLogo` (`logo-mark.webp`) & wordmark **Alfaratha Store**.
- **Tengah (Desktop):** Link scroll halus dengan *scroll-spy* aktif sesuai posisi viewport: `Katalog Kurma`, `Paket Oleh-Oleh`, `Keunggulan Produk`, `Testimoni & FAQ`.
- **Kanan:** Tombol CTA _"Konsultasi via WA"_ (`Tanya WA` di layar sempit) + tombol hamburger menu di mobile.
- **Mobile Drawer:** Daftar navigasi, tombol penuh _"Chat CS Alfaratha via WhatsApp"_, strip ringkas `"Stok Segar & Higienis"` / `"Kualitas Pilihan & Rapi"`, serta penutupan otomatis lewat tombol `Escape` (mengembalikan fokus ke tombol menu) atau klik di luar header.

### 2. Hero Section (`src/components/sections/HeroSection.tsx`)
- **Badge Atas (dari CMS `hero.badgeText`):** mis. `"Kurma Pilihan & Oleh-Oleh Haji Umroh • Siap Kirim"`.
- **Headline (H1) & Sub-headline:** Judul utama & deskripsi yang menekankan kurma pilihan, paket suvenir siap bagi, penyimpanan sejuk, dan kemasan rapi.
- **Dual CTA:**
  - **Primary CTA:** `"Lihat Katalog & Harga"` (scroll ke `#katalog-produk`).
  - **Secondary CTA:** `"Konsultasi Paket via WA"` (mengisi pesan otomatis dari `hero.secondaryCtaMessage`).
- **Micro Proof Line (3 poin dari CMS):** mis. `Penyimpanan Sejuk`, `Kemasan Rapi & Aman`, `Pengiriman Terjadwal`.
- **Showcase Card Kanan:** Foto `/images/ajwa.webp` (`loading="eager"`, `fetchPriority="high"`), badge kiri (`PILIHAN JAMAAH`), badge status stok kanan yang tersinkron *live* dengan produk katalog terkait (`STOK SEGAR`, `SISA X UNIT` warna `#6F5330` di atas `#F5EFE6`, atau `STOK HABIS` saat stok 0), pin lokasi (`Madinah Al-Munawwarah`), rating & label favorit, harga mulai per unit, dan CTA `"Lihat Opsi Dus"`.

### 3. Trust Metrics Bar (`src/components/sections/TrustMetrics.tsx`)
- Grid 4 kartu simetris (`2×2` di mobile, 4 kolom di desktop) dari `site_contents.trustMetrics`:
  1. `KURASI PILIHAN` — *Kualitas Terjaga*
  2. `SIAP BAGI` — *Kemasan Praktis*
  3. `PENYIMPANAN SEJUK` — *Tetap Empuk & Segar*
  4. `BEBAS BAGASI` — *0 kg Beban Koper*

### 4. Katalog Produk Pilihan (`src/components/sections/ProductCatalog.tsx` & `ProductDetailModal.tsx`)
- **Pencarian, Kategori & Pengurutan:**
  - Tab filter kategori retail: `Semua Produk`, `Kurma Premium`, `Kacang & Kismis`, `Cokelat & Suvenir`, `Air Zamzam & Herbal`.
  - Search bar instan (nama produk, asal, deskripsi, atau label kemasan) dengan tombol clear, penghitung hasil, dan dropdown urutkan (`Urutan Pilihan Toko`, `Harga Termurah`, `Harga Termahal`, `Rating Tertinggi`).
  - *Empty state* informatif dilengkapi tombol reset filter `"Tampilkan Semua Produk"` saat pencarian tidak memiliki kecocokan.
  - Banner pemberitahuan non-blokir jika aplikasi menggunakan katalog fallback karena sinkronisasi DB gagal.
- **Layout & Kapasitas Awal Ringan:** Swipe carousel di mobile (`h-[175px]`/`sm:h-[190px]`) dan grid hingga `4` kolom (`xl:grid-cols-4`) di desktop. Pada tampilan default (*Semua Produk*, tanpa pencarian/pengurutan), etalase menampilkan `12` produk pilihan teratas terlebih dahulu disertai tombol *"Tampilkan Semua X Produk"* agar DOM awal tetap ringan, sementara filter kategori/pencarian/pengurutan langsung menampilkan seluruh kecocokan.
- **Isi Kartu Produk & Modal Detail (`ProductDetailModal.tsx`):**
  - Header kartu: `badgeText` produk dari DB (fallback `"PILIHAN TOKO"`) + badge stok real-time (`Stok Tersedia`, `Sisa X Unit` dengan kontras `#6F5330` di `#F5EFE6`, atau `Stok Habis`).
  - Tombol gambar (`<button>` membungkus `<img>` sementara pin asal `{product.origin}` berada di luar button sebagai overlay non-interaktif) + tombol **"Detail"** + judul produk semuanya membuka **`ProductDetailModal`** yang mendukung focus trap & tombol `Escape` (`useAccessibleModal`).
  - Baris rating (`product.rating` + `product.reviewsCount`), deskripsi singkat 2 baris, pemilih varian kemasan (varian yang habis ditandai visual jelas dan `line-through`), harga dinamis (plus `originalPrice` coret jika ada), serta tombol pesan WhatsApp (atau tombol nonaktif `"Stok Habis"` ketika stok varian `<= 0`).
  - Di dalam `ProductDetailModal`, pengguna dapat membaca seluruh deskripsi, daftar `features` keunggulan & standar kemasan, status varian & penyimpanan, tag `Grosir` bila varian bertarif grosir tetap, serta berpindah kemasan langsung sebelum menekan tombol WhatsApp.
- **Strip Konsultasi Jumlah Banyak:** Banner di bawah katalog untuk kebutuhan acara pengajian, takjil masjid, dan tasyakuran.

### 5. Paket Oleh-Oleh Haji & Umroh (`src/components/sections/PackageBundles.tsx`)
- Toggle mode harga: **Paket Satuan (Eceran)** vs **Paket Jamaah** dengan angka minimal dus (`minBulkUnits`, default `20`) dan persentase hemat (`maxSavingsPct`) yang dihitung dinamis dari daftar paket aktif.
- Menampilkan maksimal 3 paket aktif dari tabel `package_bundles` (`Paket Barokah`, `Paket Madinah`, `Paket Sultan VIP`) berisi harga satuan/paket, deskripsi box, daftar isi, poin bonus, baris **`Cocok untuk:` (`targetAudience`)**, dan CTA WhatsApp yang mengisi tipe & kuantitas paket otomatis.
- Dilengkapi catatan jadwal kirim sebelum kepulangan jamaah (H-2).

### 6. Keunggulan & Cara Pemesanan (`BentoAdvantages.tsx` & `OrderSteps.tsx`)
- **Bento Grid (`#standar-mutu`):** 4 kartu keunggulan (`Penyimpanan Sejuk`, `0 Kg Koper`, `Fleksibel Budget` dengan tombol konsultasi WA langsung, dan `Packing Rapi`).
- **3-Step Flow (`#alur-pemesanan`):** 3 langkah sederhana (`Pilih Katalog atau Paket Dus` → `Konfirmasi Jadwal via WhatsApp` → `Pengiriman Aman ke Rumah Anda`) disertai badge jam layanan admin.

### 7. Testimoni & FAQ (`src/components/sections/Testimonials.tsx` & `FAQSection.tsx`)
- Ditampilkan dalam section terpadu `#faq-testimoni` (`grid-cols-1 lg:grid-cols-12`):
  - **Kolom Kiri (`lg:col-span-5`):** Menampilkan `2` testimoni teratas (`is_published = true`) lengkap dengan rating bintang, badge `"Ulasan Pelanggan"`, kutipan, badge **`Produk: {purchasedProduct}`**, nama, peran, dan kota.
  - **Kolom Kanan (`lg:col-span-7`):** Accordion interaktif beraksesibilitas (`aria-expanded`, `aria-controls`, `role="region"`) berisi hingga `4` FAQ teratas (`is_published = true`) lengkap dengan pill kategori **`faq.badge`**, disertai CTA pertanyaan lanjutan via WhatsApp.

### 8. Final CTA, Footer & Floating Actions (`FinalCTA.tsx`, `Footer.tsx`, `FloatingActions.tsx`)
- **Final CTA:** Ajakan pemesanan, 3 poin jaminan realistis (`Respon Ramah & Cepat`, `Kemasan Rapi & Higienis`, `Nota Pesanan Jelas`), tombol WhatsApp & Google Maps, serta kartu Google Maps interaktif yang hanya memuat `<iframe>` saat tombol diklik (*zero initial third-party blocking*).
- **Footer (`#18221E`):** Logo `BrandLogo` (`surface="dark"`), tagline & badge kepercayaan dari CMS, navigasi anchor, jam operasional + link `"Lokasi Toko di Google Maps ↗"`, kontak WA/email, hak cipta, tautan `"Standar Mutu"`, `"Paket Oleh-Oleh"`, `"Alur Pengiriman"`, serta `"Login Staff"` menuju `/login`.
- **FloatingActions:** Tombol scroll-to-top + tombol WhatsApp mengambang di pojok kanan bawah dengan tooltip ajakan chat yang status penutupannya disimpan pada `sessionStorage` (`alfaratha_hide_wa_tooltip`).

## 4. Non-Functional, Aksesibilitas & SEO/Deployment Requirements

- **WhatsApp Helper (`src/utils/whatsapp.ts`):** Menerima parameter toko dinamis dari `site_contents.general` (default `6281554431137`) dengan template pesan Bahasa Indonesia untuk order satuan, paket dus, atau konsultasi umum.
- **SPA Routing, Build & SEO (`vercel.json`, `vite.config.ts`, `App.tsx`, `public/`):**
  - `vercel.json` mengatur rewrite `/(.*) -> /index.html` agar akses langsung/refresh route SPA tidak `404`.
  - `vite.config.ts` meng-inline bundle CSS lokal ke HTML tanpa menghapus stylesheet Google Fonts (`Epilogue` & `Inter`) serta memisahkan chunk berat (`ToastViewport`, `DashboardCharts`, `exceljs`).
  - `RouteSeoManager` mengatur judul halaman per rute dan `meta[name="robots"]` (`index, follow` di `/`; `noindex, nofollow` di `/login` dan `/admin/*`), didukung `public/manifest.webmanifest`, `public/robots.txt`, dan `public/sitemap.xml`.
- **Aksesibilitas & Responsivitas:** Optimal pada `375px` hingga `1440px` tanpa horizontal page overflow; dimensi gambar eksplisit (`webp`) untuk menekan CLS; seluruh modal menerapkan `useAccessibleModal` (focus trap, Escape, restore focus); target kontras WCAG AA (`>= 4.5:1`) terpenuhi.
