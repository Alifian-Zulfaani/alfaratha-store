import {
  CmsFaqItem,
  CmsPackageBundle,
  CmsTestimonial,
  SiteContentBundle,
} from '../types';
import { PACKAGE_BUNDLES_DATA } from './packages';
import { TESTIMONIALS_DATA } from './testimonials';
import { FAQS_DATA } from './faqs';

export const DEFAULT_PACKAGE_BUNDLES: CmsPackageBundle[] = PACKAGE_BUNDLES_DATA.map(
  (pkg, index) => ({
    ...pkg,
    isActive: true,
    sortOrder: index,
  })
);

export const DEFAULT_TESTIMONIALS: CmsTestimonial[] = TESTIMONIALS_DATA.map(
  (rev, index) => ({
    ...rev,
    isPublished: true,
    sortOrder: index,
  })
);

export const DEFAULT_FAQS: CmsFaqItem[] = FAQS_DATA.map((faq, index) => ({
  ...faq,
  isPublished: true,
  sortOrder: index,
}));

export const DEFAULT_SITE_CONTENT: SiteContentBundle = {
  general: {
    storeName: 'Alfaratha Store',
    tagline:
      'Kurma pilihan kualitas super dan oleh-oleh khas Tanah Suci yang dikemas rapi dan higienis.',
    whatsappNumber: '6281554431137',
    whatsappDisplay: '+62 815-5443-1137',
    email: 'admin@alfaratha.store',
    operatingHours: 'Senin – Minggu: 07:30 – 22:00 WIB',
    operatingHoursShort: '07.30 - 22.00 WIB',
    googleMapsUrl: 'https://maps.app.goo.gl/mFNWPrfMV3TEtqqV8',
    googleMapsEmbedUrl:
      'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3953.9308063519093!2d110.63708807390003!3d-7.690575276149168!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x2e7a41ca94925ae9%3A0xb527c0ee117b4d15!2sAlfaratha%20Kurma!5e0!3m2!1sen!2sid!4v1795354979337!5m2!1sen!2sid',
    footerBadge: 'Pilihan Terkurasi & Kemasan Rapi',
    footerStorageNote:
      'Penyimpanan sejuk dan higienis agar kurma tetap empuk, segar, dan terjaga kualitasnya.',
    floatingTooltip: 'Butuh bantuan? Chat kami',
    copyrightText: '© 2025 Alfaratha Store. Seluruh Hak Cipta Dilindungi.',
  },
  hero: {
    badgeText: 'Kurma Pilihan & Oleh-Oleh Haji Umroh • Siap Kirim',
    titlePrefix: 'Sedia Kurma Pilihan & Oleh-Oleh Haji Umroh',
    titleHighlight: 'Lengkap Tanpa Repot',
    description:
      'Dari Kurma Ajwa Madinah, Kismis Golden, hingga dus paket suvenir siap bagi. Penyimpanan sejuk dan kemasan rapi menjaga kualitas kurma tetap lembut, manis alami, dan higienis hingga tiba di rumah Anda.',
    primaryCtaLabel: 'Lihat Katalog & Harga',
    secondaryCtaLabel: 'Konsultasi Paket via WA',
    secondaryCtaMessage:
      'Halo Admin Alfaratha, saya ingin konsultasi paket oleh-oleh Haji/Umroh.',
    proofItems: [
      'Penyimpanan Sejuk',
      'Kemasan Rapi & Aman',
      'Pengiriman Terjadwal',
    ],
    showcaseBadge: 'PILIHAN JAMAAH',
    showcaseStatus: 'STOK SEGAR',
    showcaseImageUrl: '/images/ajwa.webp',
    showcaseLocation: 'Madinah Al-Munawwarah',
    showcaseTitle: 'Kurma Ajwa Aliyah Madinah',
    showcaseRating: '4.9',
    showcaseReviewCount: '(Pilihan Favorit)',
    showcaseDescription:
      'Kurma hitam pekat dengan daging buah empuk, serat halus, dan rasa manis alami yang pas untuk konsumsi harian maupun suvenir.',
    showcasePriceLabel: 'Mulai Dari',
    showcasePriceValue: 'Rp 32.000',
    showcasePriceUnit: '/ Dus Paket',
    showcaseCtaLabel: 'Lihat Opsi Dus',
  },
  trustMetrics: {
    items: [
      {
        iconName: 'shield',
        badge: 'KURASI PILIHAN',
        title: 'Kualitas Terjaga',
        desc: 'Setiap varian kurma dan camilan disortir rapi sebelum dikemas.',
      },
      {
        iconName: 'package',
        badge: 'SIAP BAGI',
        title: 'Kemasan Praktis',
        desc: 'Cocok untuk tasyakuran keluarga, pengajian, hingga rombongan jamaah.',
      },
      {
        iconName: 'snowflake',
        badge: 'PENYIMPANAN SEJUK',
        title: 'Tetap Empuk & Segar',
        desc: 'Disimpan di suhu sejuk yang terkontrol agar rasa dan tekstur tetap terjaga.',
      },
      {
        iconName: 'plane',
        badge: 'BEBAS BAGASI',
        title: '0 kg Beban Koper',
        desc: 'Paket dapat dikirim lebih awal agar siap sebelum jamaah pulang ke rumah.',
      },
    ],
  },
  bentoAdvantages: {
    eyebrow: 'Standar Mutu Alfaratha',
    heading: 'Kualitas Segar & Ketenangan Ibadah',
    subtitle: 'Penanganan rapi dan higienis dari pengemasan hingga sampai di rumah Anda.',
    cards: [
      {
        tag: 'PENYIMPANAN SEJUK',
        title: 'Kualitas Kurma Tetap Segar & Empuk',
        desc: 'Disimpan di ruangan sejuk dan wadah tertutup agar gula alami tidak mengkristal, daging buah tetap empuk, dan bebas hama.',
        footerLeft: 'Empuk & legit',
        footerRight: 'Kemasan higienis',
      },
      {
        tag: '0 KG KOPER',
        title: 'Fokus Ibadah, Tanpa Repot Bagasi',
        desc: 'Hindari risiko kelebihan bagasi bandara dan barang penyok di koper. Pesanan dapat diantar ke alamat rumah sebelum Anda mendarat.',
        footerLeft: 'Tiba Tepat Waktu',
        footerRight: 'Jadwal Fleksibel',
      },
      {
        tag: 'FLEKSIBEL BUDGET',
        title: 'Custom Paket Sesuai Anggaran',
        desc: 'Bebas padu-padan isian dus: kurma Sukkari/Ajwa, kismis, kacang pistachio, cokelat kerikil, tasbih, hingga botol Zamzam.',
        footerLeft: 'Mulai Rp 25.000/dus',
        footerRight: 'Konsultasi WA',
        waMessage: 'Halo Admin, saya ingin custom isian dus oleh-oleh sesuai budget.',
      },
      {
        tag: 'PACKING RAPI',
        title: 'Pengiriman Berlapis & Aman',
        desc: 'Dikemas rapi menggunakan kardus tebal dan bubble wrap pengaman agar botol serta kotak suvenir tetap terjaga hingga sampai tujuan.',
        footerLeft: 'Kardus Tebal',
        footerRight: 'Bubble Wrap Berlapis',
      },
    ],
  },
  orderSteps: {
    eyebrow: 'Tata Cara Pemesanan',
    heading: 'Mudah Dalam 3 Langkah Sederhana',
    hoursBadge: 'Layanan Admin Aktif: 07.30 - 22.00 WIB',
    steps: [
      {
        step: '01',
        num: '1',
        title: 'Pilih Katalog atau Paket Dus',
        desc: 'Tentukan jenis kurma, jumlah dus paket oleh-oleh, atau isian custom sesuai rencana jumlah tamu Anda.',
        isHighlight: false,
      },
      {
        step: '02',
        num: '2',
        title: 'Konfirmasi Jadwal via WhatsApp',
        desc: 'Admin menghitung total pesanan, ongkos kirim, serta konfirmasi penulisan nama jamaah pada kartu ucapan.',
        isHighlight: false,
      },
      {
        step: '03',
        num: '3',
        title: 'Pengiriman Aman ke Rumah Anda',
        desc: 'Paket dikemas rapi berlapis bubble wrap dan kardus tebal, siap dikirim sesuai jadwal kepulangan jamaah.',
        isHighlight: true,
      },
    ],
  },
  finalCta: {
    badge: 'Oleh-Oleh Haji & Umroh',
    heading: 'Sambut Hangat Keluarga & Tamu dengan Buah Tangan Terbaik.',
    description:
      'Tidak perlu tergesa-gesa berbelanja di sela ibadah Anda. Kunjungi toko kami langsung atau pesan antar dengan kemasan rapi sampai ke rumah.',
    primaryBtnLabel: 'Pesan Sekarang via WhatsApp',
    primaryWaMessage: 'Halo Alfaratha, saya ingin pesan paket oleh-oleh sekarang.',
    secondaryBtnLabel: 'Buka di Google Maps ↗',
    guarantees: [
      'Respon Ramah & Cepat',
      'Kemasan Rapi & Higienis',
      'Nota Pesanan Jelas',
    ],
    mapTitle: 'Alfaratha Kurma',
    mapBadge: 'Toko Alfaratha',
    mapCardTitle: 'Kunjungi Toko Alfaratha',
    mapCardDesc:
      'Silakan kunjungi toko kami untuk lihat koleksi kurma, cek kemasan dus, dan konsultasi paket langsung.',
    mapActionLabel: 'Tampilkan Peta Interaktif',
  },
  catalogHeaders: {
    productEyebrow: 'Pilihan Kurma & Oleh-Oleh',
    productHeading: 'Katalog Produk Pilihan Alfaratha',
    productSubtitle:
      'Tersedia dalam kemasan pouch higienis, box retail, hingga kartonan hemat.',
    wholesaleTitle: 'Butuh Pembelian Paket Banyak untuk Masjid atau Pengajian?',
    wholesaleSubtitle:
      'Konsultasikan kebutuhan jumlah dus untuk acara pengajian, takjil, dan tasyakuran keluarga.',
    wholesaleBtnLabel: 'Tanya Harga via WA',
    wholesaleWaMessage:
      'Halo Admin Alfaratha, saya ingin tanya daftar harga pembelian kurma & paket dalam jumlah banyak.',
    bundleEyebrow: 'Solusi Praktis Siap Bagi',
    bundleHeading: 'Paket Oleh-Oleh Haji & Umroh',
    bundleSubtitle:
      'Dus rapi siap dibagikan ke sanak keluarga & tetangga. Sudah termasuk air Zamzam dan gratis custom kartu nama kepulangan jamaah.',
    bundleScheduleNote:
      'Pesanan dapat dijadwalkan tiba H-2 sebelum kepulangan jamaah ke tanah air.',
    bundleScheduleLabel: 'Atur Jadwal Kirim',
    bundleScheduleMessage:
      'Halo Admin Alfaratha, saya ingin jadwalkan kirim paket oleh-oleh Haji/Umroh.',
    testimonialEyebrow: 'Cerita Pelanggan',
    testimonialHeading: 'Apa Kata Mereka?',
    testimonialSubtitle:
      'Pengalaman pelanggan yang memesan kurma dan paket suvenir di Alfaratha Store.',
    faqEyebrow: 'Pertanyaan Umum',
    faqHeading: 'Informasi Produk & Pemesanan',
    faqSubtitle: 'Jawaban ringkas seputar produk, kemasan, penyimpanan, dan pengiriman.',
    faqCtaPrompt: 'Punya pertanyaan seputar pilihan jenis kurma lainnya?',
    faqCtaLabel: 'Tanya Admin WA',
    faqWaMessage:
      'Halo Admin Alfaratha, saya punya pertanyaan spesifik seputar kurma & paket oleh-oleh.',
  },
};
