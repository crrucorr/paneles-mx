"use client";

import { use } from "react";
import Link from "next/link";
import { db } from "@/lib/instant";
import { Button } from "@/components/ui/button";
import { ProductForm } from "@/components/admin/product-form";
import { ArrowLeft } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

function mapProductToForm(p: {
  id: string;
  name: string;
  slug: string;
  description?: string;
  status: string;
  basePrice: number;
  wasteFactor: number;
  unit?: string;
  piecesPerBox?: number;
  dimHeight?: number;
  dimWidth?: number;
  dimThickness?: number;
  dimUnit?: string;
  images: string[];
  specs?: Record<string, string>;
  stockQty: number;
  category?: { id: string; environment?: string } | { id: string; environment?: string }[];
  volumeRules?: { id: string; minM2: number; discountPct: number }[];
  variants?: { id: string; name: string; sku: string; color?: string; texture?: string; finish?: string; priceModifier: number; stockQty: number; image?: string }[];
}) {
  const cat = p.category;
  const catObj = Array.isArray(cat) ? cat[0] : cat;
  const categoryId = catObj?.id ?? "";
  const environment = (catObj as { environment?: string })?.environment as "interior" | "exterior" | undefined;
  return {
    name: p.name,
    slug: p.slug,
    description: p.description ?? "",
    categoryId,
    environment,
    status: p.status as "draft" | "active" | "paused",
    basePrice: p.basePrice ?? 0,
    wasteFactor: (p.wasteFactor ?? 0) * 100,
    unit: (p.unit as "pieza" | "caja") ?? "pieza",
    piecesPerBox: p.piecesPerBox ?? undefined,
    dimHeight: p.dimHeight ?? undefined,
    dimWidth: p.dimWidth ?? undefined,
    dimThickness: p.dimThickness ?? undefined,
    dimUnit: (p.dimUnit as "m" | "cm" | "mm") ?? "cm",
    images: Array.isArray(p.images) ? p.images : [],
    specs: p.specs ?? {},
    stockQty: p.stockQty ?? 0,
    lowStockThreshold: 10,
    volumeRules: (p.volumeRules ?? []).map((r: { minM2: number; discountPct: number }) => ({ minM2: r.minM2, discountPct: r.discountPct })),
    variants: (p.variants ?? []).map((v: { name: string; sku: string; color?: string; texture?: string; finish?: string; priceModifier: number; stockQty: number; image?: string }) => ({
      name: v.name,
      sku: v.sku,
      color: v.color ?? "",
      texture: v.texture ?? "",
      finish: v.finish ?? "",
      priceModifier: v.priceModifier ?? 0,
      stockQty: v.stockQty ?? 0,
      image: v.image ?? "",
    })),
  };
}

export default function AdminProductoEditPage({ params }: { params: Promise<{ id?: string }> }) {
  const resolved = use(params);
  const id = (resolved?.id ?? "") as string;

  const { data, isLoading, error } = db.useQuery(
    id
      ? {
          products: {
            $: { where: { id } },
            category: {},
            volumeRules: {},
            variants: {},
          },
        }
      : null
  );

  const product = data?.products?.[0];

  const categoriesQuery = db.useQuery({ categories: {} });
  const allCategories = (categoriesQuery.data?.categories ?? []).map(
    (c: { id: string; name: string; slug: string; environment?: string }) => ({ id: c.id, name: c.name, slug: c.slug, environment: c.environment })
  );

  if (error || (id && !isLoading && !product)) {
    return (
      <div>
        <Button variant="ghost" size="sm" asChild className="mb-4">
          <Link href="/admin/productos">Volver a productos</Link>
        </Button>
        <p className="text-[var(--destructive)]">Producto no encontrado o error al cargar.</p>
      </div>
    );
  }

  if (isLoading || !product) {
    return (
      <div>
        <Skeleton className="mb-4 h-9 w-32" />
        <Skeleton className="h-8 w-64" />
        <Skeleton className="mt-8 h-96 w-full" />
      </div>
    );
  }

  const initialData = mapProductToForm(product as Parameters<typeof mapProductToForm>[0]);
  const volumeRuleIds = (product as { volumeRules?: { id: string }[] }).volumeRules?.map((r) => r.id) ?? [];
  const variantIds = (product as { variants?: { id: string }[] }).variants?.map((v) => v.id) ?? [];

  return (
    <div>
      <Button variant="ghost" size="sm" asChild className="mb-4 gap-1">
        <Link href="/admin/productos">
          <ArrowLeft className="h-4 w-4" />
          Volver a productos
        </Link>
      </Button>
      <h1 className="font-serif text-2xl font-semibold text-[var(--foreground)]">
        Editar producto
      </h1>
      <p className="mt-1 text-sm text-[var(--foreground)]/70">
        {product.name}
      </p>
      <div className="mt-8">
        <ProductForm
          categories={allCategories}
          productId={id}
          initialData={initialData}
          existingVolumeRuleIds={volumeRuleIds}
          existingVariantIds={variantIds}
        />
      </div>
    </div>
  );
}
