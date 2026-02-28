export interface VolumeRule {
  minM2: number;
  discountPct: number;
}

export interface QuoteCalculation {
  areaM2: number;
  pricePerM2: number;
  wasteFactor: number;
  volumeDiscount: number;
  subtotalBeforeWaste: number;
  wasteAmount: number;
  discountAmount: number;
  subtotal: number;
  tax: number;
  total: number;
}

const IVA_RATE = 0.16;

/**
 * Calcula cotización por m² con desperdicio, descuento por volumen e IVA.
 */
export function calculateQuote(
  areaM2: number,
  basePricePerM2: number,
  variantPriceModifier: number,
  wasteFactor: number,
  volumeRules: VolumeRule[]
): QuoteCalculation {
  const pricePerM2 = basePricePerM2 + variantPriceModifier;
  const effectiveArea = areaM2 * (1 + wasteFactor);
  const subtotalBeforeDiscount = effectiveArea * pricePerM2;

  const applicableRule = volumeRules
    .filter((r) => areaM2 >= r.minM2)
    .sort((a, b) => b.minM2 - a.minM2)[0];

  const volumeDiscount = applicableRule?.discountPct ?? 0;
  const discountAmount = subtotalBeforeDiscount * (volumeDiscount / 100);
  const subtotal = subtotalBeforeDiscount - discountAmount;
  const tax = subtotal * IVA_RATE;
  const total = subtotal + tax;

  return {
    areaM2,
    pricePerM2,
    wasteFactor,
    volumeDiscount,
    subtotalBeforeWaste: areaM2 * pricePerM2,
    wasteAmount: (effectiveArea - areaM2) * pricePerM2,
    discountAmount,
    subtotal,
    tax,
    total,
  };
}

/**
 * Dado un área en m² y reglas de volumen, devuelve el % de descuento aplicable.
 */
export function getVolumeDiscountPct(areaM2: number, volumeRules: VolumeRule[]): number {
  const rule = volumeRules
    .filter((r) => areaM2 >= r.minM2)
    .sort((a, b) => b.minM2 - a.minM2)[0];
  return rule?.discountPct ?? 0;
}
