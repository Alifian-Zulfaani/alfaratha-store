import React, { useEffect, useState } from 'react';
import { AlertCircle, Layers, Trash2, X } from 'lucide-react';
import { NormalizedProduct, NormalizedProductVariant } from '../../types';
import { formatIDR } from '../../utils/whatsapp';
import { useToast } from '../../context/ToastContext';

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
  const { toast } = useToast();
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setError('');
    setIsDeleting(false);
  }, [target]);

  useEffect(() => {
    if (!target) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isDeleting) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [target, isDeleting, onClose]);

  if (!target) return null;

  const { product, variant } = target;
  const hasMultipleVariants = product.variants.length > 1;

  const runAction = async (
    fn: () => Promise<{ ok: boolean; error?: string }>,
    successTitle: string,
    successMsg: string
  ) => {
    if (isDeleting) return;
    setError('');
    setIsDeleting(true);
    try {
      const res = await fn();
      if (!res.ok) {
        const msg = res.error || 'Gagal menghapus data dari inventori.';
        setError(msg);
        toast.error(msg, { title: 'Gagal Menghapus' });
        return;
      }
      toast.success(successMsg, { title: successTitle });
      onClose();
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 !mt-0 m-0 z-50 flex items-center justify-center p-4 bg-[#18221E]/60 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-inventory-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isDeleting) onClose();
      }}
    >
      <div className="bg-white border border-[#E2E8E5] shadow-[0_8px_32px_rgba(24,34,30,0.16)] w-full max-w-md flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 py-3.5 bg-[#F1F5F3] border-b border-[#E2E8E5] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2 text-[#18221E]">
            <Trash2 className="w-4 h-4 text-[#BA1A1A]" />
            <h2 id="delete-inventory-title" className="font-headline text-sm font-semibold">
              {hasMultipleVariants ? 'Pilih Target Penghapusan' : 'Konfirmasi Hapus Produk'}
            </h2>
          </div>
          <button
            type="button"
            disabled={isDeleting}
            onClick={onClose}
            aria-label="Tutup dialog hapus inventori"
            className="w-7 h-7 flex items-center justify-center bg-white border border-[#E2E8E5] text-[#52605A] hover:text-[#18221E] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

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
                <span className="block text-[11px] opacity-85">
                  Menghapus produk induk dan seluruh variannya secara permanen.
                </span>
              </button>
            </div>
          ) : (
            <p className="text-[#52605A] leading-relaxed">
              Varian ini merupakan satu-satunya kemasan pada produk{' '}
              <strong className="text-[#18221E]">{product.name}</strong>. Menghapusnya akan
              menghapus produk dari kasir POS dan katalog etalase. Tindakan ini tidak dapat
              dibatalkan.
            </p>
          )}
        </div>

        {/* Footer */}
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
      </div>
    </div>
  );
};
