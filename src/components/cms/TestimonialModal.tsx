import React, { useState } from 'react';
import { AlertCircle } from 'lucide-react';
import { CmsTestimonial } from '../../types';
import { useStore } from '../../context/StoreContext';
import { useAsyncMutation } from '../../hooks/useAsyncMutation';
import { ModalShell } from '../ui/ModalShell';

interface TestimonialModalProps {
  isOpen: boolean;
  editTarget: CmsTestimonial | null;
  nextSortOrder: number;
  onClose: () => void;
}

interface TestimonialModalContentProps {
  editTarget: CmsTestimonial | null;
  nextSortOrder: number;
  onClose: () => void;
}

const TestimonialModalContent: React.FC<TestimonialModalContentProps> = ({
  editTarget,
  nextSortOrder,
  onClose,
}) => {
  const { saveTestimonial } = useStore();

  const [author, setAuthor] = useState(editTarget?.author ?? '');
  const [role, setRole] = useState(editTarget?.role ?? 'Jamaah Umroh');
  const [city, setCity] = useState(editTarget?.city ?? 'Surabaya');
  const [rating, setRating] = useState(String(editTarget ? editTarget.rating : 5));
  const [content, setContent] = useState(editTarget?.content ?? '');
  const [purchasedProduct, setPurchasedProduct] = useState(
    editTarget?.purchasedProduct ?? 'Paket Madinah Box'
  );
  const [isPublished, setIsPublished] = useState(editTarget?.isPublished ?? true);
  const [sortOrder, setSortOrder] = useState(
    String(editTarget ? editTarget.sortOrder : nextSortOrder)
  );
  const { error, isSubmitting, run } = useAsyncMutation();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await run({
      action: () =>
        saveTestimonial({
          id: editTarget?.id,
          author,
          role,
          city,
          rating: Math.min(5, Math.max(1, parseInt(rating || '5', 10) || 5)),
          content,
          purchasedProduct,
          isPublished,
          sortOrder: Math.max(0, parseInt(sortOrder || '0', 10) || 0),
        }),
      fallbackError: 'Gagal menyimpan testimoni.',
      errorTitle: 'Gagal Simpan Testimoni',
      successTitle: 'Testimoni Disimpan',
      successMessage: `Testimoni dari "${author.trim()}" berhasil ${editTarget ? 'diperbarui' : 'ditambahkan'}.`,
      onSuccess: onClose,
    });
  };

  return (
    <ModalShell
      isOpen
      onClose={onClose}
      isBusy={isSubmitting}
      titleId="cms-testi-title"
      title={editTarget ? `Edit Testimoni • ${editTarget.author}` : 'Tambah Testimoni Jamaah'}
      subtitle="2 testimoni aktif teratas tampil berdampingan dengan FAQ di Landing Page."
      closeLabel="Tutup modal testimoni"
      maxWidthClass="max-w-lg"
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
            form="cms-testi-form"
            className="h-10 px-4 sm:px-5 bg-[#3A6B5C] hover:bg-[#2E5649] disabled:bg-[#7E8E87] disabled:cursor-not-allowed text-white text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap"
          >
            {isSubmitting ? 'Menyimpan...' : 'Simpan Testimoni'}
          </button>
        </div>
      }
    >

        <form id="cms-testi-form" onSubmit={handleSubmit} className="p-4 sm:p-5 overflow-y-auto flex-1 space-y-4 text-xs">
          {error && (
            <div role="alert" className="p-3 bg-[#FFF5F5] border border-[#BA1A1A]/30 text-[#93000A] flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <div className="flex justify-between mb-1">
                <label
                  htmlFor="testi-author"
                  className="text-[11px] font-semibold uppercase tracking-wider text-[#52605A]"
                >
                  Nama Jamaah / Pelanggan
                </label>
                <span className="text-[10px] text-[#7E8E87]">{author.length}/45</span>
              </div>
              <input
                id="testi-author"
                name="author"
                type="text"
                required
                maxLength={45}
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                placeholder="Misal: Hj. Maryam Subagyo"
                className="w-full h-10 px-3 bg-[#F8FAF9] border border-[#E2E8E5] text-sm text-[#18221E] focus:outline-none focus:border-[#3A6B5C]"
              />
            </div>

            <div>
              <div className="flex justify-between mb-1">
                <label
                  htmlFor="testi-role"
                  className="text-[11px] font-semibold uppercase tracking-wider text-[#52605A]"
                >
                  Peran / Keterangan
                </label>
                <span className="text-[10px] text-[#7E8E87]">{role.length}/50</span>
              </div>
              <input
                id="testi-role"
                name="role"
                type="text"
                required
                maxLength={50}
                value={role}
                onChange={(e) => setRole(e.target.value)}
                placeholder="Jamaah Umroh Reguler"
                className="w-full h-10 px-3 bg-[#F8FAF9] border border-[#E2E8E5] text-sm text-[#18221E] focus:outline-none focus:border-[#3A6B5C]"
              />
            </div>

            <div>
              <div className="flex justify-between mb-1">
                <label
                  htmlFor="testi-city"
                  className="text-[11px] font-semibold uppercase tracking-wider text-[#52605A]"
                >
                  Kota Asal
                </label>
                <span className="text-[10px] text-[#7E8E87]">{city.length}/35</span>
              </div>
              <input
                id="testi-city"
                name="city"
                type="text"
                required
                maxLength={35}
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Surabaya"
                className="w-full h-10 px-3 bg-[#F8FAF9] border border-[#E2E8E5] text-sm text-[#18221E] focus:outline-none focus:border-[#3A6B5C]"
              />
            </div>

            <div>
              <label
                htmlFor="testi-rating"
                className="block text-[11px] font-semibold uppercase tracking-wider text-[#52605A] mb-1"
              >
                Rating Bintang
              </label>
              <select
                id="testi-rating"
                name="rating"
                value={rating}
                onChange={(e) => setRating(e.target.value)}
                className="w-full h-10 px-3 bg-[#F8FAF9] border border-[#E2E8E5] text-sm text-[#18221E] focus:outline-none focus:border-[#3A6B5C]"
              >
                <option value="5">5 Bintang (★★★★★)</option>
                <option value="4">4 Bintang (★★★★)</option>
                <option value="3">3 Bintang (★★★)</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="testi-sort-order"
                className="block text-[11px] font-semibold uppercase tracking-wider text-[#52605A] mb-1"
              >
                Urutan Tampil
              </label>
              <input
                id="testi-sort-order"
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
              <div className="flex justify-between mb-1">
                <label
                  htmlFor="testi-content"
                  className="text-[11px] font-semibold uppercase tracking-wider text-[#52605A]"
                >
                  Kutipan Ulasan Jamaah
                </label>
                <span className="text-[10px] text-[#7E8E87]">{content.length}/290</span>
              </div>
              <textarea
                id="testi-content"
                name="content"
                rows={4}
                required
                maxLength={290}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Alhamdulillah kepulangan umroh kemarin sangat tenang..."
                className="w-full p-3 bg-[#F8FAF9] border border-[#E2E8E5] text-sm text-[#18221E] focus:outline-none focus:border-[#3A6B5C]"
              />
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="testi-purchased-product"
                className="block text-[11px] font-semibold uppercase tracking-wider text-[#52605A] mb-1"
              >
                Catatan Produk yang Dibeli (Internal CMS)
              </label>
              <input
                id="testi-purchased-product"
                name="purchasedProduct"
                type="text"
                maxLength={80}
                value={purchasedProduct}
                onChange={(e) => setPurchasedProduct(e.target.value)}
                placeholder="120 Box Paket Madinah"
                className="w-full h-10 px-3 bg-[#F8FAF9] border border-[#E2E8E5] text-sm text-[#18221E] focus:outline-none focus:border-[#3A6B5C]"
              />
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="testi-is-published"
                className="inline-flex items-center gap-2 cursor-pointer text-xs font-medium text-[#18221E]"
              >
                <input
                  id="testi-is-published"
                  name="isPublished"
                  type="checkbox"
                  checked={isPublished}
                  onChange={(e) => setIsPublished(e.target.checked)}
                  className="accent-[#3A6B5C] w-4 h-4"
                />
                <span>Publikasikan di Etalase</span>
              </label>
            </div>
          </div>
        </form>
    </ModalShell>
  );
};

export const TestimonialModal: React.FC<TestimonialModalProps> = ({
  isOpen,
  editTarget,
  nextSortOrder,
  onClose,
}) => {
  if (!isOpen) return null;
  return (
    <TestimonialModalContent
      key={editTarget?.id ?? 'new-testimonial'}
      editTarget={editTarget}
      nextSortOrder={nextSortOrder}
      onClose={onClose}
    />
  );
};
