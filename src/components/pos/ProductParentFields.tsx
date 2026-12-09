import React from 'react';
import { ProductCategory } from '../../types';
import { ImagePickerField } from '../ui/ImagePickerField';
import { PRODUCT_CATEGORY_OPTIONS } from '../../utils/storeLabels';

interface ProductParentFieldsProps {
  name: string;
  onNameChange: (value: string) => void;
  category: Exclude<ProductCategory, 'all'>;
  onCategoryChange: (value: Exclude<ProductCategory, 'all'>) => void;
  origin: string;
  onOriginChange: (value: string) => void;
  badgeText: string;
  onBadgeTextChange: (value: string) => void;
  imageUrl: string;
  onImageUrlChange: (value: string) => void;
  onUploadingChange: (uploading: boolean) => void;
  description: string;
  onDescriptionChange: (value: string) => void;
}

export const ProductParentFields: React.FC<ProductParentFieldsProps> = ({
  name,
  onNameChange,
  category,
  onCategoryChange,
  origin,
  onOriginChange,
  badgeText,
  onBadgeTextChange,
  imageUrl,
  onImageUrlChange,
  onUploadingChange,
  description,
  onDescriptionChange,
}) => (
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
        onChange={(e) => onNameChange(e.target.value)}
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
        onChange={(e) => onCategoryChange(e.target.value as Exclude<ProductCategory, 'all'>)}
        className="w-full h-10 px-3 bg-[#F8FAF9] border border-[#E2E8E5] text-sm text-[#18221E] focus:outline-none focus:border-[#3A6B5C]"
      >
        {PRODUCT_CATEGORY_OPTIONS.map((opt) => (
          <option key={opt.key} value={opt.key}>
            {opt.label}
          </option>
        ))}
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
        onChange={(e) => onOriginChange(e.target.value)}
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
        onChange={(e) => onBadgeTextChange(e.target.value)}
        placeholder="Pilihan Toko, Best Seller, Favorit Jamaah, Tekstur Madu"
        className="w-full h-10 px-3 bg-[#F8FAF9] border border-[#E2E8E5] text-sm text-[#18221E] focus:outline-none focus:border-[#3A6B5C]"
      />
    </div>

    <div className="sm:col-span-2">
      <ImagePickerField
        label="Foto / Gambar Produk"
        folder="products"
        value={imageUrl}
        onChange={onImageUrlChange}
        onUploadingChange={onUploadingChange}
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
        onChange={(e) => onDescriptionChange(e.target.value)}
        placeholder="Deskripsi tekstur, rasa, dan keunggulan produk..."
        className="w-full p-3 bg-[#F8FAF9] border border-[#E2E8E5] text-sm text-[#18221E] focus:outline-none focus:border-[#3A6B5C]"
      />
    </div>
  </div>
);
