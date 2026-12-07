# Design System & Visual Guidelines (DESIGN_SYSTEM.md)

## 1. Aesthetic Direction

- **Tema Utama:** Calm Organic Modernism & Crisp Editorial Minimalism (*Clean Sage Architecture*).
- **Geometri Tegas (Sharp Corners):** Seluruh komponen utama (tombol, kartu produk, input, modal, badge, dan tabel admin) menggunakan sudut tajam `rounded-none` (`border-radius: 0px`) dipadukan dengan garis pembatas hairline `1px solid #E2E8E5` agar tampilan terlihat rapi, terstruktur, dan mudah dipindai pada katalog maupun terminal kasir.
- **Aturan Warna Ketat:** Hindari warna hijau neon standar seperti `green-500` atau `emerald-500`. Gunakan palet sage, charcoal-forest, dan sand netral di bawah (kecuali `#25D366` khusus ikon/tombol mengambang WhatsApp agar langsung dikenali pengguna).
- **Shadow & Depth:** Hindari drop-shadow pekat. Gunakan shadow sangat halus seperti `shadow-[0_4px_20px_-2px_rgba(24,34,30,0.03..0.06)]`, `shadow-subtle` (`0 1px 3px rgba(24, 34, 30, 0.05)`), atau `shadow-hairline` (`0 0 0 1px #E2E8E5`).

## 2. Color Palette

### Surface & Neutral Tokens (`tailwind.config.js`)
- **Canvas / Background Primary:** `#F8FAF9` (`bg-[#F8FAF9]`) — Cool Off-White bersih dan nyaman di mata.
- **Surface Kartu / Lowest:** `#FFFFFF` (`bg-white`).
- **Surface Sekunder / Tint:** `#F1F5F3` (`bg-[#F1F5F3]`) untuk selang-seling section, header tabel, dan panel showcase.
- **Border Subtle & Variant:** `#E2E8E5` (`border-[#E2E8E5]`) dan `#C3C8C4` untuk garis putus-putus struk & kontrol segmented.
- **Text Primary (Deep Charcoal-Forest):** `#18221E` (`text-[#18221E]`).
- **Text Secondary (Muted Slate-Sage):** `#52605A` (`text-[#52605A]`).
- **Text Muted / Placeholder:** `#7E8E87` (`text-[#7E8E87]`).

### Brand, Accent & Dark Admin Tokens
- **Brand Secondary / Calm Eucalyptus:**
  - Default CTA / Active Surface: `#3A6B5C` (`bg-[#3A6B5C]`)
  - Hover State: `#2E5649` (`hover:bg-[#2E5649]`)
  - Soft Pill / Highlight Surface: `#E6EFEA` (`bg-[#E6EFEA]`) dengan teks `#2C5246`
  - Soft Mint Highlights (di atas latar gelap): `#B9EEDA`, `#9ED1BF`, dan teks `#DAE5DE`
- **Brand Tertiary / Soft Sand & Gold Accents:**
  - **Teks Peringatan & Badge Sand (WCAG AA `>= 4.5:1`):** **`#6F5330`** (`text-[#6F5330]` atau `bg-[#6F5330]` dengan teks putih) digunakan untuk seluruh teks status stok menipis, label `Grosir Tetap`, peringatan mutasi/kadaluarsa, dan toast warning di atas latar terang (`#FFFFFF`, `#F5EFE6`, `#FBF7F0`).
  - **Aksen Grafik & Ikon Dekoratif:** `#8C6D46` (garis/slice grafik Recharts HPP & kategori), `#C4841D` (ikon bintang), `#F5EFE6` / `#FBF7F0` (surface sand lembut), `#E6C093` (ikon pin pada latar gelap), dan border `#E8DCCF`.
- **Dark Sidebar & Footer Surfaces:** `#18221E` (`bg-[#18221E]`) dan `#0F1714` (header logo sidebar admin).
- **Semantic Alert / Danger / Out-of-Stock / Void:** `#BA1A1A` (`hover:bg-[#93000A]`), teks `#93000A` / `#BA1A1A`, dan surface lembut `#FFF5F5`.

## 3. Brand Identity, Manifest & Favicons

- **Komponen Logo Reusable:** `BrandLogo` (`src/components/ui/BrandLogo.tsx`) menampilkan aset **`public/logo-mark.webp`** (`96×96` WebP bertransparansi dengan interior krem tetap tajam untuk dukungan 2× Retina hingga slot `48×48`).
  - `surface="light"`: dirender langsung di atas latar terang (`Navbar`, `LoginPage`, `ReceiptModal`).
  - `surface="dark"`: dibungkus kontainer `bg-[#F8FAF9] border border-white/15 p-0.5` agar tepi hijau Rub el Hizb tetap kontras pada latar gelap (`Footer` `#18221E` dan `AdminLayout` sidebar `#0F1714`).
