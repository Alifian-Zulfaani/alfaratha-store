import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Layers, PackagePlus, X, Info } from 'lucide-react';
import {
  NormalizedProduct,
  NormalizedProductVariant,
  ProductCategory,
  StorageLocation,
} from '../../types';
import { useStore } from '../../context/StoreContext';
import { useToast } from '../../context/ToastContext';
import { ImagePickerField } from '../ui/ImagePickerField';
import { formatIDR } from '../../utils/whatsapp';
import { formatIndonesianDate } from '../../utils/dateFormat';
import { getRoleCapabilities } from '../../utils/rbac';
import { useAccessibleModal } from '../../hooks/useAccessibleModal';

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

export const ProductFormModal: React.FC<ProductFormModalProps> = ({
  isOpen,
  editTarget,
  presetParentProduct,
  initialMode = 'new-product',
  onClose,
}) => {
  const { currentUser, products, addProduct, addProductVariant, updateProductVariant } =
    useStore();
  const canViewFinancials = getRoleCapabilities(currentUser?.role).canViewFinancials;
  const { toast } = useToast();

  const sortedProducts = useMemo(
    () => [...products].sort((a, b) => a.name.localeCompare(b.name, 'id-ID')),
    [products]
  );
  const sortedProductsRef = useRef(sortedProducts);
  sortedProductsRef.current = sortedProducts;

  const [createMode, setCreateMode] = useState<ProductFormCreateMode>('new-product');
  const [selectedParentId, setSelectedParentId] = useState('');

  const [name, setName] = useState('');
  const [category, setCategory] = useState<Exclude<ProductCategory, 'all'>>('kurma');
  const [origin, setOrigin] = useState('Madinah Al-Munawwarah');
  const [description, setDescription] = useState('');
  const [badgeText, setBadgeText] = useState('Pilihan Toko');
  const [imageUrl, setImageUrl] = useState('/images/ajwa.webp');
  const [variantLabel, setVariantLabel] = useState('Kemasan 500 gr');
  const [sku, setSku] = useState('');
  const [price, setPrice] = useState('85000');
  const [costPrice, setCostPrice] = useState('60000');
  const [stock, setStock] = useState('25');
  const [minStock, setMinStock] = useState('5');
  const [storageLocation, setStorageLocation] =
    useState<StorageLocation>('Etalase Toko');
  const [expiredDate, setExpiredDate] = useState('2027-08-31');
  const [isGrosirFixed, setIsGrosirFixed] = useState(false);
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isImageUploading, setIsImageUploading] = useState(false);

  const modalRef = useAccessibleModal<HTMLDivElement>({
    isOpen,
    isBusy: isSubmitting || isImageUploading,
    onClose,
  });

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

  useEffect(() => {
    setError('');
    setIsSubmitting(false);
    setIsImageUploading(false);

    if (editTarget) {
      setName(editTarget.product.name);
      setCategory(editTarget.product.category);
      setOrigin(editTarget.product.origin);
      setDescription(editTarget.product.description);
      setBadgeText(editTarget.product.badgeText || '');
      setImageUrl(editTarget.product.imageUrl);
      setVariantLabel(editTarget.variant.label);
      setSku(editTarget.variant.sku);
      setPrice(String(editTarget.variant.price));
      setCostPrice(String(editTarget.variant.costPrice));
      setStock(String(editTarget.variant.stock));
      setMinStock(String(editTarget.variant.minStock));
      setStorageLocation(editTarget.variant.storageLocation || 'Etalase Toko');
      setExpiredDate(editTarget.variant.expiredDate);
      setIsGrosirFixed(Boolean(editTarget.variant.isGrosirFixed));
      return;
    }

    if (isOpen) {
      const nextMode: ProductFormCreateMode = presetParentProduct
        ? 'add-variant'
        : initialMode;
      setCreateMode(nextMode);

      const targetParent = presetParentProduct || sortedProductsRef.current[0];
      setSelectedParentId(targetParent?.id || '');

      if (nextMode === 'add-variant') {
        applyDefaultsFromParent(targetParent);
      } else {
        setName('');
        setCategory('kurma');
        setOrigin('Madinah Al-Munawwarah');
        setDescription('');
        setBadgeText('Pilihan Toko');
        setImageUrl('/images/ajwa.webp');
        setVariantLabel('Kemasan 500 gr');
        setSku(`KRM-NEW-${String(Math.floor(100 + Math.random() * 899))}`);
        setPrice('85000');
        setCostPrice('60000');
        setStock('25');
        setMinStock('5');
        setStorageLocation('Etalase Toko');
        setExpiredDate('2027-08-31');
        setIsGrosirFixed(false);
      }
    }
  }, [editTarget, isOpen, presetParentProduct, initialMode]);

  if (!isOpen) return null;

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
      setSku(`KRM-NEW-${String(Math.floor(100 + Math.random() * 899))}`);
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
    if (isSubmitting || isImageUploading) return;
    setError('');

    const numericPrice = Math.max(0, parseInt(price || '0', 10) || 0);
    const numericCost = canViewFinancials
      ? Math.max(0, parseInt(costPrice || '0', 10) || 0)
      : editTarget
      ? editTarget.variant.costPrice
      : 0;
    const numericStock = Math.max(0, parseInt(stock || '0', 10) || 0);
    const numericMin = Math.max(1, parseInt(minStock || '5', 10) || 5);

    if (isAddingVariant && !selectedParent) {
      const msg = 'Pilih produk induk terlebih dahulu.';
      setError(msg);
      toast.warning(msg, { title: 'Produk Belum Dipilih' });
      return;
    }

    setIsSubmitting(true);
    try {
      const res = editTarget
        ? await updateProductVariant(editTarget.product.id, editTarget.variant.id, {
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
        ? await addProductVariant({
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
        : await addProduct({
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
          });

      if (!res.ok) {
        const msg = res.error || 'Gagal menyimpan data produk.';
        setError(msg);
        toast.error(msg, { title: 'Gagal Simpan Produk' });
        return;
      }

      if (editTarget) {
        toast.success(
          `Perubahan "${name.trim()}" (${sku.trim().toUpperCase()}) berhasil disimpan.`,
          { title: 'Produk Diperbarui' }
        );
      } else if (isAddingVariant && selectedParent) {
        toast.success(
          `Varian "${variantLabel.trim()}" (${sku.trim().toUpperCase()}) ditambahkan ke ${selectedParent.name}.`,
          { title: 'Varian Ditambahkan' }
        );
      } else {
        toast.success(
          `Produk baru "${name.trim()}" (${sku.trim().toUpperCase()}) berhasil ditambahkan.`,
          { title: 'Produk Ditambahkan' }
        );
      }

      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  const modalTitle = editTarget
    ? 'Edit Produk & Spesifikasi SKU'
    : isAddingVariant
    ? 'Tambah Varian Kemasan Baru'
    : 'Tambah Produk Baru ke Inventori';

  return (
    <div
      className="fixed inset-0 !mt-0 m-0 z-50 flex items-center justify-center p-4 bg-[#18221E]/60 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-form-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSubmitting && !isImageUploading) onClose();
      }}
    >
      <div
        ref={modalRef}
        tabIndex={-1}
        className="bg-white border border-[#E2E8E5] shadow-[0_8px_32px_rgba(24,34,30,0.16)] w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden focus:outline-none"
      >
        {/* Fixed Header */}
        <div className="px-4 sm:px-5 py-3.5 bg-[#F1F5F3] border-b border-[#E2E8E5] flex items-center justify-between gap-2 shrink-0">
          <h2 id="product-form-title" className="font-headline text-sm sm:text-base font-semibold text-[#18221E] truncate">
            {modalTitle}
          </h2>
          <button
            type="button"
            disabled={isSubmitting || isImageUploading}
            onClick={onClose}
            aria-label="Tutup form produk"
            className="w-8 h-8 flex items-center justify-center bg-white border border-[#E2E8E5] text-[#52605A] hover:text-[#18221E] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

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

          {/* Mode: Add Variant -> Parent Product Picker & Existing Variants Preview */}
          {isAddingVariant ? (
            sortedProducts.length === 0 ? (
              <div className="p-4 bg-[#FFF5F5] border border-[#BA1A1A]/30 text-[#93000A]">
                Belum ada produk induk di inventori. Gunakan tab &ldquo;Produk Induk Baru&rdquo; terlebih dahulu.
              </div>
            ) : (
              <div className="space-y-3 p-3.5 bg-[#F8FAF9] border border-[#E2E8E5]">
                <div>
                  <label
                    htmlFor="parent-product-select"
                    className="block text-[11px] font-semibold uppercase tracking-wider text-[#52605A] mb-1"
                  >
                    Pilih Produk Induk
                  </label>
                  <select
                    id="parent-product-select"
                    name="parentProductId"
                    value={selectedParent?.id || ''}
                    onChange={(e) => handleParentChange(e.target.value)}
                    className="w-full h-10 px-3 bg-white border border-[#E2E8E5] text-sm font-medium text-[#18221E] focus:outline-none focus:border-[#3A6B5C]"
                  >
                    {sortedProducts.map((prod) => (
                      <option key={prod.id} value={prod.id}>
                        {prod.name} ({prod.variants.length} varian)
                      </option>
                    ))}
                  </select>
                </div>

                {selectedParent && (
                  <div className="pt-2 border-t border-[#E2E8E5] space-y-2">
                    <div className="flex items-center gap-3">
                      <img
                        src={selectedParent.imageUrl}
                        alt={selectedParent.name}
                        width={44}
                        height={44}
                        decoding="async"
                        className="w-11 h-11 object-cover border border-[#E2E8E5] bg-[#F1F5F3] shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="font-semibold text-[#18221E] truncate">
                          {selectedParent.name}
                        </p>
                        <p className="text-[11px] text-[#52605A] truncate">
                          Asal: {selectedParent.origin}
                        </p>
                      </div>
                    </div>

                    <div>
                      <p className="text-[10.5px] font-semibold uppercase tracking-wider text-[#52605A] mb-1.5">
                        Varian SKU yang Sudah Terdaftar ({selectedParent.variants.length}):
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {selectedParent.variants.map((v) => (
                          <span
                            key={v.id}
                            className="inline-flex items-center gap-1 px-2 py-1 bg-white border border-[#E2E8E5] text-[10.5px] text-[#18221E]"
                          >
                            <span className="font-mono font-semibold text-[#3A6B5C]">{v.sku}</span>
                            <span>•</span>
                            <span>{v.label}</span>
                            <span className="text-[#52605A]">({formatIDR(v.price)})</span>
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )
          ) : (
            /* Parent Product Fields (for New Product or Edit Mode) */
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label
                  htmlFor="prod-name"
                  className="block text-[11px] font-semibold uppercase tracking-wider text-[#52605A] mb-1"
                >
                  Nama Produk
                </label>
                <input
                  id="prod-name"
                  name="productName"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Misal: Kurma Ajwa Royal Grade A"
                  className="w-full h-10 px-3 bg-[#F8FAF9] border border-[#E2E8E5] text-sm text-[#18221E] focus:outline-none focus:border-[#3A6B5C]"
                />
              </div>

              <div>
                <label
                  htmlFor="prod-category"
                  className="block text-[11px] font-semibold uppercase tracking-wider text-[#52605A] mb-1"
                >
                  Kategori
                </label>
                <select
                  id="prod-category"
                  name="productCategory"
                  value={category}
                  onChange={(e) =>
                    setCategory(e.target.value as Exclude<ProductCategory, 'all'>)
                  }
                  className="w-full h-10 px-3 bg-[#F8FAF9] border border-[#E2E8E5] text-sm text-[#18221E] focus:outline-none focus:border-[#3A6B5C]"
                >
                  <option value="kurma">Kurma Premium</option>
                  <option value="kismis-kacang">Kacang &amp; Kismis</option>
                  <option value="cokelat-gift">Cokelat &amp; Suvenir</option>
                  <option value="zamzam-herbal">Air Zamzam &amp; Herbal</option>
                  <option value="paket">Paket Oleh-Oleh</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="prod-origin"
                  className="block text-[11px] font-semibold uppercase tracking-wider text-[#52605A] mb-1"
                >
                  Asal / Origin
                </label>
                <input
                  id="prod-origin"
                  name="productOrigin"
                  type="text"
                  required
                  value={origin}
                  onChange={(e) => setOrigin(e.target.value)}
                  className="w-full h-10 px-3 bg-[#F8FAF9] border border-[#E2E8E5] text-sm text-[#18221E] focus:outline-none focus:border-[#3A6B5C]"
                />
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor="prod-badge-text"
                  className="block text-[11px] font-semibold uppercase tracking-wider text-[#52605A] mb-1"
                >
                  Badge Kartu Etalase (Opsional)
                </label>
                <input
                  id="prod-badge-text"
                  name="badgeText"
                  type="text"
                  maxLength={28}
                  value={badgeText}
                  onChange={(e) => setBadgeText(e.target.value)}
                  placeholder="Pilihan Toko, Best Seller, Favorit Jamaah, Tekstur Madu"
                  className="w-full h-10 px-3 bg-[#F8FAF9] border border-[#E2E8E5] text-sm text-[#18221E] focus:outline-none focus:border-[#3A6B5C]"
                />
              </div>

              <div className="sm:col-span-2">
                <ImagePickerField
                  label="Foto / Gambar Produk"
                  folder="products"
                  value={imageUrl}
                  onChange={setImageUrl}
                  onUploadingChange={setIsImageUploading}
                />
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor="prod-desc"
                  className="block text-[11px] font-semibold uppercase tracking-wider text-[#52605A] mb-1"
                >
                  Deskripsi Singkat Produk
                </label>
                <textarea
                  id="prod-desc"
                  name="productDescription"
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Deskripsi tekstur, rasa, dan keunggulan produk..."
                  className="w-full p-3 bg-[#F8FAF9] border border-[#E2E8E5] text-sm text-[#18221E] focus:outline-none focus:border-[#3A6B5C]"
                />
              </div>
            </div>
          )}

          {/* Variant & SKU Specific Fields */}
          {(!isAddingVariant || sortedProducts.length > 0) && (
            <div className="pt-3 border-t border-[#E2E8E5] space-y-3">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#3A6B5C]">
                {editTarget
                  ? 'Spesifikasi Varian & SKU Ini'
                  : isAddingVariant
                  ? 'Detail Varian Kemasan Baru'
                  : 'Spesifikasi Varian Kemasan Awal'}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="prod-variant-label"
                    className="block text-[11px] font-semibold uppercase tracking-wider text-[#52605A] mb-1"
                  >
                    Varian Kemasan
                  </label>
                  <input
                    id="prod-variant-label"
                    name="variantLabel"
                    type="text"
                    required
                    value={variantLabel}
                    onChange={(e) => setVariantLabel(e.target.value)}
                    placeholder="250g, 500g, 1kg, 1 Dus, Galon 5L"
                    className="w-full h-10 px-3 bg-[#F8FAF9] border border-[#E2E8E5] text-sm text-[#18221E] focus:outline-none focus:border-[#3A6B5C]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="prod-sku"
                    className="block text-[11px] font-semibold uppercase tracking-wider text-[#52605A] mb-1"
                  >
                    Kode SKU
                  </label>
                  <input
                    id="prod-sku"
                    name="sku"
                    type="text"
                    required
                    value={sku}
                    onChange={(e) => setSku(e.target.value)}
                    className="w-full h-10 px-3 bg-[#F8FAF9] border border-[#E2E8E5] text-sm font-mono text-[#18221E] focus:outline-none focus:border-[#3A6B5C]"
                  />
                </div>

                {canViewFinancials && (
                  <div>
                    <label
                      htmlFor="prod-cost-price"
                      className="block text-[11px] font-semibold uppercase tracking-wider text-[#52605A] mb-1"
                    >
                      Harga Modal (IDR)
                    </label>
                    <input
                      id="prod-cost-price"
                      name="costPrice"
                      type="number"
                      min={0}
                      required
                      value={costPrice}
                      onChange={(e) => setCostPrice(e.target.value)}
                      className="w-full h-10 px-3 bg-[#F8FAF9] border border-[#E2E8E5] text-sm font-mono text-[#18221E] focus:outline-none focus:border-[#3A6B5C]"
                    />
                  </div>
                )}

                <div>
                  <label
                    htmlFor="prod-sell-price"
                    className="block text-[11px] font-semibold uppercase tracking-wider text-[#52605A] mb-1"
                  >
                    Harga Jual Retail (IDR)
                  </label>
                  <input
                    id="prod-sell-price"
                    name="price"
                    type="number"
                    min={0}
                    required
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    className="w-full h-10 px-3 bg-[#F8FAF9] border border-[#E2E8E5] text-sm font-mono text-[#18221E] focus:outline-none focus:border-[#3A6B5C]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="prod-expired-date"
                    className="block text-[11px] font-semibold uppercase tracking-wider text-[#52605A] mb-1"
                  >
                    Tanggal Kadaluarsa (Exp. Date)
                  </label>
                  <input
                    id="prod-expired-date"
                    name="expiredDate"
                    type="date"
                    required
                    value={expiredDate}
                    onChange={(e) => setExpiredDate(e.target.value)}
                    className="w-full h-10 px-3 bg-[#F8FAF9] border border-[#E2E8E5] text-sm text-[#18221E] focus:outline-none focus:border-[#3A6B5C]"
                  />
                  <p className="text-[10.5px] text-[#52605A] mt-1">
                    Format tampilan: <span className="font-medium text-[#18221E]">{formatIndonesianDate(expiredDate)}</span>
                  </p>
                </div>

                {!editTarget && (
                  <div>
                    <label
                      htmlFor="prod-initial-stock"
                      className="block text-[11px] font-semibold uppercase tracking-wider text-[#52605A] mb-1"
                    >
                      Stok Awal (Unit)
                    </label>
                    <input
                      id="prod-initial-stock"
                      name="stock"
                      type="number"
                      min={0}
                      required
                      value={stock}
                      onChange={(e) => setStock(e.target.value)}
                      className="w-full h-10 px-3 bg-[#F8FAF9] border border-[#E2E8E5] text-sm font-mono text-[#18221E] focus:outline-none focus:border-[#3A6B5C]"
                    />
                  </div>
                )}

                <div>
                  <label
                    htmlFor="prod-min-stock"
                    className="block text-[11px] font-semibold uppercase tracking-wider text-[#52605A] mb-1"
                  >
                    Ambang Peringatan Stok (Min. Stok)
                  </label>
                  <input
                    id="prod-min-stock"
                    name="minStock"
                    type="number"
                    min={1}
                    required
                    value={minStock}
                    onChange={(e) => setMinStock(e.target.value)}
                    className="w-full h-10 px-3 bg-[#F8FAF9] border border-[#E2E8E5] text-sm font-mono text-[#18221E] focus:outline-none focus:border-[#3A6B5C]"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label
                    htmlFor="prod-grosir-fixed"
                    className="flex items-start gap-2.5 p-3 bg-[#F8FAF9] border border-[#E2E8E5] cursor-pointer hover:border-[#3A6B5C]/60 transition-colors"
                  >
                    <input
                      id="prod-grosir-fixed"
                      name="isGrosirFixed"
                      type="checkbox"
                      checked={isGrosirFixed}
                      onChange={(e) => setIsGrosirFixed(e.target.checked)}
                      className="mt-0.5 w-4 h-4 accent-[#3A6B5C] shrink-0"
                    />
                    <span className="text-xs text-[#18221E] leading-snug">
                      <strong className="block font-semibold">
                        Tarif Grosir / Kartonan Tetap
                      </strong>
                      <span className="text-[11px] text-[#52605A]">
                        Centang jika varian ini sudah memakai harga grosir khusus (misal Paket Min. 20 / Kartonan) agar tidak terpotong diskon -20% lagi di Kasir POS.
                      </span>
                    </span>
                  </label>
                </div>
              </div>
            </div>
          )}
        </form>

        {/* Fixed Modal Footer */}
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
      </div>
    </div>
  );
};
