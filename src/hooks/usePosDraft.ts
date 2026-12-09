import { useCallback, useEffect, useMemo, useState } from 'react';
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

interface StoredPosDraftState extends PosCartDraft {
  storageKey: string | null;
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

function buildInitialDraftState(storageKey: string | null): StoredPosDraftState {
  const loaded = storageKey ? loadPosDraft(storageKey) : null;
  if (loaded) {
    return { storageKey, ...loaded };
  }
  return {
    storageKey,
    cart: [],
    pricingMode: 'eceran',
    customerName: '',
    customerPhone: '',
    notes: '',
    paymentMethod: 'cash',
  };
}

/**
 * Manages active cashier cart & customer fields with per-cashier `sessionStorage` draft persistence.
 */
export function usePosDraft(userId?: string | null) {
  const draftStorageKey = useMemo(
    () => (userId ? `alfaratha_pos_draft_${userId}` : null),
    [userId]
  );

  const [draftState, setDraftState] = useState<StoredPosDraftState>(() =>
    buildInitialDraftState(draftStorageKey)
  );

  const activeDraft: StoredPosDraftState =
    draftState.storageKey === draftStorageKey
      ? draftState
      : buildInitialDraftState(draftStorageKey);

  const updateField = useCallback(
    <K extends keyof PosCartDraft>(
      key: K,
      updater: PosCartDraft[K] | ((prev: PosCartDraft[K]) => PosCartDraft[K])
    ) => {
      setDraftState((prev) => {
        const base =
          prev.storageKey === draftStorageKey ? prev : buildInitialDraftState(draftStorageKey);
        const nextVal =
          typeof updater === 'function'
            ? (updater as (p: PosCartDraft[K]) => PosCartDraft[K])(base[key])
            : updater;
        return {
          ...base,
          storageKey: draftStorageKey,
          [key]: nextVal,
        };
      });
    },
    [draftStorageKey]
  );

  const setCart = useCallback(
    (updater: CartItem[] | ((prev: CartItem[]) => CartItem[])) => updateField('cart', updater),
    [updateField]
  );
  const setPricingMode = useCallback(
    (next: PricingMode) => updateField('pricingMode', next),
    [updateField]
  );
  const setCustomerName = useCallback(
    (next: string) => updateField('customerName', next),
    [updateField]
  );
  const setCustomerPhone = useCallback(
    (next: string) => updateField('customerPhone', next),
    [updateField]
  );
  const setNotes = useCallback(
    (next: string) => updateField('notes', next),
    [updateField]
  );
  const setPaymentMethod = useCallback(
    (next: PaymentMethod) => updateField('paymentMethod', next),
    [updateField]
  );

  useEffect(() => {
    if (!draftStorageKey) return;
    const isClean =
      activeDraft.cart.length === 0 &&
      activeDraft.customerName === '' &&
      activeDraft.customerPhone === '' &&
      activeDraft.notes === '' &&
      activeDraft.pricingMode === 'eceran' &&
      activeDraft.paymentMethod === 'cash';

    if (isClean) {
      removeSessionKey(draftStorageKey);
    } else {
      writeSessionJson<PosCartDraft>(draftStorageKey, {
        cart: activeDraft.cart,
        pricingMode: activeDraft.pricingMode,
        customerName: activeDraft.customerName,
        customerPhone: activeDraft.customerPhone,
        notes: activeDraft.notes,
        paymentMethod: activeDraft.paymentMethod,
      });
    }
  }, [
    draftStorageKey,
    activeDraft.cart,
    activeDraft.pricingMode,
    activeDraft.customerName,
    activeDraft.customerPhone,
    activeDraft.notes,
    activeDraft.paymentMethod,
  ]);

  const clearDraft = useCallback(() => {
    setDraftState((prev) => {
      const base =
        prev.storageKey === draftStorageKey ? prev : buildInitialDraftState(draftStorageKey);
      return {
        ...base,
        storageKey: draftStorageKey,
        cart: [],
        customerName: '',
        customerPhone: '',
        notes: '',
      };
    });
    if (draftStorageKey) {
      removeSessionKey(draftStorageKey);
    }
  }, [draftStorageKey]);

  return {
    cart: activeDraft.cart,
    setCart,
    pricingMode: activeDraft.pricingMode,
    setPricingMode,
    customerName: activeDraft.customerName,
    setCustomerName,
    customerPhone: activeDraft.customerPhone,
    setCustomerPhone,
    notes: activeDraft.notes,
    setNotes,
    paymentMethod: activeDraft.paymentMethod,
    setPaymentMethod,
    clearDraft,
  };
}
