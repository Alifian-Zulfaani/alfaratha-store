import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { usePosDraft } from '../usePosDraft';

describe('usePosDraft hook & sessionStorage persistence', () => {
  it('hydrates stored draft per cashier and persists updates to sessionStorage', () => {
    window.sessionStorage.setItem(
      'alfaratha_pos_draft_kasir-1',
      JSON.stringify({
        cart: [
          {
            productId: 'p1',
            variantId: 'v1',
            sku: 'AJW-250',
            productName: 'Kurma Ajwa',
            variantLabel: '250g',
            category: 'kurma',
            imageUrl: '/images/ajwa.webp',
            unitPrice: 95_000,
            costPrice: 60_000,
            quantity: 3,
            maxStock: 10,
            isGrosirFixed: false,
          },
        ],
        pricingMode: 'jamaah',
        customerName: 'Rombongan KBIH',
        customerPhone: '08123456789',
        notes: 'Packing kardus',
        paymentMethod: 'qris',
      })
    );

    const { result } = renderHook(() => usePosDraft('kasir-1'));

    expect(result.current.cart).toHaveLength(1);
    expect(result.current.cart[0].quantity).toBe(3);
    expect(result.current.pricingMode).toBe('jamaah');
    expect(result.current.customerName).toBe('Rombongan KBIH');
    expect(result.current.paymentMethod).toBe('qris');

    act(() => {
      result.current.setNotes('Tambahan pita');
    });

    const saved = JSON.parse(
      window.sessionStorage.getItem('alfaratha_pos_draft_kasir-1') || '{}'
    ) as { notes?: string };
    expect(saved.notes).toBe('Tambahan pita');
  });

  it('clears cart and customer details via clearDraft while keeping pricingMode and paymentMethod sticky', () => {
    const { result } = renderHook(() => usePosDraft('kasir-2'));

    act(() => {
      result.current.setPricingMode('jamaah');
      result.current.setPaymentMethod('transfer');
      result.current.setCustomerName('Bapak Budi');
      result.current.setCustomerPhone('0811223344');
      result.current.setNotes('Cepat');
      result.current.setCart([
        {
          productId: 'p1',
          variantId: 'v1',
          sku: 'AJW-250',
          productName: 'Kurma Ajwa',
          variantLabel: '250g',
          category: 'kurma',
          imageUrl: '/images/ajwa.webp',
          unitPrice: 95_000,
          costPrice: 60_000,
          quantity: 1,
          maxStock: 5,
          isGrosirFixed: false,
        },
      ]);
    });

    expect(window.sessionStorage.getItem('alfaratha_pos_draft_kasir-2')).not.toBeNull();

    act(() => {
      result.current.clearDraft();
    });

    expect(result.current.cart).toEqual([]);
    expect(result.current.customerName).toBe('');
    expect(result.current.customerPhone).toBe('');
    expect(result.current.notes).toBe('');
    expect(result.current.pricingMode).toBe('jamaah');
    expect(result.current.paymentMethod).toBe('transfer');
  });

  it('filters malformed cart entries on hydration', () => {
    window.sessionStorage.setItem(
      'alfaratha_pos_draft_kasir-3',
      JSON.stringify({
        cart: [
          { productId: 'p1', variantId: 'v1', quantity: 0 },
          { productId: 'p2', variantId: 123, quantity: 2 },
        ],
        pricingMode: 'invalid-mode',
        paymentMethod: 'crypto',
      })
    );

    const { result } = renderHook(() => usePosDraft('kasir-3'));
    expect(result.current.cart).toEqual([]);
    expect(result.current.pricingMode).toBe('eceran');
    expect(result.current.paymentMethod).toBe('cash');
  });
});
