import React, { useEffect } from 'react';
import { AlertCircle, Layers, Trash2 } from 'lucide-react';
import { NormalizedProduct, NormalizedProductVariant } from '../../types';
import { formatIDR } from '../../utils/whatsapp';
import { useAsyncMutation } from '../../hooks/useAsyncMutation';
import { ModalShell } from '../ui/ModalShell';

interface DeleteInventoryModalProps {
  target: { product: NormalizedProduct; variant: NormalizedProductVariant } | null;
  onClose: () => void;
  onDeleteVariant: (
    productId: string,
    variantId: string
  ) => Promise<{ ok: boolean; error?: string }>;
  onDeleteProduct: (productId: string) => Promise<{ ok: boolean; error?: string }>;
}

export const DeleteInventoryModal: React.FC<DeleteInventoryModalProps> = ({
  target,
  onClose,
  onDeleteVariant,
  onDeleteProduct,
}) => {
  const { error, isSubmitting: isDeleting, resetStatus, run } = useAsyncMutation();

  useEffect(() => {
    resetStatus();
  }, [target, resetStatus]);

  if (!target) {
    return (
      <ModalShell isOpen={false} onClose={onClose} titleId="delete-inventory-title">
        {null}
      </ModalShell>
    );
  }

  const { product, variant } = target;
  const hasMultipleVariants = product.variants.length > 1;

  const runAction = (
    fn: () => Promise<{ ok: boolean; error?: string }>,
    successTitle: string,
    successMsg: string
  ) =>
    run({
      action: fn,
      fallbackError: 'Gagal menghapus data dari inventori.',
      errorTitle: 'Gagal Menghapus',
      successTitle,
      successMessage: successMsg,
      onSuccess: onClose,
    });

  return (
    <ModalShell
      isOpen
      onClose={onClose}
      isBusy={isDeleting}
      titleId="delete-inventory-title"
      title={hasMultipleVariants ? 'Pilih Target Penghapusan' : 'Konfirmasi Hapus Produk'}
      headerIcon={<Trash2 className="w-4 h-4 text-[#BA1A1A] shrink-0" />}
      closeLabel="Tutup dialog hapus inventori"
      maxWidthClass="max-w-md"
      footer={
        <div className="px-5 py-3.5 bg-[#F8FAF9] border-t border-[#E2E8E5] flex items-center justify-end gap-2 shrink-0">
          <button
            type="button"
            disabled={isDeleting}
            onClick={onClose}
            className="h-9 px-4 border border-[#E2E8E5] bg-white hover:bg-[#F1F5F3] disabled:opacity-50 text-xs font-semibold text-[#52605A] cursor-pointer transition-colors"
          >
            Batal
          </button>
          {!hasMultipleVariants && (
            <button
              type="button"
              disabled={isDeleting}
              onClick={() =>
                void runAction(
                  () => onDeleteProduct(product.id),
                  'Produk Dihapus',
                  `Produk "${product.name}" berhasil dihapus dari inventori.`
                )
              }
              className="h-9 px-4 bg-[#BA1A1A] hover:bg-[#93000A] disabled:opacity-50 text-white text-xs font-semibold cursor-pointer transition-colors"
            >
              {isDeleting ? 'Menghapus...' : 'Ya, Hapus Produk'}
            </button>
          )}
        </div>
      }
    >

        {/* Body */}
        <div className="p-5 space-y-3 text-xs">
          {error && (
            <div
              role="alert"
              className="p-3 bg-[#FFF5F5] border border-[#BA1A1A]/30 text-[#93000A] flex items-start gap-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div className="p-3 bg-[#F8FAF9] border border-[#E2E8E5] space-y-1">
            <p className="text-sm font-semibold text-[#18221E]">{product.name}</p>
            <p className="text-[11px] font-mono text-[#52605A]">
              <span className="text-[#3A6B5C] font-semibold">{variant.sku}</span> •{' '}
              {variant.label} • {formatIDR(variant.price)}
            </p>
          </div>

          {hasMultipleVariants ? (
            <div className="space-y-2.5">
              <p className="text-[#52605A] leading-relaxed">
                Produk ini memiliki <strong className="text-[#18221E]">{product.variants.length} varian</strong>. Pilih apakah Anda hanya ingin menghapus varian ini saja atau menghapus seluruh produk induk beserta semua variannya:
              </p>

              <button
                type="button"
                disabled={isDeleting}
                onClick={() =>
                  void runAction(
                    () => onDeleteVariant(product.id, variant.id),
                    'Varian Dihapus',
                    `Varian "${variant.label}" (${variant.sku}) berhasil dihapus.`
                  )
                }
                className="w-full p-3 text-left border border-[#E2E8E5] hover:border-[#BA1A1A] bg-white hover:bg-[#FFF5F5] disabled:opacity-50 transition-colors cursor-pointer space-y-0.5"
              >
                <span className="block font-semibold text-[#BA1A1A] flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5" />
                  <span>Hapus Varian Ini Saja ({variant.label})</span>
                </span>
                <span className="block text-[11px] text-[#52605A]">
                  {product.variants.length - 1} varian lainnya tetap aktif di kasir POS &amp; etalase.
                </span>
              </button>

              <button
                type="button"
                disabled={isDeleting}
                onClick={() =>
                  void runAction(
                    () => onDeleteProduct(product.id),
                    'Produk Dihapus',
                    `Produk "${product.name}" beserta seluruh variannya telah dihapus.`
                  )
                }
                className="w-full p-3 text-left border border-[#BA1A1A]/40 bg-[#FFF5F5] hover:bg-[#BA1A1A] text-[#93000A] hover:text-white disabled:opacity-50 transition-colors cursor-pointer space-y-0.5 group"
              >
                <span className="block font-semibold flex items-center gap-1.5">
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Hapus Seluruh Produk ({product.variants.length} Varian)</span>
                </span>
                <span className="block text-[11px] opacity-90">
                  Menghapus produk induk dan seluruh variannya secara permanen.
                </span>
              </button>
            </div>
          ) : (
            <p className="text-[#52605A] leading-relaxed">
              Varian ini merupakan satu-satunya kemasan pada produk{' '}
              <strong className="text-[#18221E]">{product.name}</strong>. Menghapusnya akan
              Tindakan ini tidak dapat dibatalkan.
            </p>
          )}
        </div>
    </ModalShell>
  );
};
