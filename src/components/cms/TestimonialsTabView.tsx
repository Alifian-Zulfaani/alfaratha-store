import React from 'react';
import { Star } from 'lucide-react';
import { CmsTestimonial } from '../../types';
import { CmsItemActionButtons, CmsListSectionHeader } from './CmsFormPrimitives';

interface TestimonialsTabViewProps {
  testimonials: CmsTestimonial[];
  activeTestiIds: Set<string>;
  onAdd: () => void;
  onEdit: (testimonial: CmsTestimonial) => void;
  onTogglePublish: (testimonial: CmsTestimonial) => void;
  onDelete: (testimonial: CmsTestimonial) => void;
}

export const TestimonialsTabView: React.FC<TestimonialsTabViewProps> = ({
  testimonials,
  activeTestiIds,
  onAdd,
  onEdit,
  onTogglePublish,
  onDelete,
}) => (
  <section className="space-y-4">
    <CmsListSectionHeader
      title={`Slot Testimoni Etalase: ${activeTestiIds.size} dari maks 2 kartu aktif teratas`}
      description="2 testimoni aktif urutan teratas otomatis tampil sejajar kolom FAQ di halaman depan."
      addLabel="Tambah Testimoni"
      onAdd={onAdd}
    />

    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {testimonials.map((rev) => {
        const isVisibleOnLanding = activeTestiIds.has(rev.id);
        return (
          <div
            key={rev.id}
            className="bg-white border border-[#E2E8E5] p-4 flex flex-col justify-between gap-3"
          >
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#E2E8E5] mb-2.5">
                <div className="flex items-center gap-1 text-[#C4841D]">
                  {Array.from({ length: rev.rating }).map((_, idx) => (
                    <Star key={idx} className="w-3.5 h-3.5 fill-[#C4841D]" />
                  ))}
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="px-1.5 py-0.5 bg-[#F1F5F3] border border-[#E2E8E5] text-[10px] font-mono text-[#52605A]">
                    #{rev.sortOrder}
                  </span>
                  <span
                    className={`px-1.5 py-0.5 text-[10px] font-semibold ${
                      isVisibleOnLanding
                        ? 'bg-[#E6EFEA] text-[#2C5246]'
                        : 'bg-[#F5EFE6] text-[#6F5330]'
                    }`}
                  >
                    {isVisibleOnLanding
                      ? 'Tampil di Etalase'
                      : rev.isPublished
                      ? 'Arsip (>2)'
                      : 'Draft'}
                  </span>
                </div>
              </div>

              <p className="text-xs text-[#18221E] italic leading-relaxed">
                &ldquo;{rev.content}&rdquo;
              </p>
              <p className="text-[11px] font-semibold text-[#18221E] mt-2">
                {rev.author} —{' '}
                <span className="font-normal text-[#52605A]">
                  {rev.role} ({rev.city})
                </span>
              </p>
            </div>

            <CmsItemActionButtons
              isPublished={rev.isPublished}
              onTogglePublish={() => onTogglePublish(rev)}
              onEdit={() => onEdit(rev)}
              onDelete={() => onDelete(rev)}
              editAriaLabel={`Edit testimoni ${rev.author}`}
              deleteAriaLabel={`Hapus testimoni ${rev.author}`}
            />
          </div>
        );
      })}
    </div>
  </section>
);
