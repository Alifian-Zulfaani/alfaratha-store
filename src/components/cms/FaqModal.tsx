import React, { useState } from 'react';
import { AlertCircle } from 'lucide-react';
import { CmsFaqItem } from '../../types';
import { useStore } from '../../context/StoreContext';
import { useAsyncMutation } from '../../hooks/useAsyncMutation';
import { ModalShell } from '../ui/ModalShell';

interface FaqModalProps {
  isOpen: boolean;
  editTarget: CmsFaqItem | null;
  nextSortOrder: number;
  onClose: () => void;
}

interface FaqModalContentProps {
  editTarget: CmsFaqItem | null;
  nextSortOrder: number;
  onClose: () => void;
}

const FaqModalContent: React.FC<FaqModalContentProps> = ({
  editTarget,
  nextSortOrder,
  onClose,
}) => {
  const { saveFaq } = useStore();

  const [question, setQuestion] = useState(editTarget?.question ?? '');
  const [answer, setAnswer] = useState(editTarget?.answer ?? '');
  const [badge, setBadge] = useState(editTarget ? editTarget.badge || '' : 'Info Layanan');
  const [isPublished, setIsPublished] = useState(editTarget?.isPublished ?? true);
  const [sortOrder, setSortOrder] = useState(
    String(editTarget ? editTarget.sortOrder : nextSortOrder)
  );
  const { error, isSubmitting, run } = useAsyncMutation();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await run({
      action: () =>
        saveFaq({
          id: editTarget?.id,
          question,
          answer,
          badge: badge.trim() || undefined,
          isPublished,
          sortOrder: Math.max(0, parseInt(sortOrder || '0', 10) || 0),
        }),
      fallbackError: 'Gagal menyimpan FAQ.',
      errorTitle: 'Gagal Simpan FAQ',
      successTitle: 'FAQ Disimpan',
      successMessage: `Pertanyaan FAQ berhasil ${editTarget ? 'diperbarui' : 'ditambahkan'}.`,
      onSuccess: onClose,
    });
  };

  return (
    <ModalShell
      isOpen
      onClose={onClose}
      isBusy={isSubmitting}
      titleId="cms-faq-title"
      title={editTarget ? 'Edit Pertanyaan FAQ' : 'Tambah Pertanyaan FAQ Baru'}
      subtitle="4 FAQ aktif teratas tampil pada akordeon Landing Page."
      closeLabel="Tutup modal FAQ"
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
            form="cms-faq-form"
            className="h-10 px-4 sm:px-5 bg-[#3A6B5C] hover:bg-[#2E5649] disabled:bg-[#7E8E87] disabled:cursor-not-allowed text-white text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap"
          >
            {isSubmitting ? 'Menyimpan...' : 'Simpan FAQ'}
          </button>
        </div>
      }
    >

        <form id="cms-faq-form" onSubmit={handleSubmit} className="p-4 sm:p-5 overflow-y-auto flex-1 space-y-4 text-xs">
          {error && (
            <div role="alert" className="p-3 bg-[#FFF5F5] border border-[#BA1A1A]/30 text-[#93000A] flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <div className="flex justify-between mb-1">
              <label
                htmlFor="faq-question"
                className="text-[11px] font-semibold uppercase tracking-wider text-[#52605A]"
              >
                Pertanyaan
              </label>
              <span className="text-[10px] text-[#7E8E87]">{question.length}/120</span>
            </div>
            <input
              id="faq-question"
              name="question"
              type="text"
              required
              maxLength={120}
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Bagaimana cara penyimpanan kurma agar tetap awet dan empuk?"
              className="w-full h-10 px-3 bg-[#F8FAF9] border border-[#E2E8E5] text-sm text-[#18221E] focus:outline-none focus:border-[#3A6B5C]"
            />
          </div>

          <div>
            <div className="flex justify-between mb-1">
              <label
                htmlFor="faq-answer"
                className="text-[11px] font-semibold uppercase tracking-wider text-[#52605A]"
              >
                Jawaban Lengkap
              </label>
              <span className="text-[10px] text-[#7E8E87]">{answer.length}/450</span>
            </div>
            <textarea
              id="faq-answer"
              name="answer"
              rows={5}
              required
              maxLength={450}
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              placeholder="Penjelasan ringkas dan meyakinkan..."
              className="w-full p-3 bg-[#F8FAF9] border border-[#E2E8E5] text-sm text-[#18221E] focus:outline-none focus:border-[#3A6B5C]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="faq-badge"
                className="block text-[11px] font-semibold uppercase tracking-wider text-[#52605A] mb-1"
              >
                Tag Kategori (Opsional)
              </label>
              <input
                id="faq-badge"
                name="badge"
                type="text"
                maxLength={30}
                value={badge}
                onChange={(e) => setBadge(e.target.value)}
                placeholder="Info Produk & Kemasan"
                className="w-full h-10 px-3 bg-[#F8FAF9] border border-[#E2E8E5] text-sm text-[#18221E] focus:outline-none focus:border-[#3A6B5C]"
              />
            </div>

            <div>
              <label
                htmlFor="faq-sort-order"
                className="block text-[11px] font-semibold uppercase tracking-wider text-[#52605A] mb-1"
              >
                Urutan Tampil
              </label>
              <input
                id="faq-sort-order"
                name="sortOrder"
                type="number"
                min={0}
                required
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value)}
                className="w-full h-10 px-3 bg-[#F8FAF9] border border-[#E2E8E5] text-sm font-mono text-[#18221E] focus:outline-none focus:border-[#3A6B5C]"
              />
            </div>
          </div>

          <label
            htmlFor="faq-is-published"
            className="inline-flex items-center gap-2 cursor-pointer text-xs font-medium text-[#18221E]"
          >
            <input
              id="faq-is-published"
              name="isPublished"
              type="checkbox"
              checked={isPublished}
              onChange={(e) => setIsPublished(e.target.checked)}
              className="accent-[#3A6B5C] w-4 h-4"
            />
            <span>Publikasikan di Etalase</span>
          </label>
        </form>
    </ModalShell>
  );
};

export const FaqModal: React.FC<FaqModalProps> = ({
  isOpen,
  editTarget,
  nextSortOrder,
  onClose,
}) => {
  if (!isOpen) return null;
  return (
    <FaqModalContent
      key={editTarget?.id ?? 'new-faq'}
      editTarget={editTarget}
      nextSortOrder={nextSortOrder}
      onClose={onClose}
    />
  );
};
