import { supabase } from '../lib/supabase';

export const STORE_MEDIA_BUCKET = 'store-media';
const PUBLIC_PREFIX = `/storage/v1/object/public/${STORE_MEDIA_BUCKET}/`;

export const STORE_IMAGE_PRESETS = [
  { label: 'Kurma Ajwa', url: '/images/ajwa.webp' },
  { label: 'Kurma Sukari', url: '/images/sukkari.webp' },
  { label: 'Kurma Medjool', url: '/images/medjool.webp' },
  { label: 'Kurma Khalas', url: '/images/khalas.webp' },
  { label: 'Kismis Golden', url: '/images/kismis.webp' },
  { label: 'Pistachio', url: '/images/pistachio.webp' },
  { label: 'Cokelat Truffle', url: '/images/truffle.webp' },
  { label: 'Paket Madinah Box / Hampers', url: '/images/gift-hampers.webp' },
  { label: 'Paket Barokah Box', url: '/images/paket-barokah.webp' },
  { label: 'Air Zamzam', url: '/images/zamzam.webp' },
  { label: 'Madu Kashmir', url: '/images/madu-kashmir.webp' },
] as const;

const ALLOWED_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
]);

const MAX_RAW_BYTES = 10 * 1024 * 1024;
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
const MAX_DIMENSION_PX = 1200;

export interface UploadImageResult {
  ok: boolean;
  publicUrl?: string;
  sizeKb?: number;
  error?: string;
}

function buildSafeFileSlug(filename: string): string {
  const base = filename.replace(/\.[^.]+$/, '');
  const clean = base
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 32);
  return clean || 'foto';
}

function loadHtmlImage(objectUrl: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('File gambar tidak dapat dibaca browser.'));
    img.src = objectUrl;
  });
}

async function optimizeImageToWebp(file: File): Promise<{ blob: Blob; ext: string; mime: string }> {
  if (file.type === 'image/gif') {
    return { blob: file, ext: 'gif', mime: 'image/gif' };
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await loadHtmlImage(objectUrl);
    const scale = Math.min(1, MAX_DIMENSION_PX / Math.max(img.width, img.height, 1));
    const width = Math.max(1, Math.round(img.width * scale));
    const height = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return {
        blob: file,
        ext: file.name.split('.').pop()?.toLowerCase() || 'webp',
        mime: file.type || 'image/webp',
      };
    }

    ctx.drawImage(img, 0, 0, width, height);

    const webpBlob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), 'image/webp', 0.85)
    );

    if (webpBlob && webpBlob.size > 0) {
      return { blob: webpBlob, ext: 'webp', mime: 'image/webp' };
    }

    return {
      blob: file,
      ext: file.name.split('.').pop()?.toLowerCase() || 'png',
      mime: file.type || 'image/png',
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

/**
 * Validates, compresses to WebP on the client, and uploads an image file to
 * Supabase Storage (`store-media/<folder>/...`), returning its public CDN URL.
 */
export async function uploadStoreImage(
  file: File,
  folder: 'products' | 'hero'
): Promise<UploadImageResult> {
  if (!ALLOWED_TYPES.has(file.type)) {
    return {
      ok: false,
      error: 'Format gambar harus JPG, PNG, WebP, atau GIF.',
    };
  }

  if (file.size > MAX_RAW_BYTES) {
    return {
      ok: false,
      error: 'Ukuran file mentah maksimal 10 MB sebelum dikompresi.',
    };
  }

  let optimized: { blob: Blob; ext: string; mime: string };
  try {
    optimized = await optimizeImageToWebp(file);
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Gagal memproses gambar.',
    };
  }

  if (optimized.blob.size > MAX_UPLOAD_BYTES) {
    return {
      ok: false,
      error: 'Ukuran gambar setelah kompresi masih melebihi batas 5 MB.',
    };
  }

  const slug = buildSafeFileSlug(file.name);
  const rand = Math.random().toString(36).slice(2, 6);
  const objectPath = `${folder}/${slug}-${Date.now()}-${rand}.${optimized.ext}`;

  const { error: uploadError } = await supabase.storage
    .from(STORE_MEDIA_BUCKET)
    .upload(objectPath, optimized.blob, {
      contentType: optimized.mime,
      cacheControl: '31536000',
      upsert: false,
    });

  if (uploadError) {
    return {
      ok: false,
      error: uploadError.message,
    };
  }

  const {
    data: { publicUrl },
  } = supabase.storage.from(STORE_MEDIA_BUCKET).getPublicUrl(objectPath);

  return {
    ok: true,
    publicUrl,
    sizeKb: Math.max(1, Math.round(optimized.blob.size / 1024)),
  };
}

export function isSupabaseStorageUrl(url: string): boolean {
  return url.includes(PUBLIC_PREFIX);
}

export async function deleteStoreImageByUrl(url: string): Promise<void> {
  const idx = url.indexOf(PUBLIC_PREFIX);
  if (idx === -1) return;
  const rawPath = url.slice(idx + PUBLIC_PREFIX.length).split('?')[0];
  const objectPath = decodeURIComponent(rawPath);
  if (!objectPath) return;

  await supabase.storage.from(STORE_MEDIA_BUCKET).remove([objectPath]);
}
