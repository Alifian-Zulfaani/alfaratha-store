import React from 'react';
import { CmsPackageBundle } from '../../types';
import { formatIDR } from '../../utils/whatsapp';
import { CmsItemActionButtons, CmsListSectionHeader } from './CmsFormPrimitives';

interface BundlesTabViewProps {
  packageBundles: CmsPackageBundle[];
  activeBundleIds: Set<string>;
  onAdd: () => void;
  onEdit: (bundle: CmsPackageBundle) => void;
  onToggleActive: (bundle: CmsPackageBundle) => void;
  onDelete: (bundle: CmsPackageBundle) => void;
}

export const BundlesTabView: React.FC<BundlesTabViewProps> = ({
  packageBundles,
  activeBundleIds,
  onAdd,
  onEdit,
  onToggleActive,
  onDelete,
}) => (
  <section className="space-y-4">
    <CmsListSectionHeader
      title={`Slot Etalase Paket: ${activeBundleIds.size} dari maks 3 kolom tampil aktif`}
      description="Halaman depan menampilkan 3 paket aktif pertama berdasarkan urutan terkecil agar grid 3 kolom selalu sejajar."
      addLabel="Tambah Paket"
      onAdd={onAdd}
    />

    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
      {packageBundles.map((pkg) => {
        const isVisibleOnLanding = activeBundleIds.has(pkg.id);
        return (
          <div
            key={pkg.id}
            className={`bg-white border p-4 flex flex-col justify-between gap-4 ${
              pkg.isPopular ? 'border-2 border-[#3A6B5C]' : 'border-[#E2E8E5]'
            }`}
          >
            <div>
              <div className="flex items-start justify-between gap-2 pb-2.5 border-b border-[#E2E8E5]">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5 mb-1">
                    <span className="px-1.5 py-0.5 bg-[#F1F5F3] border border-[#E2E8E5] text-[10px] font-mono text-[#52605A]">
                      Urutan #{pkg.sortOrder}
                    </span>
                    {pkg.isPopular && (
                      <span className="px-1.5 py-0.5 bg-[#3A6B5C] text-white text-[10px] font-semibold">
                        FAVORIT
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
                        : pkg.isActive
                        ? 'Cadangan (>3)'
                        : 'Draft'}
                    </span>
                  </div>
                  <h3 className="font-headline text-base font-bold text-[#18221E] truncate">
                    {pkg.name}
                  </h3>
                  <p className="text-[11px] text-[#52605A] line-clamp-2 mt-0.5">
                    {pkg.boxDescription}
                  </p>
                </div>
              </div>

              <div className="py-2.5 flex items-baseline justify-between border-b border-[#E2E8E5] text-xs">
                <div>
                  <span className="text-[#52605A] block text-[10px] uppercase">
                    Harga Grosir Jamaah
                  </span>
                  <span className="font-headline font-bold text-base text-[#3A6B5C]">
                    {formatIDR(pkg.bulkPrice)}
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-[#52605A] block text-[10px] uppercase">Satuan</span>
                  <span className="font-mono font-semibold text-[#18221E]">
                    {formatIDR(pkg.singlePrice)}
                  </span>
                </div>
              </div>

              <ul className="mt-2.5 space-y-1 text-[11px] text-[#52605A]">
                {pkg.items.map((item, idx) => (
                  <li key={idx} className="truncate">
                    • {item}
                  </li>
                ))}
              </ul>
            </div>

            <CmsItemActionButtons
              isPublished={pkg.isActive}
              publishedLabel="Aktif"
              onTogglePublish={() => onToggleActive(pkg)}
              onEdit={() => onEdit(pkg)}
              onDelete={() => onDelete(pkg)}
              editAriaLabel={`Edit paket ${pkg.name}`}
              deleteAriaLabel={`Hapus paket ${pkg.name}`}
            />
          </div>
        );
      })}
    </div>
  </section>
);
