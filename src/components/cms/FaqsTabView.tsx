import React from 'react';
import { CmsFaqItem } from '../../types';
import { CmsItemActionButtons, CmsListSectionHeader } from './CmsFormPrimitives';

interface FaqsTabViewProps {
  faqs: CmsFaqItem[];
  activeFaqIds: Set<string>;
  onAdd: () => void;
  onEdit: (faq: CmsFaqItem) => void;
  onTogglePublish: (faq: CmsFaqItem) => void;
  onDelete: (faq: CmsFaqItem) => void;
}

export const FaqsTabView: React.FC<FaqsTabViewProps> = ({
  faqs,
  activeFaqIds,
  onAdd,
  onEdit,
  onTogglePublish,
  onDelete,
}) => (
  <section className="space-y-4">
    <CmsListSectionHeader
      title={`Slot FAQ Etalase: ${activeFaqIds.size} dari maks 4 pertanyaan aktif teratas`}
      description="4 FAQ aktif urutan terkecil tampil di akordeon Landing Page agar tinggi section seimbang dengan Testimoni."
      addLabel="Tambah FAQ"
      onAdd={onAdd}
    />

    <div className="space-y-3">
      {faqs.map((faq) => {
        const isVisibleOnLanding = activeFaqIds.has(faq.id);
        return (
          <div key={faq.id} className="bg-white border border-[#E2E8E5] p-4 space-y-2.5">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5 mb-1">
                  <span className="px-1.5 py-0.5 bg-[#F1F5F3] border border-[#E2E8E5] text-[10px] font-mono text-[#52605A]">
                    #{faq.sortOrder}
                  </span>
                  {faq.badge && (
                    <span className="px-1.5 py-0.5 bg-[#F1F5F3] text-[#3A6B5C] text-[10px] font-semibold">
                      {faq.badge}
                    </span>
                  )}
                  <span
                    className={`px-1.5 py-0.5 text-[10px] font-semibold ${
                      isVisibleOnLanding
                        ? 'bg-[#E6EFEA] text-[#2C5246]'
                        : 'bg-[#F5EFE6] text-[#6F5330]'
                    }`}
                  >
                    {isVisibleOnLanding
                      ? 'Tampil di Etalase'
                      : faq.isPublished
                      ? 'Arsip (>4)'
                      : 'Draft'}
                  </span>
                </div>
                <h3 className="font-headline text-sm sm:text-base font-semibold text-[#18221E]">
                  {faq.question}
                </h3>
                <p className="text-xs text-[#52605A] mt-1 leading-relaxed">{faq.answer}</p>
              </div>

              <CmsItemActionButtons
                isPublished={faq.isPublished}
                onTogglePublish={() => onTogglePublish(faq)}
                onEdit={() => onEdit(faq)}
                onDelete={() => onDelete(faq)}
                editAriaLabel={`Edit FAQ ${faq.question}`}
                deleteAriaLabel={`Hapus FAQ ${faq.question}`}
                containerClassName="flex items-center gap-1.5 shrink-0 pt-2 sm:pt-0"
              />
            </div>
          </div>
        );
      })}
    </div>
  </section>
);
