import React, { useId, useRef, useState } from 'react';
import {
  CheckCircle2,
  Image as ImageIcon,
  Link2,
  Loader2,
  Upload,
  AlertCircle,
} from 'lucide-react';
import {
  isSupabaseStorageUrl,
  STORE_IMAGE_PRESETS,
  uploadStoreImage,
} from '../../services/storageApi';
import { useToast } from '../../context/ToastContext';

interface ImagePickerFieldProps {
  label: string;
  value: string;
  folder: 'products' | 'hero';
  onChange: (nextUrl: string) => void;
  onUploadingChange?: (uploading: boolean) => void;
  presets?: readonly { label: string; url: string }[];
}

export const ImagePickerField: React.FC<ImagePickerFieldProps> = ({
  label,
  value,
  folder,
  onChange,
  onUploadingChange,
  presets = STORE_IMAGE_PRESETS,
}) => {
  const inputId = useId();
  const selectId = useId();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const { toast } = useToast();

  const [isUploading, setIsUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState('');
  const [uploadError, setUploadError] = useState('');
  const [showCustomUrl, setShowCustomUrl] = useState(false);

  const isPresetValue = presets.some((p) => p.url === value);
  const isStorageValue = isSupabaseStorageUrl(value);
  const previewSrc = value.trim() || presets[0]?.url || '/images/ajwa.webp';

  const sourceBadge = isStorageValue
    ? 'Supabase Storage'
    : isPresetValue
    ? 'Preset Toko'
    : 'URL Custom';

  const handleFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setUploadError('');
    setUploadStatus('');
    setIsUploading(true);
    onUploadingChange?.(true);

    try {
      const res = await uploadStoreImage(file, folder);
      if (!res.ok || !res.publicUrl) {
        const errMsg = res.error || 'Gagal mengunggah gambar ke Supabase Storage.';
        setUploadError(errMsg);
        toast.error(errMsg, { title: 'Upload Foto Gagal' });
        return;
      }

      onChange(res.publicUrl);
      const sizeText = res.sizeKb ? `${res.sizeKb} KB` : 'WebP';
      setUploadStatus(
        `Terunggah ke Supabase Storage (${sizeText}). Jangan lupa simpan perubahan.`
      );
      toast.success(
        `Foto berhasil diunggah ke Storage (${sizeText}). Klik simpan untuk menerapkan.`,
        { title: 'Upload Foto Berhasil' }
      );
    } finally {
      setIsUploading(false);
      onUploadingChange?.(false);
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label
          htmlFor={selectId}
          className="text-[11px] font-semibold uppercase tracking-wider text-[#52605A]"
        >
          {label}
        </label>
        <span
          className={`px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${
            isStorageValue
              ? 'bg-[#E6EFEA] text-[#2C5246]'
              : 'bg-[#F1F5F3] text-[#52605A] border border-[#E2E8E5]'
          }`}
        >
          {sourceBadge}
        </span>
      </div>

      <div className="p-3 bg-[#F8FAF9] border border-[#E2E8E5] flex flex-col sm:flex-row items-start sm:items-center gap-3">
        {/* Thumbnail Preview */}
        <div className="w-16 h-16 sm:w-20 sm:h-20 bg-[#F1F5F3] border border-[#E2E8E5] shrink-0 overflow-hidden flex items-center justify-center relative">
          {previewSrc ? (
            <img
              src={previewSrc}
              alt="Preview gambar"
              className="w-full h-full object-cover"
              onError={(ev) => {
                ev.currentTarget.src = '/images/ajwa.webp';
              }}
            />
          ) : (
            <ImageIcon className="w-5 h-5 text-[#7E8E87]" />
          )}
          {isUploading && (
            <div className="absolute inset-0 bg-[#18221E]/60 flex items-center justify-center">
              <Loader2 className="w-5 h-5 text-white animate-spin" />
            </div>
          )}
        </div>

        {/* Picker Controls */}
        <div className="flex-1 w-full min-w-0 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileInputRef}
              id={inputId}
              name="imageFile"
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              onChange={(e) => void handleFileSelected(e)}
              className="sr-only"
              aria-label={`Unggah file untuk ${label}`}
            />

            <button
              type="button"
              disabled={isUploading}
              onClick={() => fileInputRef.current?.click()}
              className="h-9 px-3 bg-[#3A6B5C] hover:bg-[#2E5649] disabled:bg-[#7E8E87] disabled:cursor-not-allowed text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
            >
              {isUploading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
              ) : (
                <Upload className="w-3.5 h-3.5 shrink-0" />
              )}
              <span>{isUploading ? 'Mengunggah...' : 'Upload Foto'}</span>
            </button>

            <select
              id={selectId}
              name="imagePreset"
              value={isPresetValue ? value : '__custom__'}
              onChange={(e) => {
                if (e.target.value !== '__custom__') {
                  setUploadError('');
                  setUploadStatus('');
                  onChange(e.target.value);
                }
              }}
              aria-label={`Pilih preset untuk ${label}`}
              className="h-9 px-2.5 bg-white border border-[#E2E8E5] focus:border-[#3A6B5C] text-xs font-medium text-[#18221E] focus:outline-none flex-1 min-w-[150px]"
            >
              {!isPresetValue && (
                <option value="__custom__">
                  {isStorageValue ? 'Foto Terunggah (Supabase)' : 'URL Gambar Custom'}
                </option>
              )}
              {presets.map((preset) => (
                <option key={preset.url} value={preset.url}>
                  Preset: {preset.label}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setShowCustomUrl((prev) => !prev)}
              aria-expanded={showCustomUrl}
              title="Input atau lihat URL gambar langsung"
              className={`h-9 px-2.5 border text-xs font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer shrink-0 ${
                showCustomUrl
                  ? 'bg-[#18221E] text-white border-[#18221E]'
                  : 'bg-white hover:bg-[#F1F5F3] text-[#52605A] border-[#E2E8E5]'
              }`}
            >
              <Link2 className="w-3.5 h-3.5 shrink-0" />
              <span>URL</span>
            </button>
          </div>

          {showCustomUrl && (
            <input
              id={`${inputId}-custom-url`}
              name="customImageUrl"
              type="text"
              value={value}
              onChange={(e) => {
                setUploadError('');
                setUploadStatus('');
                onChange(e.target.value);
              }}
              placeholder="https://... atau /images/ajwa.webp"
              aria-label={`URL langsung untuk ${label}`}
              className="w-full h-9 px-3 bg-white border border-[#E2E8E5] focus:border-[#3A6B5C] text-xs font-mono text-[#18221E] focus:outline-none"
            />
          )}

          {uploadError && (
            <p role="alert" className="text-[11px] text-[#93000A] flex items-center gap-1">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              <span>{uploadError}</span>
            </p>
          )}

          {uploadStatus && !uploadError && (
            <p className="text-[11px] text-[#2C5246] flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5 text-[#3A6B5C] shrink-0" />
              <span>{uploadStatus}</span>
            </p>
          )}

          {!uploadError && !uploadStatus && (
            <p className="text-[10.5px] text-[#7E8E87]">
              Mendukung JPG, PNG, WebP (otomatis dikompres ke WebP maks 1200px) atau pilih preset toko.
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
