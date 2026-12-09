import React, { useEffect, useState } from 'react';
import { AlertCircle } from 'lucide-react';
import { CmsPackageBundle } from '../../types';
import { useStore } from '../../context/StoreContext';
import { useAsyncMutation } from '../../hooks/useAsyncMutation';
import { ModalShell } from '../ui/ModalShell';

interface PackageBundleModalProps {
  isOpen: boolean;
  editTarget: CmsPackageBundle | null;
  nextSortOrder: number;
  onClose: () => void;
}

export const PackageBundleModal: React.FC<PackageBundleModalProps> = ({
  isOpen,
  editTarget,
  nextSortOrder,
  onClose,
}) => {
  const { savePackageBundle } = useStore();

  const [name, setName] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [boxDescription, setBoxDescription] = useState('');
  const [singlePrice, setSinglePrice] = useState('45000');
  const [bulkPrice, setBulkPrice] = useState('36000');
  const [minBulkUnits, setMinBulkUnits] = useState('20');
  const [isPopular, setIsPopular] = useState(false);
  const [isActive, setIsActive] = useState(true);
  const [sortOrder, setSortOrder] = useState('0');
  const [itemsText, setItemsText] = useState('');
  const [bonusesText, setBonusesText] = useState('');
  const [targetAudience, setTargetAudience] = useState('');
  const { error, isSubmitting, resetStatus, failValidation, run } = useAsyncMutation();

  useEffect(() => {
    resetStatus();
    if (editTarget) {
      setName(editTarget.name);
      setSubtitle(editTarget.subtitle);
      setBoxDescription(editTarget.boxDescription);
      setSinglePrice(String(editTarget.singlePrice));
      setBulkPrice(String(editTarget.bulkPrice));
      setMinBulkUnits(String(editTarget.minBulkUnits));
      setIsPopular(Boolean(editTarget.isPopular));
      setIsActive(editTarget.isActive);
      setSortOrder(String(editTarget.sortOrder));
      setItemsText(editTarget.items.join('\n'));
      setBonusesText(editTarget.bonuses.join('\n'));
      setTargetAudience(editTarget.targetAudience);
    } else if (isOpen) {
      setName('');
      setSubtitle('Solusi Oleh-Oleh Jamaah');
      setBoxDescription('');
      setSinglePrice('50000');
      setBulkPrice('40000');
      setMinBulkUnits('20');
      setIsPopular(false);
      setIsActive(true);
      setSortOrder(String(nextSortOrder));
      setItemsText('Kurma Ajwa / Sukkari (± 60 gram)\nKismis Golden (± 30 gram)\nAir Zamzam Segel (80 ml)');
      setBonusesText('Box jinjing rapi anti penyok\nGratis kartu ucapan nama jamaah');
      setTargetAudience('Cocok untuk pembagian keluarga, tetangga, dan rekan kerja.');
    }
  }, [editTarget, isOpen, nextSortOrder, resetStatus]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const items = itemsText
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);
    const bonuses = bonusesText
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);

    if (items.length === 0) {
      failValidation('Masukkan minimal 1 baris isi paket.', 'Isian Paket Kosong');
      return;
    }
    if (items.length > 6) {
      failValidation(
        'Maksimal 6 item isian agar tinggi kartu etalase tetap seimbang.',
        'Batas Baris Isian'
      );
      return;
    }
    if (bonuses.length > 3) {
      failValidation(
        'Maksimal 3 poin bonus agar kartu tetap proporsional.',
        'Batas Baris Bonus'
      );
      return;
    }

    await run({
      action: () =>
        savePackageBundle({
          id: editTarget?.id,
          name,
          subtitle,
          boxDescription,
          singlePrice: Math.max(0, parseInt(singlePrice || '0', 10) || 0),
          bulkPrice: Math.max(0, parseInt(bulkPrice || '0', 10) || 0),
          minBulkUnits: Math.max(1, parseInt(minBulkUnits || '20', 10) || 20),
          isPopular,
          items,
          bonuses,
          targetAudience,
          isActive,
          sortOrder: Math.max(0, parseInt(sortOrder || '0', 10) || 0),
        }),
      fallbackError: 'Gagal menyimpan paket oleh-oleh.',
      errorTitle: 'Gagal Simpan Paket',
      successTitle: 'Paket Disimpan',
      successMessage: `Paket "${name.trim()}" berhasil ${editTarget ? 'diperbarui' : 'ditambahkan'}.`,
      onSuccess: onClose,
    });
  };

  return (
    <ModalShell
      isOpen={isOpen}
      onClose={onClose}
      isBusy={isSubmitting}
      titleId="cms-bundle-title"
      title={editTarget ? `Edit ${editTarget.name}` : 'Tambah Paket Oleh-Oleh'}
      subtitle="Tampilan publik mengunci maksimal 3 paket aktif agar grid tetap simetris."
      closeLabel="Tutup modal paket"
      maxWidthClass="max-w-2xl"
      footer={
        <div className="px-4 sm:px-5 py-3.5 bg-[#F8FAF9] border-t border-[#E2E8E5] flex items-center justify-end gap-2 shrink-0">
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            className="h-10 px-4 border border-[#E2E8E5] bg-white hover:bg-[#F1F5F3] disabled:opacity-50 text-xs font-semibold text-[#52605A] cursor-pointer transition-colors"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            form="cms-bundle-form"
            className="h-10 px-4 sm:px-5 bg-[#3A6B5C] hover:bg-[#2E5649] disabled:bg-[#7E8E87] disabled:cursor-not-allowed text-white text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap"
          >
            {isSubmitting ? 'Menyimpan...' : 'Simpan Paket'}
          </button>
        </div>
      }
    >

        <form id="cms-bundle-form" onSubmit={handleSubmit} className="p-4 sm:p-5 overflow-y-auto flex-1 space-y-4 text-xs">
          {error && (
            <div role="alert" className="p-3 bg-[#FFF5F5] border border-[#BA1A1A]/30 text-[#93000A] flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <div className="flex justify-between mb-1">
                <label
                  htmlFor="pkg-name"
                  className="text-[11px] font-semibold uppercase tracking-wider text-[#52605A]"
                >
                  Nama Paket
                </label>
                <span className="text-[10px] text-[#7E8E87]">{name.length}/40</span>
              </div>
              <input
                id="pkg-name"
                name="packageName"
                type="text"
                required
                maxLength={40}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Misal: Paket Madinah"
                className="w-full h-10 px-3 bg-[#F8FAF9] border border-[#E2E8E5] text-sm text-[#18221E] focus:outline-none focus:border-[#3A6B5C]"
              />
            </div>

            <div>
              <div className="flex justify-between mb-1">
                <label
                  htmlFor="pkg-subtitle"
                  className="text-[11px] font-semibold uppercase tracking-wider text-[#52605A]"
                >
                  Label Singkat (Atas Judul)
                </label>
                <span className="text-[10px] text-[#7E8E87]">{subtitle.length}/65</span>
              </div>
              <input
                id="pkg-subtitle"
                name="packageSubtitle"
                type="text"
                required
                maxLength={65}
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                placeholder="Misal: Solusi Praktis & Ekonomis"
                className="w-full h-10 px-3 bg-[#F8FAF9] border border-[#E2E8E5] text-sm text-[#18221E] focus:outline-none focus:border-[#3A6B5C]"
              />
            </div>

            <div className="sm:col-span-2">
              <div className="flex justify-between mb-1">
                <label
                  htmlFor="pkg-box-desc"
                  className="text-[11px] font-semibold uppercase tracking-wider text-[#52605A]"
                >
                  Deskripsi Kemasan Dus (Maks 2 Baris)
                </label>
                <span className="text-[10px] text-[#7E8E87]">{boxDescription.length}/120</span>
              </div>
              <input
                id="pkg-box-desc"
                name="boxDescription"
                type="text"
                required
                maxLength={120}
                value={boxDescription}
                onChange={(e) => setBoxDescription(e.target.value)}
                placeholder="Hardbox magnetik berlapis foil emas dengan sekat elegan..."
                className="w-full h-10 px-3 bg-[#F8FAF9] border border-[#E2E8E5] text-sm text-[#18221E] focus:outline-none focus:border-[#3A6B5C]"
              />
            </div>

            <div>
              <label
                htmlFor="pkg-single-price"
                className="block text-[11px] font-semibold uppercase tracking-wider text-[#52605A] mb-1"
              >
                Harga Satuan / Eceran (IDR)
              </label>
              <input
                id="pkg-single-price"
                name="singlePrice"
                type="number"
                min={0}
                required
                value={singlePrice}
                onChange={(e) => setSinglePrice(e.target.value)}
                className="w-full h-10 px-3 bg-[#F8FAF9] border border-[#E2E8E5] text-sm font-mono text-[#18221E] focus:outline-none focus:border-[#3A6B5C]"
              />
            </div>

            <div>
              <label
                htmlFor="pkg-bulk-price"
                className="block text-[11px] font-semibold uppercase tracking-wider text-[#52605A] mb-1"
              >
                Harga Paket Jamaah / Grosir (IDR)
              </label>
              <input
                id="pkg-bulk-price"
                name="bulkPrice"
                type="number"
                min={0}
                required
                value={bulkPrice}
                onChange={(e) => setBulkPrice(e.target.value)}
                className="w-full h-10 px-3 bg-[#F8FAF9] border border-[#E2E8E5] text-sm font-mono text-[#18221E] focus:outline-none focus:border-[#3A6B5C]"
              />
            </div>

            <div>
              <label
                htmlFor="pkg-min-bulk"
                className="block text-[11px] font-semibold uppercase tracking-wider text-[#52605A] mb-1"
              >
                Minimal Grosir (Dus)
              </label>
              <input
                id="pkg-min-bulk"
                name="minBulkUnits"
                type="number"
                min={1}
                required
                value={minBulkUnits}
                onChange={(e) => setMinBulkUnits(e.target.value)}
                className="w-full h-10 px-3 bg-[#F8FAF9] border border-[#E2E8E5] text-sm font-mono text-[#18221E] focus:outline-none focus:border-[#3A6B5C]"
              />
            </div>

            <div>
              <label
                htmlFor="pkg-sort-order"
                className="block text-[11px] font-semibold uppercase tracking-wider text-[#52605A] mb-1"
              >
                Urutan Tampil (Kiri → Kanan)
              </label>
              <input
                id="pkg-sort-order"
                name="sortOrder"
                type="number"
                min={0}
                required
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value)}
                className="w-full h-10 px-3 bg-[#F8FAF9] border border-[#E2E8E5] text-sm font-mono text-[#18221E] focus:outline-none focus:border-[#3A6B5C]"
              />
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="pkg-items-text"
                className="block text-[11px] font-semibold uppercase tracking-wider text-[#52605A] mb-1"
              >
                Isian Dus (1 Item per Baris • Maks 6 Baris)
              </label>
              <textarea
                id="pkg-items-text"
                name="itemsText"
                rows={4}
                required
                value={itemsText}
                onChange={(e) => setItemsText(e.target.value)}
                placeholder={'Kurma Ajwa Madinah (± 70 gram)\nKismis Golden (± 35 gram)'}
                className="w-full p-3 bg-[#F8FAF9] border border-[#E2E8E5] text-xs sm:text-sm text-[#18221E] focus:outline-none focus:border-[#3A6B5C]"
              />
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="pkg-bonuses-text"
                className="block text-[11px] font-semibold uppercase tracking-wider text-[#52605A] mb-1"
              >
                Bonus &amp; Keunggulan (1 Poin per Baris • Maks 3 Baris)
              </label>
              <textarea
                id="pkg-bonuses-text"
                name="bonusesText"
                rows={3}
                value={bonusesText}
                onChange={(e) => setBonusesText(e.target.value)}
                placeholder={'GRATIS Custom Kartu Ucapan Nama Jamaah\nPita satin eksklusif'}
                className="w-full p-3 bg-[#F8FAF9] border border-[#E2E8E5] text-xs sm:text-sm text-[#18221E] focus:outline-none focus:border-[#3A6B5C]"
              />
            </div>

            <div className="sm:col-span-2 flex flex-wrap gap-4 pt-1">
              <label
                htmlFor="pkg-is-popular"
                className="inline-flex items-center gap-2 cursor-pointer text-xs font-medium text-[#18221E]"
              >
                <input
                  id="pkg-is-popular"
                  name="isPopular"
                  type="checkbox"
                  checked={isPopular}
                  onChange={(e) => setIsPopular(e.target.checked)}
                  className="accent-[#3A6B5C] w-4 h-4"
                />
                <span>Tandai sebagai &ldquo;Pilihan Favorit Jamaah&rdquo; (maks 1 paket)</span>
              </label>

              <label
                htmlFor="pkg-is-active"
                className="inline-flex items-center gap-2 cursor-pointer text-xs font-medium text-[#18221E]"
              >
                <input
                  id="pkg-is-active"
                  name="isActive"
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="accent-[#3A6B5C] w-4 h-4"
                />
                <span>Tayangkan di Etalase Publik</span>
              </label>
            </div>
          </div>
        </form>
    </ModalShell>
  );
};
