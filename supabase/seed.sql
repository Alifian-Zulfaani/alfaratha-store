-- Seed Products (26) & Variants (53) + Default CMS Packages, Testimonials & FAQs
-- Jalankan setelah seluruh migrasi (`20261126000001` s.d. `20261204000002`).

insert into public.products (
  id, name, category, origin, description, badge, badge_text,
  image_url, default_variant_index, features, rating, reviews_count, sort_order
) values
('kurma-ajwa-madinah', 'Kurma Ajwa Aliyah Madinah', 'kurma', 'Madinah Al-Munawwarah', 'Kurma Ajwa pilihan dengan tekstur empuk, kerutan rapat, dan rasa manis seimbang untuk konsumsi harian maupun suvenir.', 'best-seller', 'Best Seller', '/images/ajwa.webp', 0, array['Pilihan Ajwa Madinah Terkurasi', 'Tekstur Daging Lembut & Terjaga', 'Disimpan di Ruangan Sejuk & Higienis']::text[], 4.95, 348, 0),
('kurma-sukari-qassim', 'Kurma Sukari Rutob Al-Qassim', 'kurma', 'Al-Qassim, Arab Saudi', 'Dikenal sebagai kurma ratu, berdaging basah (rutob) karamel yang meleleh di mulut dengan rasa manis lembut alami.', 'favorit', 'Favorit Jamaah', '/images/sukkari.webp', 0, array['Rasa Manis Lembut Seperti Madu Karamel', 'Kualitas Segar & Terjaga', 'Sangat Disukai Orang Tua & Anak']::text[], 4.9, 289, 1),
('kurma-khalas-saad', 'Kurma Khalas Saad Premium', 'kurma', 'Uni Emirat Arab', 'Kurma khalas pilihan dengan tekstur kenyal legit, aroma khas karamel stabil, kemasan rapi masa kedaluwarsa panjang 2027.', 'favorit', 'Exp. 2027', '/images/khalas.webp', 0, array['Daging Tebal & Rasa Manis Pas', 'Higienis Press Pack Vacuum', 'Expired Panjang Tahun 2027']::text[], 4.8, 195, 2),
('kurma-tunis-madu', 'Kurma Tunis Madu & Bertangkai', 'kurma', 'Tunisia / Algeria', 'Kurma Deglet Noor bertangkai dengan tekstur kenyal madu, sedikit renyah, dan rasa manis sedang yang tidak enek.', 'premium', 'Tekstur Madu', '/images/tunis.webp', 0, array['Bentuk Lonjong Ramping Transparan Madu', 'Tekstur Renyah Legit Segar', 'Cocok untuk Sajian Tamu Eksklusif']::text[], 4.85, 164, 3),
('kurma-mesir-akram', 'Kurma Mesir (Akram & Golden River)', 'kurma', 'Lembah Nil, Mesir', 'Kurma semi-kering ekonomis berserat padat legit, sangat cocok untuk konsumsi harian, takjil, sedekah, dan suvenir massal.', 'terbatas', 'Hemat & Manis', '/images/mesir.webp', 1, array['Paling Ekonomis untuk Jamaah & Sedekah', 'Tekstur Daging Padat & Kenyal', 'Tersedia Eceran Maupun Kartonan']::text[], 4.75, 210, 4),
('kurma-ruthob-libya', 'Kurma Ruthob Libya Segar', 'kurma', 'Libya / Timur Tengah', 'Kurma muda segar krenyes-krenyes dengan rasa manis kesat alami yang menyegarkan, kaya enzim dan serat hidup.', 'favorit', 'Fresh Krenyes', '/images/ruthob.webp', 0, array['Panen Segar Krenyes Renyah', 'Sensasi Dingin Menyegarkan', 'Kaya Nutrisi Kesuburan & ASI Booster']::text[], 4.9, 142, 5),
('kurma-bam-diamond', 'Kurma Bam / Anggur (Diamond & Akram)', 'kurma', 'Bam, Iran', 'Kurma basah hitam pekat berdaging super lembut lumer seperti selai anggur dengan kelembapan tinggi, disimpan dingin.', 'premium', 'Lumer Lembut', '/images/bam.webp', 1, array['Daging Hitam Pekat Lumer di Lidah', 'Kadar Air Tinggi Lembut Alami', 'Disimpan di Ruang Sejuk & Higienis']::text[], 4.8, 118, 6),
('kurma-palmfruit', 'Kurma Palm Fruit Tunisia Box', 'kurma', 'Tozeur, Tunisia', 'Kurma bertangkai kemasan box eksklusif Palm Fruit asal Tunisia, higienis dan elegan dengan rasa manis madu alami.', 'premium', 'Box Tunisia', '/images/palmfruit.webp', 0, array['Kemasan Box Palm Fruit Bertangkai', 'Box Segel Rapi Elegan', 'Cocok untuk Parsel & Hantaran']::text[], 4.88, 97, 7),
('kurma-medjool-jumbo', 'Kurma Medjool Natural Jumbo', 'kurma', 'Jericho / California', 'Ukuran besar istimewa dengan daging tebal, lembut kenyal, dan serat halus manis alami.', 'premium', 'Ukuran Jumbo', '/images/medjool.webp', 0, array['Ukuran Besar Pilihan', 'Daging Tebal & Lembut', 'Cocok untuk Hantaran & Keluarga']::text[], 4.95, 167, 8),
('kacang-pistachio', 'Kacang Fustuk / Pistachio Panggang', 'kismis-kacang', 'Iran / California', 'Kacang fustuk pilihan kulit terbuka alami, dipanggang renyah dengan rasa gurih asin pas khas Timur Tengah.', 'best-seller', 'Gurih Renyah', '/images/pistachio.webp', 0, array['Kulit Mudah Dikupas Alami', 'Rasa Gurih Asin Sedap Tanpa Minyak', 'Kaya Lemak Sehat & Protein']::text[], 4.9, 224, 9),
('kacang-almond-selma', 'Kacang Almond Selma & Cangkang', 'kismis-kacang', 'California', 'Kacang almond panggang rasa susu (milk flavor), renyah gurih alami kaya vitamin E dan kalsium.', 'favorit', 'Panggang Susu', '/images/almond.webp', 0, array['Panggang Oven Harum Rasa Susu', 'Tersedia Kupas Bersih & Kulit Cangkang', 'Kaya Antioksidan & Vitamin E']::text[], 4.88, 153, 10),
('kacang-arab-humush', 'Kacang Arab Humush Panggang', 'kismis-kacang', 'Turki / Mesir', 'Kacang arab gurih empuk tidak keras, dipanggang bersih dengan rasa renyah asin seimbang khas oleh-oleh haji umroh.', 'favorit', 'Camilan Haji', '/images/kacang-arab.webp', 0, array['Renyah Gurih Tidak Keras di Gigi', 'Tradisi Oleh-Oleh Haji Wajib', 'Kemasan Tebal Higienis']::text[], 4.8, 275, 11),
('kacang-mete-wonogiri', 'Kacang Mete Wonogiri Utuh', 'kismis-kacang', 'Wonogiri, Jawa Tengah', 'Kacang mete utuh kering berukuran besar, gurih manis alami, tidak mudah hancur, dan dikemas higienis.', 'premium', 'Utuh Pilihan', '/images/mete.webp', 0, array['Kacang Mete Utuh Ukuran Besar', 'Rasa Gurih Manis Alami Renyah', 'Dikemas Rapi & Higienis']::text[], 4.92, 88, 12),
('kismis-golden', 'Kismis Manis Golden Jumbo', 'kismis-kacang', 'Iran / Turki', 'Kismis kuning keemasan berbulir montok bersih tanpa biji, dengan perpaduan rasa manis dan sedikit asam segar alami.', 'favorit', 'Kuning Montok', '/images/kismis.webp', 1, array['Bulir Kuning Emas Bersih', 'Tanpa Biji & Rasa Manis Segar', 'Praktis untuk Camilan Maupun Campuran Dus']::text[], 4.85, 198, 13),
('cokelat-truffle-mix', 'Cokelat Truffle Aneka Rasa (Mix)', 'cokelat-gift', 'Turki', 'Cokelat truffle Turki aneka rasa (hazelnut, susu, stroberi, cokelat pekat) dengan isi leleh lembut berbalut foil mewah.', 'best-seller', 'Cokelat Mix', '/images/truffle.webp', 0, array['Isi Krim Leleh Lumer di Mulut', 'Bungkus Foil Mewah Aneka Warna', 'Paling Disukai Kerabat & Anak-Anak']::text[], 4.9, 183, 14),
('cokelat-kerikil', 'Cokelat Kerikil Fanatik Makkah', 'cokelat-gift', 'Arab Saudi / Turki', 'Cokelat susu berbentuk batu kerikil warna-warni khas Makkah dengan tekstur renyah di luar dan manis lumer di dalam.', 'favorit', 'Ikon Oleh-Oleh', '/images/cokelat.webp', 0, array['Bentuk Unik Mirip Batu Kerikil Warna-Warni', 'Rasa Cokelat Susu Lezat Gurih Manis', 'Camilan Ikonik Wajib Oleh-Oleh Haji']::text[], 4.86, 231, 15),
('gift-3-sekat', 'Gift Mika 3 Sekat Eksklusif', 'cokelat-gift', 'Alfaratha Store', 'Paket mika 3 sekat praktis dan higienis berisi kombinasi Kurma pilihan, Kismis Manis, dan Kacang Pistachio renyah.', 'premium', 'Praktis Mewah', '/images/gift-sekat.webp', 0, array['3 Varian Favorit Dalam 1 Wadah Sekat', 'Kemasan Mika Bening Tebal Elegan', 'Siap Dibagikan Tanpa Repot Mengemas']::text[], 4.9, 76, 16),
('gift-hampers-suvenir', 'Gift Hampers Dus Suvenir Tanpa Zam-Zam', 'cokelat-gift', 'Alfaratha Store', 'Dus suvenir motif Menara Makkah isi Cokelat Truffle, Kismis, Kurma, Kacang Arab & botol kosong siap bagi.', 'best-seller', 'Paket Hemat', '/images/gift-hampers.webp', 0, array['Isi Lengkap Cokelat, Kurma, Kismis, Kacang Arab', 'Dus Menara Makkah Jinjing Cantik', 'Tersedia Eceran Maupun Grosir 100 Pcs']::text[], 4.95, 312, 17),
('zamzam-5l', 'Air Zam-Zam 5 Liter Galon Segel', 'zamzam-herbal', 'Makkah Al-Mukarramah', 'Air Zamzam kemasan galon kardus 5 liter tertutup rapat dan bersegel rapi untuk kebutuhan suvenir maupun keluarga.', 'best-seller', 'Galon Segel', '/images/zamzam.webp', 0, array['Kemasan Galon Kardus Segel Utuh', 'Praktis untuk Kebutuhan Acara & Jamaah', 'Disimpan Rapi & Terjaga Kebersihannya']::text[], 4.98, 420, 18),
('zamzam-botol-50ml', 'Air Zam-Zam Botol 50 ml Siap Bagi', 'zamzam-herbal', 'Makkah Al-Mukarramah', 'Air Zamzam kemasan botol mini ukuran 50 ml / 50 cc berlabel kaligrafi rapi dengan tutup bersegel, praktis langsung dibagikan.', 'favorit', 'Siap Bagi', '/images/zamzam-botol.webp', 0, array['Kemasan Botol Mini 50 ml Siap Bagi', 'Tutup Botol Bersegel Rapi Anti Tumpah', 'Praktis Langsung Dimasukkan ke Dus Oleh-Oleh']::text[], 4.9, 165, 19),
('botol-zamzam-kosong', 'Botol Kosong Zam-Zam 60 ml Tutup Segel', 'zamzam-herbal', 'Indonesia', 'Botol plastik bening tebal food-grade ukuran 60 ml dengan tutup ulir bersegel warna hijau untuk isi ulang Zamzam.', 'terbatas', 'Tutup Segel', '/images/botol-kosong.webp', 0, array['Bahan PET Food Grade Bening Tebal', 'Tutup Segel Ulir Rapat Sekali Kunci', 'Hemat untuk Pembagian Zamzam Sendiri']::text[], 4.82, 92, 20),
('madu-kashmir', 'Madu Kashmir Toples 1 Kg', 'zamzam-herbal', 'Lembah Kashmir', 'Madu floral dari nektar bunga lembah Kashmir dalam kemasan toples kaca higienis dengan rasa manis kental aromatik.', 'premium', 'Madu Floral', '/images/madu-kashmir.webp', 0, array['Nektar Bunga Liar Dataran Tinggi Kashmir', 'Tekstur Kental Bening Manis Aromatik', 'Kaya Enzim & Antioksidan Alami']::text[], 4.93, 71, 21),
('chia-seed', 'Chia Seed Toples 500 gr', 'zamzam-herbal', 'Timur Tengah / Meksiko', 'Biji chia seed hitam bersih dan rapi untuk campuran infused water kurma (nabeez), minuman madu, maupun menu sehat harian.', 'favorit', 'Superfood', '/images/chia-seed.webp', 0, array['Biji Chia Hitam Bersih & Rapi', 'Kaya Omega-3 & Serat', 'Cocok untuk Menu Sehat Nabeez & Madu']::text[], 4.87, 84, 22),
('garam-himalaya-himsalt', 'Garam Himalaya (Himsalt Refill)', 'zamzam-herbal', 'Pegunungan Himalaya', 'Garam kristal merah muda dalam kemasan pouch refill rapi 500 gr untuk kebutuhan dapur maupun minuman sehat.', 'terbatas', 'Mineral Alami', '/images/himsalt.webp', 0, array['Garam Kristal Merah Muda Halus', 'Kemasan Pouch Refill Rapi & Praktis', 'Cocok untuk Masakan Maupun Campuran Minuman']::text[], 4.89, 104, 23),
('paket-barokah-box', 'Paket Barokah Siap Bagi', 'paket', 'Alfaratha Store', 'Dus jinjing hemat isi Kurma Khalas, Kismis, Kacang Arab, dan Air Zamzam 80ml.', 'favorit', 'Paket Hemat', '/images/paket-barokah.webp', 0, array['Box jinjing anti penyok', 'Isi 4 item lengkap', 'Siap distribusi jamaah']::text[], 4.9, 214, 24),
('paket-madinah-box', 'Paket Madinah Box Eksklusif', 'paket', 'Alfaratha Store', 'Hardbox tenteng foil emas isi Kurma Sukkari/Ajwa, Kismis, Pistachio, Cokelat & Zamzam 80ml.', 'best-seller', 'Favorit Jamaah', '/images/gift-hampers.webp', 0, array['Gratis Custom Kartu Nama', 'Isi 5 item favorit', 'Garansi kemasan aman']::text[], 4.96, 389, 25)
on conflict (id) do nothing;

