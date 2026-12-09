import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ProductCard } from '../ProductCard';
import { NormalizedProduct } from '../../../types';

const SAMPLE_PRODUCT: NormalizedProduct = {
  id: 'kurma-ajwa',
  name: 'Kurma Ajwa Madinah',
  category: 'kurma',
  origin: 'Madinah Al-Munawwarah',
  description: 'Tekstur empuk dengan rasa manis alami.',
  badgeText: 'Best Seller',
  imageUrl: '/images/ajwa.webp',
  defaultVariantIndex: 0,
  features: ['Pilihan terbaik'],
  rating: 4.9,
  reviewsCount: 120,
  variants: [
    {
      id: 'ajwa-500g',
      sku: 'KRM-AJW-500',
      label: '500 gr',
      price: 85_000,
      costPrice: 55_000,
      inStock: true,
      stock: 15,
      minStock: 5,
      storageLocation: 'Ruang Pendingin',
      expiredDate: '2027-08-30',
      isGrosirFixed: false,
    },
    {
      id: 'ajwa-1kg',
      sku: 'KRM-AJW-1000',
      label: '1 Kg',
      price: 165_000,
      costPrice: 110_000,
      inStock: false,
      stock: 0,
      minStock: 5,
      storageLocation: 'Ruang Pendingin',
      expiredDate: '2027-08-30',
      isGrosirFixed: false,
    },
  ],
};

describe('ProductCard', () => {
  it('renders WhatsApp CTA for in-stock variant and switches variant / opens detail on click', () => {
    const onSelectVariant = vi.fn();
    const onOpenDetail = vi.fn();

    render(
      <ProductCard
        product={SAMPLE_PRODUCT}
        selectedVariantIndex={0}
        whatsappNumber="6281554431137"
        onSelectVariant={onSelectVariant}
        onOpenDetail={onOpenDetail}
      />
    );

    expect(screen.getByText('Stok Tersedia')).toBeTruthy();
    const waLink = screen.getByRole('link', {
      name: 'Pesan via WA — Kurma Ajwa Madinah (500 gr)',
    });
    expect(waLink.getAttribute('href')).toContain('https://wa.me/6281554431137');

    fireEvent.click(screen.getByRole('button', { name: /Pilih kemasan 1 Kg/i }));
    expect(onSelectVariant).toHaveBeenCalledWith('kurma-ajwa', 1);

    fireEvent.click(screen.getByRole('button', { name: 'Detail Kurma Ajwa Madinah' }));
    expect(onOpenDetail).toHaveBeenCalledWith('kurma-ajwa');
  });

  it('disables ordering CTA when selected variant is out of stock', () => {
    render(
      <ProductCard
        product={SAMPLE_PRODUCT}
        selectedVariantIndex={1}
        whatsappNumber="6281554431137"
        onSelectVariant={vi.fn()}
        onOpenDetail={vi.fn()}
      />
    );

    expect(screen.getAllByText('Stok Habis').length).toBeGreaterThanOrEqual(1);
    expect(screen.queryByRole('link')).toBeNull();
  });
});
