import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CartItem, PaymentMethod, PricingMode } from '../types';
import {
  readSessionJson,
  removeSessionKey,
  writeSessionJson,
} from '../utils/sessionStorage';

interface PosCartDraft {
  cart: CartItem[];
  pricingMode: PricingMode;
  customerName: string;
  customerPhone: string;
  notes: string;
  paymentMethod: PaymentMethod;
}

const VALID_PRICING_MODES = new Set<PricingMode>(['eceran', 'jamaah']);
const VALID_PAYMENT_METHODS = new Set<PaymentMethod>(['cash', 'qris', 'transfer', 'edc']);

function loadPosDraft(storageKey: string): PosCartDraft | null {
  const parsed = readSessionJson<PosCartDraft>(storageKey);
  if (!parsed) return null;

  const cart = Array.isArray(parsed.cart)
    ? parsed.cart.filter(
        (item): item is CartItem =>
          Boolean(item) &&
          typeof item.productId === 'string' &&
          typeof item.variantId === 'string' &&
          typeof item.quantity === 'number' &&
          item.quantity > 0
      )
    : [];

  return {
    cart,
    pricingMode: VALID_PRICING_MODES.has(parsed.pricingMode as PricingMode)
      ? (parsed.pricingMode as PricingMode)
      : 'eceran',
    customerName: typeof parsed.customerName === 'string' ? parsed.customerName : '',
    customerPhone: typeof parsed.customerPhone === 'string' ? parsed.customerPhone : '',
    notes: typeof parsed.notes === 'string' ? parsed.notes : '',
    paymentMethod: VALID_PAYMENT_METHODS.has(parsed.paymentMethod as PaymentMethod)
      ? (parsed.paymentMethod as PaymentMethod)
      : 'cash',
  };
}

/**
 * Manages active cashier cart & customer fields with per-cashier `sessionStorage` draft persistence.
 */
export function usePosDraft(userId?: string | null) {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [pricingMode, setPricingMode] = useState<PricingMode>('eceran');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash');

  const draftStorageKey = useMemo(
    () => (userId ? `alfaratha_pos_draft_${userId}` : null),
    [userId]
  );
  const hydratedDraftKeyRef = useRef<string | null>(null);

  useEffect(() => {
    if (!draftStorageKey) {
      hydratedDraftKeyRef.current = null;
      return;
    }
    if (hydratedDraftKeyRef.current === draftStorageKey) return;

    const draft = loadPosDraft(draftStorageKey);
    if (draft) {
      setCart(draft.cart);
      setPricingMode(draft.pricingMode);
      setCustomerName(draft.customerName);
      setCustomerPhone(draft.customerPhone);
      setNotes(draft.notes);
      setPaymentMethod(draft.paymentMethod);
    }
    hydratedDraftKeyRef.current = draftStorageKey;
  }, [draftStorageKey]);

  useEffect(() => {
    if (!draftStorageKey || hydratedDraftKeyRef.current !== draftStorageKey) return;
    const isClean =
      cart.length === 0 &&
      customerName === '' &&
      customerPhone === '' &&
      notes === '' &&
      pricingMode === 'eceran' &&
      paymentMethod === 'cash';

    if (isClean) {
      removeSessionKey(draftStorageKey);
    } else {
      writeSessionJson<PosCartDraft>(draftStorageKey, {
        cart,
        pricingMode,
        customerName,
        customerPhone,
        notes,
        paymentMethod,
      });
    }
  }, [draftStorageKey, cart, pricingMode, customerName, customerPhone, notes, paymentMethod]);

  const clearDraft = useCallback(() => {
    setCart([]);
    setCustomerName('');
    setCustomerPhone('');
    setNotes('');
    if (draftStorageKey) {
      removeSessionKey(draftStorageKey);
    }
  }, [draftStorageKey]);

  return {
    cart,
    setCart,
    pricingMode,
    setPricingMode,
    customerName,
    setCustomerName,
    customerPhone,
    setCustomerPhone,
    notes,
    setNotes,
    paymentMethod,
    setPaymentMethod,
    clearDraft,
  };
}