insert into public.product_variants (
  id, product_id, sku, label, price, cost_price, original_price,
  stock, min_stock, storage_location, expired_date, is_grosir_fixed, sort_order
) values
('ajwa-500g', 'kurma-ajwa-madinah', 'KRM-AJW-500', 'Kemasan 500 gr', 85000, 61200, null, 42, 10, 'Ruang Pendingin', '2027-08-31', false, 0),
('ajwa-1kg', 'kurma-ajwa-madinah', 'KRM-AJW-1000', 'Kemasan 1 Kg', 190000, 136800, null, 24, 8, 'Ruang Pendingin', '2027-08-31', false, 1),
('ajwa-1kg-vip', 'kurma-ajwa-madinah', 'KRM-AJW-VIP', 'Kemasan 1 Kg VIP', 200000, 144000, null, 12, 5, 'Ruang Pendingin', '2027-08-31', false, 2),
('sukari-1kg', 'kurma-sukari-qassim', 'KRM-SKR-1000', 'Kemasan 1 Kg', 65000, 46800, null, 18, 10, 'Ruang Pendingin', '2027-08-31', false, 0),
('sukari-3kg-hc', 'kurma-sukari-qassim', 'KRM-SKR-3K', 'Ember / Dus 3 Kg HC Grade A', 160000, 115200, null, 14, 5, 'Ruang Pendingin', '2027-08-31', false, 1),
('sukari-3kg-super', 'kurma-sukari-qassim', 'KRM-SKR-3KS', 'Dus 3 Kg Lebih (Super HC)', 170000, 122400, null, 9, 5, 'Ruang Pendingin', '2027-08-31', false, 2),
('khalas-1kg', 'kurma-khalas-saad', 'KRM-KHL-1000', 'Kemasan 1 Kg', 45000, 32400, null, 65, 15, 'Ruang Pendingin', '2027-08-31', false, 0),
('khalas-10kg', 'kurma-khalas-saad', 'KRM-KHL-10K', 'Dus Kartonan 10 Kg', 350000, 252000, null, 10, 4, 'Ruang Pendingin', '2027-08-31', true, 1),
('tunis-500g', 'kurma-tunis-madu', 'KRM-TNS-500', 'Kemasan 500 gr', 30000, 21600, null, 30, 10, 'Ruang Pendingin', '2027-08-31', false, 0),
('tunis-500g-albaraka', 'kurma-tunis-madu', 'KRM-TUNIS5-02', 'Kemasan 500 gr (Albaraka/Deglet)', 40000, 28800, null, 25, 5, 'Ruang Pendingin', '2027-08-31', false, 1),
('tunis-1kg', 'kurma-tunis-madu', 'KRM-TNS-1000', 'Kemasan 1 Kg', 65000, 46800, null, 22, 8, 'Ruang Pendingin', '2027-08-31', false, 2),
('tunis-5kg-algeria', 'kurma-tunis-madu', 'KRM-TUNIS5-04', 'Dus Kartonan 5 Kg (Algeria)', 280000, 201600, null, 25, 5, 'Ruang Pendingin', '2027-08-31', true, 3),
('mesir-500g', 'kurma-mesir-akram', 'KRM-MESIR5-01', 'Kemasan 500 gr', 17000, 12240, null, 25, 5, 'Ruang Pendingin', '2027-08-31', false, 0),
('mesir-1kg', 'kurma-mesir-akram', 'KRM-MSR-1000', 'Kemasan 1 Kg', 33000, 23760, null, 48, 12, 'Ruang Pendingin', '2027-08-31', false, 1),
('mesir-10kg-golden', 'kurma-mesir-akram', 'KRM-MESIR1-03', 'Kartonan 10 Kg (Golden River)', 240000, 172800, null, 25, 5, 'Ruang Pendingin', '2027-08-31', true, 2),
('mesir-10kg-akram', 'kurma-mesir-akram', 'KRM-MESIR1-04', 'Kartonan 10 Kg (Akram)', 255000, 183600, null, 25, 5, 'Ruang Pendingin', '2027-08-31', true, 3),
('ruthob-500g', 'kurma-ruthob-libya', 'KRM-RUTHOB-01', 'Kemasan 500 gr', 40000, 28800, null, 25, 5, 'Ruang Pendingin', '2027-08-31', false, 0),
('ruthob-ember-800g', 'kurma-ruthob-libya', 'KRM-RUTHOB-02', 'Kemasan Ember 800 gr', 60000, 43200, null, 25, 5, 'Ruang Pendingin', '2027-08-31', false, 1),
('ruthob-1kg', 'kurma-ruthob-libya', 'KRM-RUTHOB-03', 'Kemasan 1 Kg', 75000, 54000, null, 25, 5, 'Ruang Pendingin', '2027-08-31', false, 2),
('bam-500g', 'kurma-bam-diamond', 'KRM-BAM500-01', 'Kemasan 500 gr (Akram)', 44000, 31680, null, 25, 5, 'Ruang Pendingin', '2027-08-31', false, 0),
('bam-550g', 'kurma-bam-diamond', 'KRM-BAM-550', 'Kemasan 550 gr (Diamond)', 48000, 34560, null, 5, 8, 'Ruang Pendingin', '2027-08-31', false, 1),
('palmfruit-500g', 'kurma-palmfruit', 'KRM-PALMFR-01', 'Box Retail 500 gr', 58000, 41760, null, 25, 5, 'Ruang Pendingin', '2027-08-31', false, 0),
('medjool-500g', 'kurma-medjool-jumbo', 'KRM-MDJ-500', 'Kemasan 500 gr', 115000, 82800, null, 24, 8, 'Ruang Pendingin', '2027-08-31', false, 0),
('medjool-1kg', 'kurma-medjool-jumbo', 'KRM-MEDJOO-02', 'Kemasan 1 Kg', 220000, 158400, null, 25, 5, 'Ruang Pendingin', '2027-08-31', false, 1),
('pistachio-500g', 'kacang-pistachio', 'KCG-PST-500', 'Kemasan 500 gr', 110000, 79200, null, 38, 10, 'Gudang Kering', '2027-08-31', false, 0),
('pistachio-1kg', 'kacang-pistachio', 'KAC-PISTAC-02', 'Kemasan 1 Kg', 290000, 208800, null, 25, 5, 'Gudang Kering', '2027-08-31', false, 1),
('almond-500g-selma', 'kacang-almond-selma', 'KAC-ALMOND-01', 'Kupas Selma 500 gr', 90000, 64800, null, 25, 5, 'Gudang Kering', '2027-08-31', false, 0),
('almond-1kg-cangkang', 'kacang-almond-selma', 'KAC-ALMOND-02', 'Almond Cangkang 1 Kg', 180000, 129600, null, 25, 5, 'Gudang Kering', '2027-08-31', false, 1),
('arab-600g', 'kacang-arab-humush', 'KAC-ARAB60-01', 'Kemasan 600 gr', 40000, 28800, null, 25, 5, 'Gudang Kering', '2027-08-31', false, 0),
('arab-1kg', 'kacang-arab-humush', 'KAC-ARAB1K-02', 'Kemasan 1 Kg', 65000, 46800, null, 25, 5, 'Gudang Kering', '2027-08-31', false, 1),
('mete-1kg', 'kacang-mete-wonogiri', 'KAC-METE1K-01', 'Utuh Kering Besar 1 Kg', 160000, 115200, null, 25, 5, 'Gudang Kering', '2027-08-31', false, 0),
('kismis-500g', 'kismis-golden', 'KIS-KISMIS-01', 'Kemasan 500 gr', 48000, 34560, null, 25, 5, 'Gudang Kering', '2027-08-31', false, 0),
('kismis-1kg', 'kismis-golden', 'KCG-KSM-1000', 'Kemasan 1 Kg', 90000, 64800, null, 29, 10, 'Gudang Kering', '2027-08-31', false, 1),
('truffle-1kg-pouch', 'cokelat-truffle-mix', 'CKL-TRF-1000', 'Kemasan Pouch 1 Kg', 105000, 75600, null, 32, 10, 'Ruang Pendingin', '2027-08-31', false, 0),
('truffle-1kg-mix', 'cokelat-truffle-mix', 'COK-TRUFFL-02', 'Kemasan Mix 1 Kg+', 110000, 79200, null, 25, 5, 'Ruang Pendingin', '2027-08-31', false, 1),
('truffle-2kg-box', 'cokelat-truffle-mix', 'COK-TRUFFL-03', 'Box Dus Kurleb 2 Kg', 210000, 151200, null, 25, 5, 'Ruang Pendingin', '2027-08-31', false, 2),
('kerikil-500g', 'cokelat-kerikil', 'COK-KERIKI-01', 'Kemasan 500 gr', 50000, 36000, null, 25, 5, 'Ruang Pendingin', '2027-08-31', false, 0),
('kerikil-1kg', 'cokelat-kerikil', 'COK-KERIKI-02', 'Kemasan 1 Kg', 95000, 68400, null, 25, 5, 'Ruang Pendingin', '2027-08-31', false, 1),
('sekat-1pcs', 'gift-3-sekat', 'CKL-SKT-01', '1 Box Mika 3 Sekat', 38000, 27360, null, 4, 10, 'Etalase Toko', '2027-08-31', false, 0),
('hampers-1pcs', 'gift-hampers-suvenir', 'CKL-HMP-01', 'Satuan (1 Pcs Dus Lengkap)', 8500, 6120, null, 150, 30, 'Etalase Toko', '2027-08-31', false, 0),
('hampers-100pcs', 'gift-hampers-suvenir', 'CKL-HMP-100', 'Grosir 100 Pcs (Dus Lengkap)', 850000, 612000, null, 8, 3, 'Etalase Toko', '2027-08-31', true, 1),
('zamzam-galon-5l', 'zamzam-5l', 'ZAM-GLN-005', 'Galon Kardus 5 Liter', 380000, 273600, null, 4, 8, 'Gudang Palet', '2027-08-31', false, 0),
('zamzam-botol-1pcs', 'zamzam-botol-50ml', 'ZAM-BTL-050', 'Eceran 1 Botol (50 ml)', 5500, 3960, null, 350, 50, 'Etalase Toko', '2027-08-31', false, 0),
('zamzam-botol-100pcs', 'zamzam-botol-50ml', 'ZAM-BTL-100', 'Paket 100 Botol (50 ml)', 550000, 396000, null, 12, 4, 'Etalase Toko', '2027-08-31', true, 1),
('botol-kosong-25pcs', 'botol-zamzam-kosong', 'BOT-BOTOLK-01', '1 Ikat (Isi 25 Pcs)', 30000, 21600, null, 25, 5, 'Etalase Toko', '2027-08-31', false, 0),
('botol-kosong-100pcs', 'botol-zamzam-kosong', 'BOT-BOTOLK-02', '4 Ikat (Isi 100 Pcs)', 115000, 82800, null, 25, 5, 'Etalase Toko', '2027-08-31', true, 1),
('madu-kashmir-1kg', 'madu-kashmir', 'MAD-MADUKA-01', 'Toples Kaca 1 Kg', 160000, 115200, null, 25, 5, 'Etalase Toko', '2027-08-31', false, 0),
('chiaseed-500g', 'chia-seed', 'CHI-CHIASE-01', 'Kemasan Toples 500 gr', 30000, 21600, null, 25, 5, 'Etalase Toko', '2027-08-31', false, 0),
('himsalt-500g', 'garam-himalaya-himsalt', 'HRB-HMS-500', 'Pouch Refill 500 gr', 25000, 18000, null, 44, 10, 'Etalase Toko', '2027-08-31', false, 0),
('pkt-barokah-ecer', 'paket-barokah-box', 'PKT-BRK-01', 'Satuan / Dus', 32000, 21000, null, 85, 20, 'Etalase Toko', '2027-08-30', false, 0),
('pkt-barokah-jamaah', 'paket-barokah-box', 'PKT-BRK-20', 'Grosir (Min. 20)', 25000, 20000, null, 60, 15, 'Gudang Palet', '2027-08-30', true, 1),
('pkt-madinah-ecer', 'paket-madinah-box', 'PKT-MDN-01', 'Satuan / Dus', 58000, 38000, null, 120, 25, 'Etalase Toko', '2027-08-30', false, 0),
('pkt-madinah-jamaah', 'paket-madinah-box', 'PKT-MDN-20', 'Grosir (Min. 20)', 46000, 36000, null, 95, 20, 'Gudang Palet', '2027-08-30', true, 1)
on conflict (id) do nothing;

