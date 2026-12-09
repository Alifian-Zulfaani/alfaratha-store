// @vitest-environment node
import { describe, expect, it } from 'vitest';
import {
  DEFAULT_WHATSAPP_NUMBER,
  formatIDR,
  generateWhatsAppUrl,
  normalizeWhatsAppPhone,
} from '../whatsapp';

describe('whatsapp & currency utilities', () => {
  it('formats IDR amounts without decimals', () => {
    const formatted = formatIDR(150_000);
    expect(formatted).toContain('Rp');
    expect(formatted).toContain('150.000');
  });

  it('normalizes local Indonesian numbers into 62 international format', () => {
    expect(normalizeWhatsAppPhone('0815-5443-1137')).toBe('6281554431137');
    expect(normalizeWhatsAppPhone('81554431137')).toBe('6281554431137');
    expect(normalizeWhatsAppPhone('+62 815 5443 1137')).toBe('6281554431137');
    expect(normalizeWhatsAppPhone('')).toBe('');
  });

  it('builds encoded WhatsApp URLs for product orders, bulk packages, custom messages, and defaults', () => {
    const customUrl = generateWhatsAppUrl({
      phone: '081234567890',
      customMessage: 'Assalamualaikum, cek stok kurma',
    });
    expect(customUrl).toBe(
      'https://wa.me/6281234567890?text=Assalamualaikum%2C%20cek%20stok%20kurma'
    );

    const productUrl = generateWhatsAppUrl({
      productName: 'Kurma Ajwa',
      variantLabel: '500g',
      price: 185_000,
    });
    expect(productUrl.startsWith(`https://wa.me/${DEFAULT_WHATSAPP_NUMBER}?text=`)).toBe(true);
    const decodedProduct = decodeURIComponent(productUrl.split('?text=')[1]);
    expect(decodedProduct).toContain('Kurma Ajwa');
    expect(decodedProduct).toContain('Varian: 500g');

    const bulkUrl = generateWhatsAppUrl({
      packageTier: 'Paket Mabrur',
      isBulk: true,
      quantity: 30,
      price: 85_000,
    });
    const decodedBulk = decodeURIComponent(bulkUrl.split('?text=')[1]);
    expect(decodedBulk).toContain('Paket Mabrur');
    expect(decodedBulk).toContain('Paket Jamaah (Min. 30 Dus)');
    expect(decodedBulk).toContain('30 Dus');
  });
});
