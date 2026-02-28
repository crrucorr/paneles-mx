"use client";

import { useState, useMemo, useEffect } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatCurrency } from "@/lib/utils";

interface PriceCalculatorProps {
  pricePerUnit: number;
  unit: "pieza" | "caja";
  piecesPerBox?: number;
  dimHeight?: number;
  dimWidth?: number;
  dimUnit?: "m" | "cm" | "mm";
  onCalculationChange?: (result: { areaM2: number; requiredUnits: number; total: number }) => void;
}

export function PriceCalculator({
  pricePerUnit,
  unit,
  piecesPerBox,
  dimHeight,
  dimWidth,
  dimUnit = "cm",
  onCalculationChange,
}: PriceCalculatorProps) {
  const [width, setWidth] = useState("");
  const [height, setHeight] = useState("");

  const widthM = parseFloat(width) || 0;
  const heightM = parseFloat(height) || 0;
  const areaM2 = widthM * heightM;
  const dimFactor = dimUnit === "m" ? 1 : dimUnit === "cm" ? 0.01 : 0.001;
  const pieceHeightM = (dimHeight ?? 0) * dimFactor;
  const pieceWidthM = (dimWidth ?? 0) * dimFactor;
  const pieceAreaM2 = pieceHeightM > 0 && pieceWidthM > 0 ? pieceHeightM * pieceWidthM : 0;
  const coveragePerUnitM2 =
    unit === "caja"
      ? pieceAreaM2 * Math.max(1, piecesPerBox ?? 0)
      : pieceAreaM2;

  const requiredUnits = useMemo(() => {
    if (areaM2 <= 0 || coveragePerUnitM2 <= 0) return 0;
    return Math.max(1, Math.ceil(areaM2 / coveragePerUnitM2));
  }, [areaM2, coveragePerUnitM2]);

  const total = requiredUnits * pricePerUnit;

  useEffect(() => {
    onCalculationChange?.({ areaM2, requiredUnits, total });
  }, [areaM2, requiredUnits, total, onCalculationChange]);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label>Ancho (m)</Label>
          <Input
            type="number"
            step="0.01"
            min="0"
            placeholder="0"
            value={width}
            onChange={(e) => setWidth(e.target.value)}
          />
        </div>
        <div>
          <Label>Alto (m)</Label>
          <Input
            type="number"
            step="0.01"
            min="0"
            placeholder="0"
            value={height}
            onChange={(e) => setHeight(e.target.value)}
          />
        </div>
      </div>
      {areaM2 > 0 && (
        <div className="rounded-lg border border-[var(--border)] bg-[var(--muted)]/30 p-4">
          <p className="text-sm text-[var(--foreground)]/70">
            <strong>{areaM2.toFixed(2)} m²</strong>
            {requiredUnits > 0 && (
              <>
                {" — "}
                <strong className="text-[var(--foreground)]">{formatCurrency(total)} MXN</strong>
              </>
            )}
          </p>
          {requiredUnits > 0 && (
            <ul className="mt-2 space-y-1 text-xs text-[var(--foreground)]/60">
              <li>Precio: {formatCurrency(pricePerUnit)} / {unit}</li>
              <li>Cantidad estimada: {requiredUnits} {requiredUnits === 1 ? unit : `${unit}s`}</li>
              <li>Cobertura por {unit}: {coveragePerUnitM2.toFixed(3)} m²</li>
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
