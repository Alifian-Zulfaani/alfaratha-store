// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { NormalizedProduct } from '../../types';
import { flattenProductVariants, getStockHealth } from '../stockUtils';

function makeProduct(
  id: string,
  variants: NormalizedProduct['variants']
): NormalizedProduct {
  return {
    id,
    name: `Produk ${id}`,
    category: 'kurma',
    origin: 'Madinah',
    description: 'Deskripsi produk kurma',
    imageUrl: '/images/ajwa.webp',
    defaultVariantIndex: 0,
    features: [],
    rating: 4.9,
    reviewsCount: 10,
    variants,
  };
}

describe('stockUtils', () => {
  it('classifies stock health consistently for out, low, available, and inStock=false', () => {
    expect(getStockHealth(0, 5)).toBe('out');
    expect(getStockHealth(-2, 5)).toBe('out');
    expect(getStockHealth(15, 5, false)).toBe('out');
    expect(getStockHealth(5, 5)).toBe('low');
    expect(getStockHealth(1, 5)).toBe('low');
    expect(getStockHealth(6, 5)).toBe('available');
  });

  it('flattens nested product variants in order and ignores products without variants', () => {
    const products: NormalizedProduct[] = [
      makeProduct('p1', [
        {
          id: 'v1',
          sku: 'AJW-250',
          label: '250g',
          price: 95_000,
          costPrice: 60_000,
          inStock: true,
          stock: 12,
          minStock: 4,
          storageLocation: 'Etalase Toko',
          expiredDate: '2027-08-30',
          isGrosirFixed: false,
        },
        {
          id: 'v2',
          sku: 'AJW-500',
          label: '500g',
          price: 180_000,
          costPrice: 115_000,
          inStock: true,
          stock: 4,
          minStock: 4,
          storageLocation: 'Etalase Toko',
          expiredDate: '2027-08-30',
          isGrosirFixed: false,
        },
      ]),
      makeProduct('p2', []),
      makeProduct('p3', [
        {
          id: 'v3',
          sku: 'MDJ-DUS',
          label: 'Dus 5kg',
          price: 850_000,
          costPrice: 650_000,
          inStock: true,
          stock: 7,
          minStock: 2,
          storageLocation: 'Etalase Toko',
          expiredDate: '2027-09-15',
          isGrosirFixed: true,
        },
      ]),
    ];

    const rows = flattenProductVariants(products);
    expect(rows).toHaveLength(3);
    expect(rows.map((r) => `${r.product.id}:${r.variant.sku}`)).toEqual([
      'p1:AJW-250',
      'p1:AJW-500',
      'p3:MDJ-DUS',
    ]);
  });
});
