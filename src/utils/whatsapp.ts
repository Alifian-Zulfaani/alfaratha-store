export const DEFAULT_WHATSAPP_NUMBER = '6281554431137';

export interface WhatsAppOrderParams {
  phone?: string;
  productName?: string;
  variantLabel?: string;
  price?: number;
  packageTier?: string;
  isBulk?: boolean;
  quantity?: number;
  customMessage?: string;
}

export function formatIDR(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount);
}

/**
 * Normalizes Indonesian phone numbers into `628...` WhatsApp international format.
 */
export function normalizeWhatsAppPhone(rawPhone?: string): string {
  const digits = (rawPhone || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('0')) {
    return `62${digits.slice(1)}`;
  }
  if (digits.startsWith('8') && digits.length >= 8 && digits.length <= 13) {
    return `62${digits}`;
  }
  return digits;
}

function buildWhatsAppMessage(params?: WhatsAppOrderParams): string {
  if (params?.customMessage) {
    return params.customMessage;
  }
  if (params?.packageTier) {
    const bulkUnits = params.quantity ?? 20;
    const typeStr = params.isBulk
      ? `Paket Jamaah (Min. ${bulkUnits} Dus)`
      : 'Paket Satuan (Eceran)';
    const priceStr = params.price ? ` (${formatIDR(params.price)}/dus)` : '';
    return (
      `Halo Alfaratha Store, saya tertarik berkonsultasi & memesan:\n\n` +
      `📦 *${params.packageTier}*\n` +
      `🔖 Tipe Pemesanan: ${typeStr}${priceStr}\n` +
      (params.quantity ? `🔢 Perkiraan Jumlah: ${params.quantity} Dus\n` : '') +
      `\nMohon info ketersediaan stok, opsi custom kartu ucapan jamaah, dan estimasi ongkir ke kota saya. Terima kasih!`
    );
  }
  if (params?.productName) {
    const variantStr = params.variantLabel ? ` - Varian: ${params.variantLabel}` : '';
    const priceStr = params.price ? ` [${formatIDR(params.price)}]` : '';
    return (
      `Halo Alfaratha Store, saya ingin memesan:\n\n` +
      `🛒 *${params.productName}*${variantStr}${priceStr}\n` +
      `\nApakah stok ini ready dan bisa langsung dikirim? Terima kasih!`
    );
  }
  return `Halo Alfaratha Store, saya ingin berkonsultasi mengenai kurma pilihan & paket oleh-oleh haji/umroh. Mohon info katalog harga dan rekomendasinya. Terima kasih!`;
}

/**
 * Menghasilkan URL resmi WhatsApp dengan teks terformat ramah dan profesional dalam Bahasa Indonesia.
 */
export function generateWhatsAppUrl(params?: WhatsAppOrderParams): string {
  const cleanedPhone = normalizeWhatsAppPhone(params?.phone);
  const phone = cleanedPhone || DEFAULT_WHATSAPP_NUMBER;
  const encodedText = encodeURIComponent(buildWhatsAppMessage(params));
  return `https://wa.me/${phone}?text=${encodedText}`;
}