- **Set Favicon & Metadata (`public/` & `index.html`):** `/favicon.ico`, `/favicon.svg`, `/favicon-32x32.png`, `/favicon-16x16.png`, `/apple-touch-icon.png` (`180×180`), `/logo-192.png`, `/logo-512.png`, serta `/manifest.webmanifest` (`theme_color: #3A6B5C`).

## 4. Typography

- **Font Families (`index.html` Google Fonts non-blocking + `tailwind.config.js`):**
  - **Headline:** `'Epilogue', sans-serif` (`font-headline`) untuk H1, H2, H3, judul produk, nama brand, dan angka KPI.
  - **Body & UI:** `'Inter', system-ui, -apple-system, sans-serif` (`font-sans`).
  - **Monospace:** `font-mono` (`tabular` feel) untuk kode SKU, nomor faktur (`INV-YYMMDD-XXXXX`), dan nominal mata uang; sedangkan tampilan tanggal baca di tabel admin menggunakan `font-sans` dengan format Indonesia panjang (`30 Agustus 2027`) atau waktu WIB (`6 Des 2026, 20.06 WIB`).
- **Custom Type Tokens (`tailwind.config.js` & `src/index.css`):**
  - `.text-label-caps`: `Inter`, `0.6875rem` (`11px`), `font-semibold`, `tracking-[0.08em]`, `uppercase`.
  - `.text-label-code`: `Inter`, `0.75rem` (`12px`), `font-medium`, `tracking-[0.02em]`.
  - Scale tambahan: `display`, `headline-lg`, `headline-lg-mobile`, `headline-md`, `headline-sm`.

## 5. Layout, Aksesibilitas, Responsivitas & Performance Patterns

- **Container & Spacing:** `max-w-7xl mx-auto px-4 sm:px-6` pada storefront dengan padding section rapat `py-8 lg:py-12` (atau `py-6 sm:py-8` pada trust metrics) agar ritme antar section ringkas tanpa ruang kosong berlebih.
- **Header & Footer Polish:**
  - Navbar menggunakan efek kaca buram (`bg-[#F8FAF9]/90 backdrop-blur-md border-b border-[#E2E8E5]`, atau utilitas `.glass-header`) dengan *scroll-spy* link aktif dan penutupan drawer mobile via tombol `Escape` / klik luar.
  - Footer memberi ruang bawah (`pb-20 lg:pb-16`) agar tautan `"Login Staff"` tidak tertutup tombol mengambang `FloatingActions`.
- **Pola Modal, Toast & Tabel Konsisten:**
  - Seluruh dialog (`ProductDetailModal`, `ProductFormModal`, `StockAdjustmentModal`, `DeleteInventoryModal`, `VoidTransactionModal`, `ReceiptModal`, `ConfirmModal`, serta modal CMS) menerapkan `useAccessibleModal` (`role="dialog"`, `aria-modal="true"`, focus trap `Tab`/`Shift+Tab`, penutupan `Escape`, dan pemulihan fokus trigger).
  - Notifikasi global (`ToastViewport`) di-*lazy load* dan mendukung `prefers-reduced-motion` (`useReducedMotion`).
  - Kontrol pencarian + sort katalog serta paginasi admin (`TablePagination`) melengkapi `id`, `name`, dan `<label htmlFor>` eksplisit.
- **Responsive Breakpoints (`375px` Mobile, `768px` Tablet, `1440px` Desktop):**
  - Katalog Produk: swipe carousel horizontal (`snap-x snap-mandatory scrollbar-none`) di mobile dan grid `md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4` di desktop dengan ketinggian kartu seragam.
  - Kartu Paket Oleh-Oleh: swipe carousel di bawah `lg` dan grid `lg:grid-cols-3` simetris (`items-stretch`, maks 3 paket aktif).
  - Tabel Admin (mis. `Top 5 Produk Margin Tertinggi` di Dashboard, `Transaksi`, & `Inventori`): memakai `min-w-0` dan scroll kontainer internal agar bebas page overflow di `375px`.
- **Image Sizing, Progressive Render & Print Isolation:**
  - Kartu gambar memakai `object-cover` dengan dimensi tinggi CSS eksplisit dan atribut `width`/`height` HTML (`w-full h-[175px] sm:h-[190px] xl:h-[175px]` di katalog; `w-full h-28 sm:h-32` di POS) untuk menekan CLS. Gambar Hero (`/images/ajwa.webp`) menggunakan `loading="eager"`, `fetchPriority="high"`, serta `<link rel="preload" as="image" ... fetchpriority="high">` di `index.html`.
  - Katalog produk membatasi tampilan awal default ke `12` kartu (kelipatan bersih 2/3/4 kolom + tombol *Tampilkan Semua*) dan menunda mount `ProductCatalog` satu frame pasca-paint Hero (`requestAnimationFrame`) sehingga seluruh kartu ter-render penuh di screenshot maupun accessibility tree tanpa menunda Hero LCP.
  - Cetak struk memakai isolasi `@media print` pada `#receipt-print-root` (`max-width: 82mm`) di `src/index.css`.
