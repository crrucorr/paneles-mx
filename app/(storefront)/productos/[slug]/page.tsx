"use client";

import { use, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { db } from "@/lib/instant";
import { useCartContext } from "@/providers/cart-provider";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PriceCalculator } from "@/components/storefront/price-calculator";
import { VariantSelector } from "@/components/storefront/variant-selector";
import { formatCurrency } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";
import { Sparkles } from "lucide-react";

function WhatsAppIcon({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      aria-hidden
    >
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
    </svg>
  );
}

export default function ProductoSlugPage({ params }: { params: Promise<{ slug?: string }> }) {
  const resolved = use(params);
  const slug = (resolved?.slug ?? "") as string;
  const router = useRouter();
  const [selectedVariantId, setSelectedVariantId] = useState<string | null>(null);
  const [areaM2, setAreaM2] = useState(0);
  const [qty, setQty] = useState(1);
  const { addItem } = useCartContext();

  const handleCalculationChange = useCallback(({ areaM2: a, requiredUnits: units }: { areaM2: number; requiredUnits: number }) => {
    setAreaM2(a);
    if (a > 0 && units > 0) setQty(Math.max(1, units));
  }, []);

  const { data, isLoading, error } = db.useQuery(
    slug
      ? {
          products: {
            $: { where: { slug, status: "active" } },
            category: {},
            variants: {},
            volumeRules: {},
          },
        }
      : null
  );

  const product = data?.products?.[0];

  if (error || (slug && !isLoading && !product)) {
    return (
      <div className="container mx-auto px-4 py-12">
        <p className="text-[var(--destructive)]">Producto no encontrado.</p>
        <Button asChild className="mt-4">
          <Link href="/productos">Ver catálogo</Link>
        </Button>
      </div>
    );
  }

  if (isLoading || !product) {
    return (
      <div className="container mx-auto px-4 py-12">
        <Skeleton className="h-8 w-48" />
        <div className="mt-8 grid gap-8 lg:grid-cols-2">
          <Skeleton className="aspect-square rounded-xl" />
          <Skeleton className="h-96 rounded-xl" />
        </div>
      </div>
    );
  }

  const raw = product as {
    category?: { name: string; slug: string } | { name: string; slug: string }[];
    variants?: { id: string; name: string; sku?: string; color?: string; priceModifier: number; image?: string; stockQty?: number }[];
    volumeRules?: { minM2: number; discountPct: number }[];
    images?: string[];
    basePrice?: number;
    dimHeight?: number;
    dimWidth?: number;
    dimThickness?: number;
    dimUnit?: "m" | "cm" | "mm";
    unit?: string;
    piecesPerBox?: number;
    lowStockThreshold?: number;
    stockStatus?: string;
    specs?: Record<string, string>;
    name: string;
    description?: string;
  };
  const category = Array.isArray(raw.category) ? raw.category[0] : raw.category;
  const variants = raw.variants ?? [];
  const volumeRules = raw.volumeRules ?? [];
  const images = raw.images ?? [];
  const basePrice = raw.basePrice ?? 0;
  const dimHeight = raw.dimHeight;
  const dimWidth = raw.dimWidth;
  const dimThickness = raw.dimThickness;
  const dimUnit = raw.dimUnit ?? "cm";
  const unit = raw.unit ?? "pieza";
  const piecesPerBox = raw.piecesPerBox;
  const presentationLabel = unit === "caja" ? "Caja" : "Pieza";
  const salesPhone = process.env.NEXT_PUBLIC_WHATSAPP_SALES_NUMBER ?? "525500000000";
  const whatsappHref = `https://wa.me/${salesPhone}?text=${encodeURIComponent(
    `Hola, me interesa el producto ${raw.name}. ¿Me pueden asesorar con la compra?`
  )}`;
  const selectedVariant = variants.find((v) => v.id === selectedVariantId) ?? variants[0];
  const selectedVariantPrice = selectedVariant?.priceModifier ?? basePrice;
  const productTitle = `${raw.name}${selectedVariant?.name ? ` ${selectedVariant.name}` : ""}`.trim();
  const mainImage = selectedVariant?.image || variants[0]?.image || images[0];
  const variantImages = variants
    .map((v) => ({ id: v.id, name: v.name, image: v.image }))
    .filter((v): v is { id: string; name: string; image: string } => Boolean(v.image));
  const stockStatus = raw.stockStatus;
  const lowStockThreshold = typeof raw.lowStockThreshold === "number" ? raw.lowStockThreshold : 10;
  const selectedVariantStockQty = selectedVariant?.stockQty;
  const selectedVariantStockStatus =
    typeof selectedVariantStockQty === "number"
      ? selectedVariantStockQty === 0
        ? "out_of_stock"
        : selectedVariantStockQty <= lowStockThreshold
          ? "low_stock"
          : "in_stock"
      : stockStatus;
  const selectedVariantStockLabel =
    selectedVariantStockStatus === "out_of_stock"
      ? "Agotado"
      : selectedVariantStockStatus === "low_stock"
        ? "!!! Quedan pocas unidades !!!"
        : "En stock";
  const selectedVariantStockClassName =
    selectedVariantStockStatus === "out_of_stock"
      ? "text-[var(--destructive)]"
      : selectedVariantStockStatus === "low_stock"
        ? "text-[var(--destructive)] font-semibold"
        : "text-green-600";
  const specs = raw.specs ?? {};

  return (
    <div className="container mx-auto px-4 py-8">
      <nav className="mb-6 text-sm text-[var(--foreground)]/70">
        <Link href="/" className="hover:text-[var(--primary)]">Inicio</Link>
        {" / "}
        <Link href="/productos" className="hover:text-[var(--primary)]">Productos</Link>
        {category && (
          <>
            {" / "}
            <span>{category.name}</span>
          </>
        )}
        {" / "}
        <span className="text-[var(--foreground)]">{raw.name}</span>
      </nav>

      <div className="grid gap-8 lg:grid-cols-2">
        <div className="space-y-4">
          <div className="relative aspect-square overflow-hidden rounded-xl bg-[var(--muted)]">
            {mainImage ? (
              <Image
                src={mainImage}
                alt={raw.name}
                fill
                className="object-cover"
                priority
                sizes="(max-width: 1024px) 100vw, 50vw"
              />
            ) : (
              <div className="flex h-full items-center justify-center text-[var(--foreground)]/40">
                Sin imagen
              </div>
            )}
          </div>
          {variantImages.length > 1 && (
            <div className="flex gap-2 overflow-x-auto pb-2">
              {variantImages.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  className="relative h-20 w-20 shrink-0 overflow-hidden rounded-lg border border-[var(--border)]"
                  onClick={() => setSelectedVariantId(v.id)}
                  aria-label={`Seleccionar tono ${v.name}`}
                >
                  <Image src={v.image} alt="" fill className="object-cover" sizes="80px" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div>
          <h1 className="font-serif text-3xl font-semibold text-[var(--foreground)]">
            {productTitle}
          </h1>
          {selectedVariant?.sku && (
            <p className="mt-1 text-sm text-[var(--foreground)]/60">
              SKU: {selectedVariant.sku}
            </p>
          )}
          <p className="mt-2 text-xl text-[var(--primary)]">
            {formatCurrency(selectedVariantPrice)}
          </p>
          <p className="mt-1 text-sm text-[var(--foreground)]/70">
            Presentación: {presentationLabel}
            {unit === "caja" && typeof piecesPerBox === "number" && piecesPerBox > 0
              ? ` (${piecesPerBox} piezas por caja)`
              : ""}
          </p>

          <div className="mt-6">
            <VariantSelector
              variants={variants.map((v: { id: string; name: string; color?: string; image?: string; priceModifier: number; stockQty?: number }) => ({
                id: v.id,
                name: v.name,
                color: v.color,
                image: v.image,
                priceModifier: 0,
                stockStatus:
                  typeof v.stockQty === "number"
                    ? v.stockQty === 0
                      ? "out_of_stock"
                      : v.stockQty <= lowStockThreshold
                        ? "low_stock"
                        : "in_stock"
                    : undefined,
              }))}
              selectedId={selectedVariantId ?? variants[0]?.id ?? null}
              onSelect={setSelectedVariantId}
            />
            {selectedVariantStockStatus && (
              <p className={`mt-4 text-sm ${selectedVariantStockClassName}`}>
                {selectedVariantStockLabel}
              </p>
            )}
          </div>

          <div className="mt-6">
            <p className="mb-2 text-sm font-medium">Calcula por m²</p>
            <PriceCalculator
              pricePerUnit={selectedVariantPrice}
              unit={unit === "caja" ? "caja" : "pieza"}
              piecesPerBox={piecesPerBox}
              dimHeight={dimHeight}
              dimWidth={dimWidth}
              dimUnit={dimUnit}
              onCalculationChange={handleCalculationChange}
            />
          </div>

          <div className="mt-8 flex flex-wrap gap-3">
            <div className="inline-flex h-12 items-center rounded-lg border border-[var(--border)] bg-[var(--background)]">
              <button
                type="button"
                className="h-full px-3 text-lg text-[var(--foreground)]/70 hover:bg-[var(--muted)]"
                onClick={() => setQty((prev) => Math.max(1, prev - 1))}
                aria-label="Restar cantidad"
              >
                -
              </button>
              <input
                type="number"
                min={1}
                value={qty}
                onChange={(e) => {
                  const next = Math.max(1, Number(e.target.value) || 1);
                  setQty(next);
                }}
                onFocus={(e) => e.currentTarget.select()}
                className="h-full w-16 border-x border-[var(--border)] bg-transparent text-center text-sm [appearance:textfield] outline-none [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                aria-label="Cantidad de artículos"
              />
              <button
                type="button"
                className="h-full px-3 text-lg text-[var(--foreground)]/70 hover:bg-[var(--muted)]"
                onClick={() => setQty((prev) => prev + 1)}
                aria-label="Sumar cantidad"
              >
                +
              </button>
            </div>
            <Button
              size="lg"
              className="min-w-[190px] justify-center"
              onClick={() => {
                addItem({
                  productId: product.id,
                  productName: raw.name,
                  sku: selectedVariant?.sku,
                  productImage: mainImage ?? "",
                  variantId: selectedVariant?.id,
                  variantName: selectedVariant?.name,
                  areaM2: qty,
                  basePricePerM2: selectedVariantPrice,
                  variantPriceModifier: 0,
                  wasteFactor: 0,
                  volumeRules: [],
                });
                router.push("/carrito");
              }}
              disabled={qty < 1}
            >
              Agregar al carrito
            </Button>
            <Button asChild variant="secondary" size="lg" className="min-w-[190px] justify-center gap-2">
              <Link href={`/simulador?producto=${slug}`}>
                <Sparkles className="h-5 w-5" />
                Visualízalo en tu espacio
              </Link>
            </Button>
            <Button asChild variant="outline" size="lg" className="min-w-[190px] justify-center gap-2">
              <a href={whatsappHref} target="_blank" rel="noopener noreferrer">
                <WhatsAppIcon className="h-5 w-5 text-[#25D366]" />
                Hablar con un asesor
              </a>
            </Button>
          </div>

        </div>
      </div>

      <div className="mt-12">
        <Tabs defaultValue="desc">
          <TabsList className="bg-[var(--muted)]">
            <TabsTrigger value="desc">Descripción</TabsTrigger>
            <TabsTrigger value="specs">Ficha técnica</TabsTrigger>
            <TabsTrigger value="volume">Descuentos por volumen</TabsTrigger>
          </TabsList>
          <TabsContent value="desc" className="mt-4">
            <ul className="list-disc space-y-1 pl-5 text-[var(--foreground)]/80">
              <li>
                <strong>Presentación:</strong>{" "}
                {unit === "caja"
                  ? `Caja${typeof piecesPerBox === "number" && piecesPerBox > 0 ? ` (${piecesPerBox} piezas por caja)` : ""}`
                  : "Pieza"}
              </li>
              {(typeof dimHeight === "number" || typeof dimWidth === "number" || typeof dimThickness === "number") && (
                <li>
                  <strong>Medidas:</strong>{" "}
                  {[
                    typeof dimHeight === "number" && dimHeight > 0 ? `Alto: ${dimHeight} ${dimUnit ?? "cm"}` : null,
                    typeof dimWidth === "number" && dimWidth > 0 ? `Ancho: ${dimWidth} ${dimUnit ?? "cm"}` : null,
                    typeof dimThickness === "number" && dimThickness > 0 ? `Espesor: ${dimThickness} ${dimUnit ?? "cm"}` : null,
                  ]
                    .filter(Boolean)
                    .join(" · ") || "—"}
                </li>
              )}
              {volumeRules.length > 0 && (
                <li>
                  <strong>Descuentos por mayoreo:</strong>{" "}
                  {volumeRules
                    .sort((a, b) => a.minM2 - b.minM2)
                    .map((r) => `orden mínima ${r.minM2} unidades: ${r.discountPct}% de descuento`)
                    .join("; ")}
                </li>
              )}
            </ul>
            {raw.description?.trim() && (
              <p className="mt-4 whitespace-pre-wrap text-[var(--foreground)]/80">
                {raw.description}
              </p>
            )}
          </TabsContent>
          <TabsContent value="specs" className="mt-4">
            {Object.keys(specs).length === 0 ? (
              <p className="text-[var(--foreground)]/70">Sin ficha técnica.</p>
            ) : (
              <table className="w-full max-w-md text-sm">
                <tbody>
                  {Object.entries(specs).map(([key, value]) => (
                    <tr key={key} className="border-b border-[var(--border)]">
                      <td className="py-2 font-medium capitalize text-[var(--foreground)]/70">{key}</td>
                      <td className="py-2">{value}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </TabsContent>
          <TabsContent value="volume" className="mt-4">
            {volumeRules.length === 0 ? (
              <p className="text-[var(--foreground)]/70">Sin descuentos por volumen.</p>
            ) : (
              <table className="w-full max-w-md text-sm">
                <thead>
                  <tr className="border-b border-[var(--border)]">
                    <th className="py-2 text-left font-medium">Orden mínima</th>
                    <th className="py-2 text-left font-medium">Descuento</th>
                  </tr>
                </thead>
                <tbody>
                  {volumeRules
                    .sort((a, b) => a.minM2 - b.minM2)
                    .map((r) => (
                      <tr key={r.minM2} className="border-b border-[var(--border)]">
                        <td className="py-2">{r.minM2}</td>
                        <td className="py-2">{r.discountPct}%</td>
                      </tr>
                    ))}
                </tbody>
              </table>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