-- ==========================================
-- CMS SEED DATA: PAKET OLEH-OLEH, TESTIMONI & FAQ
-- ==========================================
insert into public.package_bundles (
  id, name, subtitle, box_description, single_price, bulk_price, min_bulk_units,
  is_popular, items, bonuses, target_audience, is_active, sort_order
) values
(
  'paket-barokah',
  'Paket Barokah',
  'Solusi Praktis & Ekonomis Suvenir Jamaah',
  'Dus jinjing eksklusif bermotif ornamen kaligrafi hijau sage & emas lembut.',
  32000, 25000, 20, false,
  array[
    'Kurma Khalas Pilihan (± 60 gram)',
    'Kismis Kuning Manis (± 30 gram)',
    'Kacang Arab Panggang Gurih (± 30 gram)',
    'Air Zamzam Botol Segel (80 ml)'
  ]::text[],
  array[
    'Box jinjing rapi dan kokoh',
    'Plastik pembungkus higienis kedap udara'
  ]::text[],
  'Sangat cocok untuk pembagian suvenir pengajian tasyakuran kepulangan & tetangga perumahan.',
  true, 0
),
(
  'paket-madinah',
  'Paket Madinah',
  'Paling Diminati Jamaah — Komposisi Lengkap & Mewah',
  'Hardbox magnetik / box tenteng mewah berlapis foil emas dengan sekat elegan.',
  58000, 46000, 20, true,
  array[
    'Kurma Sukkari Al-Qassim / Ajwa Madinah (± 70 gram)',
    'Kismis Golden Pilihan (± 35 gram)',
    'Kacang Pistachio (± 30 gram)',
    'Cokelat Kerikil (± 35 gram)',
    'Air Zamzam Botol Segel (80 ml)'
  ]::text[],
  array[
    'GRATIS Custom Kartu Ucapan Nama Jamaah Haji/Umroh',
    'Pita satin & tag "Haji/Umroh Mabrur"',
    'Dikemas rapi berlapis pelindung'
  ]::text[],
  'Pilihan utama keluarga jamaah untuk kerabat dekat, rekan kerja, dan tamu kehormatan.',
  true, 1
),
(
  'paket-sultan',
  'Paket Sultan VIP',
  'Hampers Premium Buah Tangan Eksekutif & Tokoh',
  'Box hampers kayu / rigid box beludru eksklusif dengan ornamen laser-cut premium.',
  165000, 132000, 20, false,
  array[
    'Kurma Ajwa Aliyah Madinah Pilihan (± 150 gram)',
    'Kacang Almond Panggang & Pistachio (± 100 gram)',
    'Madu Pilihan Kemasan Rapi (100 ml)',
    'Air Zamzam Botol Segel (150 ml)',
    'Sajadah Travel & Pouch',
    'Tasbih 33 Butir'
  ]::text[],
  array[
    'Hardbox mewah dengan pita beludru emas',
    'Kartu ucapan kaligrafi nama & doa pribadi',
    'Paperbag eksklusif Alfaratha Store'
  ]::text[],
  'Dirancang khusus untuk cinderamata pejabat, pimpinan kantor, dan keluarga inti jamaah.',
  true, 2
)
on conflict (id) do nothing;

