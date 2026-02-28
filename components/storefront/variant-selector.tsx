"use client";

import { cn } from "@/lib/utils";

export interface VariantOption {
  id: string;
  name: string;
  color?: string;
  texture?: string;
  finish?: string;
  image?: string;
  priceModifier: number;
  stockStatus?: "in_stock" | "low_stock" | "out_of_stock";
}

interface VariantSelectorProps {
  variants: VariantOption[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  formatPriceModifier?: (n: number) => string;
}

export function VariantSelector({
  variants,
  selectedId,
  onSelect,
  formatPriceModifier = (n) => (n > 0 ? `+$${n}` : n < 0 ? `-$${Math.abs(n)}` : ""),
}: VariantSelectorProps) {
  if (variants.length === 0) return null;

  return (
    <div className="space-y-2">
      <p className="text-sm font-medium text-[var(--foreground)]">Selecciona el tono que buscas</p>
      <div className="flex flex-wrap gap-2">
        {variants.map((v) => {
          const isSelected = selectedId === v.id;
          const isOutOfStock = v.stockStatus === "out_of_stock";
          return (
            <button
              key={v.id}
              type="button"
              onClick={() => onSelect(v.id)}
              className={cn(
                "relative overflow-hidden flex items-center gap-2 rounded-lg border px-3 py-2 text-sm transition-colors",
                isOutOfStock
                  ? isSelected
                    ? "border-[var(--foreground)]/20 bg-[var(--muted)] text-[var(--foreground)]/55"
                    : "border-[var(--border)] bg-[var(--muted)]/60 text-[var(--foreground)]/45"
                  : isSelected
                    ? "border-[var(--primary)] bg-[var(--primary)]/10 text-[var(--primary)]"
                    : "border-[var(--border)] hover:border-[var(--primary)]/50"
              )}
            >
              {isOutOfStock && (
                <span
                  className="pointer-events-none absolute left-[-25%] top-1/2 h-[2px] w-[150%] -translate-y-1/2 rotate-[-22deg] bg-[var(--foreground)]/35"
                  aria-hidden
                />
              )}
              {v.image ? (
                <span className="h-5 w-5 shrink-0 overflow-hidden rounded-full border border-[var(--border)]">
                  <img src={v.image} alt="" className="h-full w-full object-cover" />
                </span>
              ) : v.color ? (
                <span
                  className="h-5 w-5 shrink-0 rounded-full border border-[var(--border)]"
                  style={{ backgroundColor: v.color }}
                />
              ) : null}
              <span>{v.name}</span>
              {v.priceModifier !== 0 && (
                <span className="text-[var(--foreground)]/70">
                  {formatPriceModifier(v.priceModifier)}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
