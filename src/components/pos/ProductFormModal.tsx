import React, { useState, useMemo } from 'react';
import { Layers, PackagePlus, Info } from 'lucide-react';
import {
  NormalizedProduct,
  NormalizedProductVariant,
  ProductCategory,
  StorageLocation,
} from '../../types';
import { useStore } from '../../context/StoreContext';
import { getRoleCapabilities } from '../../utils/rbac';
import { useAsyncMutation } from '../../hooks/useAsyncMutation';
import { ModalShell } from '../ui/ModalShell';
import { ProductParentPicker } from './ProductParentPicker';
import { ProductParentFields } from './ProductParentFields';
import { ProductVariantFields } from './ProductVariantFields';

export type ProductFormCreateMode = 'new-product' | 'add-variant';

interface ProductFormModalProps {
  isOpen: boolean;
  editTarget?: { product: NormalizedProduct; variant: NormalizedProductVariant } | null;
  presetParentProduct?: NormalizedProduct | null;
  initialMode?: ProductFormCreateMode;
  onClose: () => void;
}

function suggestNextSku(parent: NormalizedProduct | undefined): string {
  const rand = String(Math.floor(100 + Math.random() * 899));
  const firstSku = parent?.variants[0]?.sku || '';
  const parts = firstSku.split('-').filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0]}-${parts[1]}-${rand}`;
  }
  if (parts.length === 1 && parts[0]) {
    return `${parts[0].slice(0, 6)}-${rand}`;
  }
  return `SKU-VAR-${rand}`;
}

function buildNewProductRandomSku(): string {
  return `KRM-NEW-${String(Math.floor(100 + Math.random() * 899))}`;
}

interface ProductFormModalContentProps {
  editTarget?: { product: NormalizedProduct; variant: NormalizedProductVariant } | null;
  presetParentProduct?: NormalizedProduct | null;
  initialMode: ProductFormCreateMode;
  onClose: () => void;
}

const ProductFormModalContent: React.FC<ProductFormModalContentProps> = ({
  editTarget,
  presetParentProduct,
  initialMode,
  onClose,
}) => {
  const { currentUser, products, addProduct, addProductVariant, updateProductVariant } =
    useStore();
  const canViewFinancials = getRoleCapabilities(currentUser?.role).canViewFinancials;

  const sortedProducts = useMemo(
    () => [...products].sort((a, b) => a.name.localeCompare(b.name, 'id-ID')),
    [products]
  );

  const resolvedInitialMode: ProductFormCreateMode = presetParentProduct
    ? 'add-variant'
    : initialMode;
  const initialParent = presetParentProduct || sortedProducts[0];
  const initialParentRefVariant = initialParent?.variants[0];

  const [createMode, setCreateMode] = useState<ProductFormCreateMode>(resolvedInitialMode);
  const [selectedParentId, setSelectedParentId] = useState(initialParent?.id || '');

  const [name, setName] = useState(editTarget?.product.name ?? '');
  const [category, setCategory] = useState<Exclude<ProductCategory, 'all'>>(
    editTarget?.product.category ?? 'kurma'
  );
  const [origin, setOrigin] = useState(editTarget?.product.origin ?? 'Madinah Al-Munawwarah');
  const [description, setDescription] = useState(editTarget?.product.description ?? '');
  const [badgeText, setBadgeText] = useState(
    editTarget ? editTarget.product.badgeText || '' : 'Pilihan Toko'
  );
  const [imageUrl, setImageUrl] = useState(editTarget?.product.imageUrl ?? '/images/ajwa.webp');

  const [variantLabel, setVariantLabel] = useState(
    editTarget
      ? editTarget.variant.label
      : resolvedInitialMode === 'add-variant'
      ? ''
      : 'Kemasan 500 gr'
  );
  const [sku, setSku] = useState(() =>
    editTarget
      ? editTarget.variant.sku
      : resolvedInitialMode === 'add-variant'
      ? suggestNextSku(initialParent)
      : buildNewProductRandomSku()
  );
  const [price, setPrice] = useState(
    String(
      editTarget
        ? editTarget.variant.price
        : resolvedInitialMode === 'add-variant'
        ? initialParentRefVariant?.price ?? 85000
        : 85000
    )
  );
  const [costPrice, setCostPrice] = useState(
    String(
      editTarget
        ? editTarget.variant.costPrice
        : resolvedInitialMode === 'add-variant'
        ? initialParentRefVariant?.costPrice ?? 60000
        : 60000
    )
  );
  const [stock, setStock] = useState(
    String(
      editTarget
        ? editTarget.variant.stock
        : resolvedInitialMode === 'add-variant'
        ? 20
        : 25
    )
  );
  const [minStock, setMinStock] = useState(
    String(
      editTarget
        ? editTarget.variant.minStock
        : resolvedInitialMode === 'add-variant'
        ? initialParentRefVariant?.minStock ?? 5
        : 5
    )
  );
  const [storageLocation, setStorageLocation] = useState<StorageLocation>(
    editTarget
      ? editTarget.variant.storageLocation || 'Etalase Toko'
      : resolvedInitialMode === 'add-variant'
      ? initialParentRefVariant?.storageLocation ?? 'Etalase Toko'
      : 'Etalase Toko'
  );
  const [expiredDate, setExpiredDate] = useState(
    editTarget
      ? editTarget.variant.expiredDate
      : resolvedInitialMode === 'add-variant'
      ? initialParentRefVariant?.expiredDate ?? '2027-08-31'
      : '2027-08-31'
  );
  const [isGrosirFixed, setIsGrosirFixed] = useState(
    editTarget ? Boolean(editTarget.variant.isGrosirFixed) : false
  );
  const [isImageUploading, setIsImageUploading] = useState(false);
  const { error, setError, isSubmitting, failValidation, run } = useAsyncMutation();

  const selectedParent = useMemo(
    () => sortedProducts.find((p) => p.id === selectedParentId) || sortedProducts[0],
    [sortedProducts, selectedParentId]
  );

  const applyDefaultsFromParent = (parent: NormalizedProduct | undefined) => {
    const refVariant = parent?.variants[0];
    setVariantLabel('');
    setSku(suggestNextSku(parent));
    setPrice(String(refVariant?.price ?? 85000));
    setCostPrice(String(refVariant?.costPrice ?? 60000));
    setStock('20');
    setMinStock(String(refVariant?.minStock ?? 5));
    setStorageLocation(refVariant?.storageLocation ?? 'Etalase Toko');
    setExpiredDate(refVariant?.expiredDate ?? '2027-08-31');
    setIsGrosirFixed(false);
  };

  const isAddingVariant = !editTarget && createMode === 'add-variant';

  const handleSwitchCreateMode = (mode: ProductFormCreateMode) => {
    setError('');
    setCreateMode(mode);
    if (mode === 'add-variant') {
      const targetParent =
        sortedProducts.find((p) => p.id === selectedParentId) || sortedProducts[0];
      if (targetParent) {
        setSelectedParentId(targetParent.id);
        applyDefaultsFromParent(targetParent);
      }
    } else {
      setVariantLabel('Kemasan 500 gr');
      setSku(buildNewProductRandomSku());
      setPrice('85000');
      setCostPrice('60000');
      setStock('25');
      setMinStock('5');
      setStorageLocation('Etalase Toko');
      setExpiredDate('2027-08-31');
      setIsGrosirFixed(false);
    }
  };

  const handleParentChange = (nextParentId: string) => {
    setSelectedParentId(nextParentId);
    const parent = sortedProducts.find((p) => p.id === nextParentId);
    applyDefaultsFromParent(parent);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const numericPrice = Math.max(0, parseInt(price || '0', 10) || 0);
    const numericCost = canViewFinancials
      ? Math.max(0, parseInt(costPrice || '0', 10) || 0)
      : editTarget
      ? editTarget.variant.costPrice
      : 0;
    const numericStock = Math.max(0, parseInt(stock || '0', 10) || 0);
    const numericMin = Math.max(1, parseInt(minStock || '5', 10) || 5);

    if (isAddingVariant && !selectedParent) {
      failValidation('Pilih produk induk terlebih dahulu.', 'Produk Belum Dipilih');
      return;
    }

    const cleanSku = sku.trim().toUpperCase();
    const successTitle = editTarget
      ? 'Produk Diperbarui'
      : isAddingVariant && selectedParent
      ? 'Varian Ditambahkan'
      : 'Produk Ditambahkan';
    const successMessage = editTarget
      ? `Perubahan "${name.trim()}" (${cleanSku}) berhasil disimpan.`
      : isAddingVariant && selectedParent
      ? `Varian "${variantLabel.trim()}" (${cleanSku}) ditambahkan ke ${selectedParent.name}.`
      : `Produk baru "${name.trim()}" (${cleanSku}) berhasil ditambahkan.`;

    await run({
      isBlocked: isImageUploading,
      action: () =>
        editTarget
          ? updateProductVariant(editTarget.product.id, editTarget.variant.id, {
              name,
              category,
              origin,
              description,
              badgeText,
              imageUrl,
              variantLabel,
              sku,
              price: numericPrice,
              costPrice: numericCost,
              minStock: numericMin,
              storageLocation,
              expiredDate,
              isGrosirFixed,
            })
          : isAddingVariant && selectedParent
          ? addProductVariant({
              productId: selectedParent.id,
              variantLabel,
              sku,
              price: numericPrice,
              costPrice: numericCost,
              stock: numericStock,
              minStock: numericMin,
              storageLocation,
              expiredDate,
              isGrosirFixed,
            })
          : addProduct({
              name,
              category,
              origin,
              description,
              badgeText,
              imageUrl,
              variantLabel,
              sku,
              price: numericPrice,
              costPrice: numericCost,
              stock: numericStock,
              minStock: numericMin,
              storageLocation,
              expiredDate,
              isGrosirFixed,
            }),
      fallbackError: 'Gagal menyimpan data produk.',
      errorTitle: 'Gagal Simpan Produk',
      successTitle,
      successMessage,
      onSuccess: onClose,
    });
  };

  const modalTitle = editTarget
    ? 'Edit Produk & Spesifikasi SKU'
    : isAddingVariant
    ? 'Tambah Varian Kemasan Baru'
    : 'Tambah Produk Baru ke Inventori';

  return (
    <ModalShell
      isOpen
      onClose={onClose}
      isBusy={isSubmitting || isImageUploading}
      titleId="product-form-title"
      title={modalTitle}
      closeLabel="Tutup form produk"
      maxWidthClass="max-w-2xl"
      backdropClassName="p-4"
      footer={
        <div className="px-4 sm:px-5 py-3.5 bg-[#F8FAF9] border-t border-[#E2E8E5] flex items-center justify-end gap-2 shrink-0">
          <button
            type="button"
            disabled={isSubmitting || isImageUploading}
            onClick={onClose}
            className="h-10 px-4 border border-[#E2E8E5] bg-white hover:bg-[#F1F5F3] disabled:opacity-50 text-xs font-semibold text-[#52605A] cursor-pointer transition-colors"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={
              isSubmitting ||
              isImageUploading ||
              (isAddingVariant && sortedProducts.length === 0)
            }
            form="product-form"
            className="h-10 px-4 sm:px-5 bg-[#3A6B5C] hover:bg-[#2E5649] disabled:bg-[#7E8E87] disabled:cursor-not-allowed text-white text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap"
          >
            {isImageUploading
              ? 'Mengunggah Foto...'
              : isSubmitting
              ? 'Menyimpan...'
              : editTarget
              ? 'Simpan Perubahan'
              : isAddingVariant
              ? 'Simpan Varian Baru'
              : 'Simpan Produk Baru'}
          </button>
        </div>
      }
    >

        {/* Scrollable Form Body */}
        <form id="product-form" onSubmit={handleSubmit} className="p-4 sm:p-5 overflow-y-auto flex-1 space-y-4 text-xs">
          {/* Create Mode Switcher (New Product vs Add Variant to Existing Product) */}
          {!editTarget && (
            <div className="grid grid-cols-2 bg-[#F1F5F3] border border-[#E2E8E5] p-1 gap-1">
              <button
                type="button"
                onClick={() => handleSwitchCreateMode('new-product')}
                className={`py-2 px-2.5 text-[11px] font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                  createMode === 'new-product'
                    ? 'bg-[#18221E] text-white'
                    : 'text-[#52605A] hover:text-[#18221E]'
                }`}
              >
                <PackagePlus className="w-3.5 h-3.5 shrink-0" />
                <span>Produk Induk Baru</span>
              </button>
              <button
                type="button"
                onClick={() => handleSwitchCreateMode('add-variant')}
                className={`py-2 px-2.5 text-[11px] font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                  createMode === 'add-variant'
                    ? 'bg-[#3A6B5C] text-white'
                    : 'text-[#52605A] hover:text-[#18221E]'
                }`}
              >
                <Layers className="w-3.5 h-3.5 shrink-0" />
                <span>Tambah Varian ke Produk</span>
              </button>
            </div>
          )}

          {error && (
            <div role="alert" className="p-3 bg-[#FFF5F5] border border-[#BA1A1A]/30 text-[#93000A] text-xs">
              {error}
            </div>
          )}

          {editTarget && editTarget.product.variants.length > 1 && (
            <div className="p-3 bg-[#F1F5F3] border border-[#E2E8E5] text-[#52605A] flex items-start gap-2">
              <Info className="w-4 h-4 text-[#3A6B5C] shrink-0 mt-0.5" />
              <span>
                Produk ini memiliki <strong className="text-[#18221E]">{editTarget.product.variants.length} varian</strong>. Perubahan informasi produk induk (nama, kategori, asal, foto, deskripsi) berlaku untuk semua variannya.
              </span>
            </div>
          )}

          {isAddingVariant ? (
            <ProductParentPicker
              sortedProducts={sortedProducts}
              selectedParent={selectedParent}
              onSelectParent={handleParentChange}
            />
          ) : (
            <ProductParentFields
              name={name}
              onNameChange={setName}
              category={category}
              onCategoryChange={setCategory}
              origin={origin}
              onOriginChange={setOrigin}
              badgeText={badgeText}
              onBadgeTextChange={setBadgeText}
              imageUrl={imageUrl}
              onImageUrlChange={setImageUrl}
              onUploadingChange={setIsImageUploading}
              description={description}
              onDescriptionChange={setDescription}
            />
          )}

          {(!isAddingVariant || sortedProducts.length > 0) && (
            <ProductVariantFields
              isEditing={Boolean(editTarget)}
              isAddingVariant={isAddingVariant}
              canViewFinancials={canViewFinancials}
              variantLabel={variantLabel}
              onVariantLabelChange={setVariantLabel}
              sku={sku}
              onSkuChange={setSku}
              costPrice={costPrice}
              onCostPriceChange={setCostPrice}
              price={price}
              onPriceChange={setPrice}
              expiredDate={expiredDate}
              onExpiredDateChange={setExpiredDate}
              stock={stock}
              onStockChange={setStock}
              minStock={minStock}
              onMinStockChange={setMinStock}
              isGrosirFixed={isGrosirFixed}
              onIsGrosirFixedChange={setIsGrosirFixed}
            />
          )}
        </form>
    </ModalShell>
  );
};

export const ProductFormModal: React.FC<ProductFormModalProps> = ({
  isOpen,
  editTarget,
  presetParentProduct,
  initialMode = 'new-product',
  onClose,
}) => {
  if (!isOpen) return null;
  const modalKey = editTarget
    ? `edit-${editTarget.variant.id}`
    : `create-${initialMode}-${presetParentProduct?.id ?? 'none'}`;
  return (
    <ProductFormModalContent
      key={modalKey}
      editTarget={editTarget}
      presetParentProduct={presetParentProduct}
      initialMode={initialMode}
      onClose={onClose}
    />
  );
};
