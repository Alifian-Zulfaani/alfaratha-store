import { PRODUCTS_DATA } from '../data/products';
import {
  NormalizedProduct,
  NormalizedProductVariant,
  Product,
  StorageLocation,
} from '../types';

const FIXED_GROSIR_VARIANT_IDS = new Set([
  'pkt-barokah-jamaah',
  'pkt-madinah-jamaah',
  'hampers-100pcs',
  'zamzam-botol-100pcs',
  'botol-kosong-100pcs',
  'khalas-10kg',
  'tunis-5kg-algeria',
  'mesir-10kg-golden',
  'mesir-10kg-akram',
]);

const INITIAL_STOCK_PRESETS: Record<string, { stock: number; minStock: number; sku?: string }> = {
  'ajwa-500g': { stock: 42, minStock: 10, sku: 'KRM-AJW-500' },
  'ajwa-1kg': { stock: 24, minStock: 8, sku: 'KRM-AJW-1000' },
  'ajwa-1kg-vip': { stock: 12, minStock: 5, sku: 'KRM-AJW-VIP' },
  'sukari-1kg': { stock: 18, minStock: 10, sku: 'KRM-SKR-1000' },
  'sukari-3kg-hc': { stock: 14, minStock: 5, sku: 'KRM-SKR-3K' },
  'sukari-3kg-super': { stock: 9, minStock: 5, sku: 'KRM-SKR-3KS' },
  'khalas-1kg': { stock: 65, minStock: 15, sku: 'KRM-KHL-1000' },
  'khalas-10kg': { stock: 10, minStock: 4, sku: 'KRM-KHL-10K' },
  'tunis-500g': { stock: 30, minStock: 10, sku: 'KRM-TNS-500' },
  'tunis-1kg': { stock: 22, minStock: 8, sku: 'KRM-TNS-1000' },
  'mesir-1kg': { stock: 48, minStock: 12, sku: 'KRM-MSR-1000' },
  'bam-550g': { stock: 5, minStock: 8, sku: 'KRM-BAM-550' },
  'medjool-500g': { stock: 24, minStock: 8, sku: 'KRM-MDJ-500' },
  'pistachio-500g': { stock: 38, minStock: 10, sku: 'KCG-PST-500' },
  'kismis-1kg': { stock: 29, minStock: 10, sku: 'KCG-KSM-1000' },
  'truffle-1kg-pouch': { stock: 32, minStock: 10, sku: 'CKL-TRF-1000' },
  'sekat-1pcs': { stock: 4, minStock: 10, sku: 'CKL-SKT-01' },
  'hampers-1pcs': { stock: 150, minStock: 30, sku: 'CKL-HMP-01' },
  'hampers-100pcs': { stock: 8, minStock: 3, sku: 'CKL-HMP-100' },
  'zamzam-galon-5l': { stock: 4, minStock: 8, sku: 'ZAM-GLN-005' },
  'zamzam-botol-1pcs': { stock: 350, minStock: 50, sku: 'ZAM-BTL-050' },
  'zamzam-botol-100pcs': { stock: 12, minStock: 4, sku: 'ZAM-BTL-100' },
  'himsalt-500g': { stock: 44, minStock: 10, sku: 'HRB-HMS-500' },
};

const PRODUCT_SKU_PREFIX_MAP: Record<string, string> = {
  kurma: 'KRM',
  'kismis-kacang': 'KCG',
  'cokelat-gift': 'CKL',
  'zamzam-herbal': 'ZAM',
  paket: 'PKT',
};

/**
 * Generates a fallback SKU for static catalog variants that lack an explicit SKU.
 */
export function generateFallbackSku(productId: string, variantId: string, index: number): string {
  const code = variantId.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 6);
  const pPrefix =
    PRODUCT_SKU_PREFIX_MAP[productId.split('-')[0]] || productId.slice(0, 3).toUpperCase();
  return `${pPrefix}-${code}-${String(index + 1).padStart(2, '0')}`;
}

/**
 * Builds the immediate normalized catalog state from static fallback data
 * so the landing page renders without waiting for network hydration.
 */
export function buildOptimisticProducts(): NormalizedProduct[] {
  return PRODUCTS_DATA.map((product: Product) => ({
    ...product,
    variants: product.variants.map((v, idx): NormalizedProductVariant => {
      const preset = INITIAL_STOCK_PRESETS[v.id];
      const stock = v.stock ?? preset?.stock ?? 25;
      const minStock = v.minStock ?? preset?.minStock ?? 5;
      const storageLocation: StorageLocation = v.storageLocation ?? 'Etalase Toko';

      return {
        ...v,
        sku: v.sku ?? preset?.sku ?? generateFallbackSku(product.id, v.id, idx),
        costPrice: 0,
        stock,
        minStock,
        inStock: stock > 0,
        storageLocation,
        expiredDate: v.expiredDate ?? '2027-08-31',
        isGrosirFixed: Boolean(v.isGrosirFixed) || FIXED_GROSIR_VARIANT_IDS.has(v.id),
      };
    }),
  }));
}
