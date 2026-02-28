import type { VolumeRule } from "@/lib/pricing";

/**
 * Item del carrito según PRD sección 7.1.
 * Persistencia: localStorage (invitados) o InstantDB (usuarios autenticados en Fase 5).
 */
export interface CartItem {
  id: string;
  productId: string;
  productName: string;
  sku?: string;
  productImage: string;
  variantId?: string;
  variantName?: string;
  areaM2: number;
  pricePerM2: number;
  wasteFactor: number;
  volumeDiscount: number;
  subtotal: number;
  simulationId?: string;
  simulationImage?: string;
  /** Para recalcular al editar área en carrito */
  basePricePerM2?: number;
  variantPriceModifier?: number;
  volumeRules?: VolumeRule[];
}

export interface CartTotals {
  subtotal: number;
  tax: number;
  total: number;
}

export function generateCartItemId(): string {
  return `ci_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}
