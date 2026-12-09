// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';
import { buildTimedSlugId, toSlug } from '../slug';
import { buildOptimisticProducts, generateFallbackSku } from '../optimisticCatalog';

describe('slug utilities', () => {
  it('sanitizes strings to lowercase hyphenated slugs with fallback and maxLength', () => {
    expect(toSlug('Kurma Ajwa Royal Grade A!')).toBe('kurma-ajwa-royal-grade-a');
    expect(toSlug('   ---   ', 'produk')).toBe('produk');
    expect(toSlug('Paket Ramadhan Special Edition', 'item', 15)).toBe('paket-ramadhan');
  });

  it('builds prefixed timed slug IDs cleanly', () => {
    vi.spyOn(Date, 'now').mockReturnValue(1_765_001_234);
    expect(buildTimedSlugId('paket', 'Paket Mabrur!', 'item', 28)).toBe('paket-paket-mabrur-1234');
    expect(buildTimedSlugId('', 'Madu Kashmir Super', 'produk')).toBe('madu-kashmir-super-1234');
    vi.restoreAllMocks();
  });
});

describe('optimisticCatalog utilities', () => {
  it('generates fallback SKUs consistently from category prefix and variant ID', () => {
    expect(generateFallbackSku('kurma-ajwa', 'ajwa-250g', 0)).toBe('KRM-AJWA25-01');
    expect(generateFallbackSku('paket-hemat', 'mabrur', 2)).toBe('PKT-MABRUR-03');
    expect(generateFallbackSku('special-item', 'pack', 1)).toBe('SPE-PACK-02');
  });

  it('builds normalized catalog with costPrice=0 and fixed grosir flags preserved', () => {
    const products = buildOptimisticProducts();
    expect(products.length).toBeGreaterThan(0);

    for (const product of products) {
      expect(product.variants.length).toBeGreaterThan(0);
      for (const variant of product.variants) {
        expect(variant.costPrice).toBe(0);
        expect(variant.sku.length).toBeGreaterThan(0);
        expect(variant.inStock).toBe(variant.stock > 0);
      }
    }

    const fixedVariant = products
      .flatMap((p) => p.variants)
      .find((v) => v.id === 'khalas-10kg');
    expect(fixedVariant?.isGrosirFixed).toBe(true);
  });
});
