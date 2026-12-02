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

- Seluruh konten dinamis Landing Page dimuat dari **Supabase PostgreSQL** (`public.products`, `public.product_variants`, `public.package_bundles`, `public.testimonials`, `public.faqs`, dan `public.site_contents`) melalui `StoreContext.tsx` & `cmsApi.ts`.
- Tersedia fallback lokal bersih di `src/data/` (`cmsDefaults.ts`, `products.ts`, `packages.ts`, `testimonials.ts`, `faqs.ts`) apabila data belum termuat dari backend.
- Pengelolaan konten Landing Page dilakukan oleh staff melalui menu `/admin/cms` dan `/admin/inventory`.

## 3. Arsitektur Halaman & Urutan Section (`src/pages/LandingPage.tsx`)

Untuk menjaga performa initial load tetap ringan, bagian di bawah *fold* (`PackageBundles`, `BentoAdvantages`, `OrderSteps`, `Testimonials`, `FAQSection`, `FinalCTA`, `Footer`, `FloatingActions`) dimuat secara *lazy* saat pengguna berinteraksi (scroll/sentuh/gerak mouse/keyboard atau fallback 6 detik).

### 1. Sticky Glassmorphic Navbar (`src/components/layout/Navbar.tsx`)
- **Kiri:** Logo emblem `BrandLogo` (`logo-mark.webp`) & wordmark **Alfaratha Store**.
- **Tengah (Desktop):** Link scroll halus: `Katalog Kurma`, `Paket Oleh-Oleh`, `Keunggulan`, `Testimoni & FAQ`.
- **Kanan:** Tombol CTA _"Konsultasi via WA"_ (`Tanya WA` di layar sempit) + tombol hamburger menu di mobile.
- **Mobile Drawer:** Daftar navigasi, tombol penuh _"Chat CS Alfaratha via WhatsApp"_, dan strip ringkas `"Stok Segar & Higienis"` / `"Kualitas Pilihan & Rapi"`.

### 2. Hero Section (`src/components/sections/HeroSection.tsx`)
- **Badge Atas (dari CMS `hero.badgeText`):** mis. `"Kurma Pilihan & Oleh-Oleh Haji Umroh • Siap Kirim"`.
- **Headline (H1) & Sub-headline:** Judul utama & deskripsi yang menekankan kurma pilihan, paket suvenir siap bagi, penyimpanan sejuk, dan kemasan rapi.
- **Dual CTA:**
  - **Primary CTA:** `"Lihat Katalog & Harga"` (scroll ke `#katalog-produk`).
  - **Secondary CTA:** `"Konsultasi Paket via WA"` (mengisi pesan otomatis dari `hero.secondaryCtaMessage`).
- **Micro Proof Line (3 poin dari CMS):** mis. `Penyimpanan Sejuk`, `Kemasan Rapi & Aman`, `Pengiriman Terjadwal`.
- **Showcase Card Kanan:** Foto `/images/ajwa.webp` (`loading="eager"`, `fetchPriority="high"`), badge kiri (`PILIHAN JAMAAH`), status kanan (`STOK SEGAR`), pin lokasi (`Madinah Al-Munawwarah`), rating & label favorit (`4.9` `(Pilihan Favorit)`), harga mulai per dus, dan CTA `"Lihat Opsi Dus"`.

### 3. Trust Metrics Bar (`src/components/sections/TrustMetrics.tsx`)
- Grid 4 kartu simetris (`2×2` di mobile, 4 kolom di desktop) dari `site_contents.trustMetrics`:
  1. `CURASI PILIHAN` — *Kualitas Terjaga*
  2. `SIAP BAGI` — *Kemasan Praktis*
  3. `PENYIMPANAN SEJUK` — *Tetap Empuk & Segar*
  4. `BEBAS BAGASI` — *0 kg Beban Koper*

### 4. Katalog Produk Pilihan (`src/components/sections/ProductCatalog.tsx`)
- **Filter Kategori Retail:** `Semua Produk`, `Kurma Premium`, `Kacang & Kismis`, `Cokelat & Suvenir`, `Air Zamzam & Herbal`.
- **Layout Kartu:** Swipe carousel di mobile dan grid hingga `4` kolom (`xl:grid-cols-4`) di desktop.
- **Isi Kartu Produk:**
  - Header kartu: `badgeText` produk dari DB (fallback `"PILIHAN TOKO"`) + badge stok real-time (`Stok Tersedia`, `Sisa X Unit`, atau `Stok Habis` tersinkron dengan inventori POS).
  - Gambar berdimensi eksplisit (`h-[175px] sm:h-[190px] xl:h-[175px]`, `loading="lazy"`) + pin asal (`product.origin`).
  - Baris rating (`product.rating` + `product.reviewsCount`) + status ketersediaan (`Siap Kirim` / `Stok Kosong`).
  - Pemilih varian kemasan (`250g`, `500g`, `1kg`, `Galon 5L`, dll.) beserta harga yang berubah dinamis + tombol pesan via WhatsApp per varian.