insert into public.testimonials (
  id, author, role, city, rating, content, purchased_product, initials, is_published, sort_order
) values
('testi-1', 'Hj. Maryam Subagyo', 'Jamaah Umroh Reguler', 'Klaten', 5, 'Alhamdulillah kepulangan umroh kemarin jadi sangat tenang tanpa repot membawa banyak oleh-oleh di bagasi pesawat. Pesan Paket Madinah di Alfaratha, dusnya rapi, kartu namanya cantik, dan kurmanya lembut segar.', 'Paket Madinah + Kartu Ucapan', 'MS', true, 0),
('testi-2', 'Ust. Farhan Al-Habsyi', 'Pelanggan Tetap & Pengurus Majelis Taklim', 'Solo', 5, 'Sudah beberapa kali memesan kurma Ajwa dan Sukkari di Alfaratha. Kualitasnya terjaga, daging buahnya empuk manis alami, dan pengemasannya sangat rapi saat dikirim ke Solo.', 'Kurma Ajwa Aliyah & Sukkari Qassim', 'FA', true, 1),
('testi-3', 'H. Hendra Kusuma', 'Koordinator Rombongan Jamaah', 'Klaten', 5, 'Tahun ini keluarga besar kami pesan paket oleh-oleh di Alfaratha Store. Adminnya responsif membantu atur pilihan dus sesuai anggaran, dan semua paket diterima dalam kondisi rapi siap dibagikan.', 'Paket Barokah & Paket Madinah', 'HK', true, 2),
('testi-4', 'Aisyah Rahmania', 'Konsumen Kurma Harian', 'Yogyakarta', 5, 'Suka dengan kurma Ajwa dan Kismis Golden dari Alfaratha. Teksturnya enak dan kemasannya bersih tertutup rapat. Pelayanan WhatsApp-nya juga cepat dan ramah.', 'Kurma Ajwa & Kismis Golden', 'AR', true, 3)
on conflict (id) do nothing;

