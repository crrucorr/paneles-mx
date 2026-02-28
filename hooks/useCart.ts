"use client";

import { useState, useCallback, useEffect, useRef } from "react";
import { type CartItem, type CartTotals, generateCartItemId } from "@/types/cart";
import { calculateQuote, type VolumeRule } from "@/lib/pricing";
import { db } from "@/lib/instant";

const CART_STORAGE_GUEST_KEY = "paneles-cart-guest";
const IVA_RATE = 0.16;

function getCartStorageKey(userId: string | null): string {
  return userId ? `paneles-cart-user-${userId}` : CART_STORAGE_GUEST_KEY;
}

function loadCartFromStorage(key: string): CartItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as CartItem[]) : [];
  } catch {
    return [];
  }
}

function saveCartToStorage(key: string, items: CartItem[]) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(key, JSON.stringify(items));
  } catch {
    // ignore
  }
}

function computeTotals(items: CartItem[]): CartTotals {
  const subtotal = items.reduce((sum, i) => sum + i.subtotal, 0);
  const tax = subtotal * IVA_RATE;
  const total = subtotal + tax;
  return { subtotal, tax, total };
}

export interface AddToCartInput {
  productId: string;
  productName: string;
  sku?: string;
  productImage: string;
  variantId?: string;
  variantName?: string;
  areaM2: number;
  basePricePerM2: number;
  variantPriceModifier?: number;
  wasteFactor: number;
  volumeRules: VolumeRule[];
  simulationId?: string;
  simulationImage?: string;
}

export function useCart() {
  const { user } = db.useAuth();
  const userId = user?.id ?? null;
  const storageKey = getCartStorageKey(userId);
  const [items, setItems] = useState<CartItem[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const prevUserIdRef = useRef<string | null>(null);

  // Cargar carrito cuando cambia el usuario (guest o usuario autenticado).
  // Si hubo logout, forzamos guest vacío.
  useEffect(() => {
    const prevUserId = prevUserIdRef.current;
    const isLogout = prevUserId !== null && userId === null;

    if (isLogout) {
      saveCartToStorage(getCartStorageKey(null), []);
      setItems([]);
    } else {
      setItems(loadCartFromStorage(storageKey));
    }

    prevUserIdRef.current = userId;
    setHydrated(true);
  }, [storageKey, userId]);

  // Persistir siempre al storage correspondiente al estado de auth actual.
  useEffect(() => {
    if (!hydrated) return;
    saveCartToStorage(storageKey, items);
  }, [items, hydrated, storageKey]);

  const addItem = useCallback(
    (input: AddToCartInput) => {
      const pricePerM2 =
        input.basePricePerM2 + (input.variantPriceModifier ?? 0);
      const quote = calculateQuote(
        input.areaM2,
        input.basePricePerM2,
        input.variantPriceModifier ?? 0,
        input.wasteFactor,
        input.volumeRules
      );
      const newId = generateCartItemId();
      const newItem: CartItem = {
        id: newId,
        productId: input.productId,
        productName: input.productName,
        sku: input.sku,
        productImage: input.productImage,
        variantId: input.variantId,
        variantName: input.variantName,
        areaM2: input.areaM2,
        pricePerM2,
        wasteFactor: input.wasteFactor,
        volumeDiscount: quote.volumeDiscount,
        subtotal: quote.subtotal,
        simulationId: input.simulationId,
        simulationImage: input.simulationImage,
        basePricePerM2: input.basePricePerM2,
        variantPriceModifier: input.variantPriceModifier,
        volumeRules: input.volumeRules,
      };
      setItems((prev) => [...prev, newItem]);
      return newItem.id;
    },
    []
  );

  const removeItem = useCallback(
    (itemId: string) => {
      setItems((prev) => prev.filter((i) => i.id !== itemId));
    },
    []
  );

  const updateItemArea = useCallback(
    (
      itemId: string,
      areaM2: number,
      opts?: {
        basePricePerM2: number;
        variantPriceModifier?: number;
        wasteFactor: number;
        volumeRules: VolumeRule[];
      }
    ) => {
      setItems((prev) =>
        prev.map((i) => {
          if (i.id !== itemId) return i;
          const base = opts?.basePricePerM2 ?? i.basePricePerM2 ?? i.pricePerM2;
          const mod = opts?.variantPriceModifier ?? i.variantPriceModifier ?? 0;
          const waste = opts?.wasteFactor ?? i.wasteFactor;
          const rules = opts?.volumeRules ?? i.volumeRules ?? [];
          const quote = calculateQuote(areaM2, base, mod, waste, rules);
          const pricePerM2 = base + mod;
          return {
            ...i,
            areaM2,
            pricePerM2,
            volumeDiscount: quote.volumeDiscount,
            subtotal: quote.subtotal,
          };
        })
      );
    },
    []
  );

  const clear = useCallback(() => {
    setItems([]);
    saveCartToStorage(storageKey, []);
  }, [storageKey]);

  const totals = computeTotals(items);
  const count = items.length;

  return {
    items,
    count,
    totals,
    hydrated,
    addItem,
    removeItem,
    updateItemArea,
    clear,
  };
}