- **Strip Konsultasi Jumlah Banyak:** Banner di bawah katalog untuk kebutuhan acara pengajian, takjil masjid, dan tasyakuran.

### 5. Paket Oleh-Oleh Haji & Umroh (`src/components/sections/PackageBundles.tsx`)
- Toggle mode harga: **Paket Satuan (Eceran)** vs **Paket Jamaah (Min. 20 Dus)**.
- Menampilkan paket aktif dari tabel `package_bundles` (`Paket Barokah`, `Paket Madinah`, `Paket Sultan VIP`) berisi harga satuan/paket, deskripsi box, daftar isi, poin keunggulan, dan CTA WhatsApp yang mengisi tipe & estimasi paket otomatis.
- Dilengkapi catatan jadwal kirim sebelum kepulangan jamaah (H-2).

### 6. Keunggulan & Cara Pemesanan (`BentoAdvantages.tsx` & `OrderSteps.tsx`)
- **Bento Grid (`#standar-mutu`):** 4 kartu keunggulan (`Penyimpanan Sejuk`, `0 Kg Koper`, `Fleksibel Budget` dengan tombol konsultasi WA langsung, dan `Packing Rapi`).
- **3-Step Flow (`#alur-pemesanan`):** 3 langkah sederhana (`Pilih Katalog atau Paket Dus` → `Konfirmasi Jadwal via WhatsApp` → `Pengiriman Aman ke Rumah Anda`) disertai badge jam layanan admin.

### 7. Testimoni & FAQ (`src/components/sections/Testimonials.tsx` & `FAQSection.tsx`)
- Ditampilkan dalam section terpadu `#faq-testimoni` (`grid-cols-1 lg:grid-cols-12`):
  - **Kolom Kiri (`lg:col-span-5`):** Menampilkan `2` testimoni teratas yang berstatus `is_published = true` lengkap dengan rating bintang, badge `"Ulasan Pelanggan"`, kutipan, nama, peran, dan kota.
  - **Kolom Kanan (`lg:col-span-7`):** Accordion interaktif berisi hingga `4` FAQ teratas yang berstatus `is_published = true`, disertai CTA pertanyaan lanjutan via WhatsApp.

### 8. Final CTA, Footer & Floating Actions (`FinalCTA.tsx`, `Footer.tsx`, `FloatingActions.tsx`)
- **Final CTA:** Ajakan pemesanan, 3 poin jaminan realistis (`Respon Ramah & Cepat`, `Kemasan Rapi & Higienis`, `Nota Pesanan Jelas`), tombol WhatsApp & Google Maps, serta kartu Google Maps interaktif yang hanya memuat `<iframe>` saat tombol diklik (*zero initial third-party blocking*).
- **Footer (`#18221E`):** Logo `BrandLogo` (`surface="dark"`), tagline & badge kepercayaan dari CMS, navigasi anchor, jam operasional + link `"Lokasi Toko di Google Maps ↗"`, kontak WA/email, hak cipta, tautan `"Standar Mutu"`, `"Paket Oleh-Oleh"`, `"Alur Pengiriman"`, serta `"Login Staff"` menuju `/login`.
- **FloatingActions:** Tombol scroll-to-top + tombol WhatsApp mengambang di pojok kanan bawah.

## 4. Non-Functional & SEO/Deployment Requirements

- **WhatsApp Helper (`src/utils/whatsapp.ts`):** Menerima parameter toko dinamis dari `site_contents.general` (default `6281554431137`) dengan template pesan Bahasa Indonesia untuk order satuan, paket dus, atau konsultasi umum.
- **SPA Routing & Build (`vercel.json` & `vite.config.ts`):** `vercel.json` mengatur rewrite `/(.*) -> /index.html` agar akses langsung/refresh route SPA tidak `404`; `vite.config.ts` meng-inline bundle CSS lokal tanpa menghapus stylesheet Google Fonts (`Epilogue` & `Inter`).
- **Responsivitas & Performa:** Optimal pada `375px` hingga `1440px` tanpa horizontal page overflow; dimensi gambar eksplisit untuk menekan CLS; asset gambar di `/images/` menggunakan format `.webp`.