insert into public.faqs (
  id, question, answer, badge, is_published, sort_order
) values
('faq-1', 'Bagaimana kualitas Air Zamzam dan Kurma Ajwa di Alfaratha Store?', 'Kami memilih kurma dan oleh-oleh khas Timur Tengah dari pemasok terpercaya dengan stok yang rutin diperbarui dan disimpan di tempat sejuk. Air Zamzam dikemas rapi dan tertutup rapat sehingga praktis dan aman untuk dibagikan.', 'Informasi Produk', true, 0),
('faq-2', 'Berapa minimal pemesanan untuk paket dus oleh-oleh haji & umroh?', 'Untuk Paket Satuan (Eceran), Anda bisa memesan mulai dari 1 dus. Untuk mendapatkan Harga Paket Jamaah (lebih hemat), minimal pemesanan adalah 20 dus dan boleh campur varian paket sesuai kebutuhan.', 'Fleksibel', true, 1),
('faq-3', 'Apakah bisa request kartu ucapan dengan nama jamaah di dalam paket dus?', 'Bisa! Untuk pemesanan Paket Madinah, Paket Sultan, atau minimal 20 dus pada Paket Barokah, kami membantu mencetak kartu ucapan bertuliskan nama jamaah serta doa selamat datang & haji/umroh mabrur.', 'Gratis Desain', true, 2),
('faq-4', 'Bagaimana pengemasan saat pengiriman agar kurma dan dus tetap aman?', 'Semua kurma disimpan di tempat sejuk sebelum dikemas. Untuk pengiriman luar kota, kami membungkusnya dengan kardus tebal dan bubble wrap agar dus tidak mudah penyok selama perjalanan.', 'Pengemasan Rapi', true, 3),
('faq-5', 'Apakah bisa memesan paket atau stok kurma dalam jumlah banyak untuk acara?', 'Ya, kami melayani pemesanan jumlah banyak untuk acara pengajian, tasyakuran, takjil Ramadhan, maupun kebutuhan keluarga besar. Silakan hubungi admin WhatsApp kami untuk diskusi stok dan penawaran harga terbaik.', 'Pesanan Banyak', true, 4)
on conflict (id) do nothing;
