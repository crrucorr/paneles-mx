"use client";

import { useState } from "react";
import { db } from "@/lib/instant";
import { ProductCard } from "@/components/storefront/product-card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import Link from "next/link";

function ProductosContent() {
  const [categoriaSlug, setCategoriaSlug] = useState<string>("all");

  const { data, isLoading, error } = db.useQuery({
    products: {
      $: { where: { status: "active" } },
      category: {},
      variants: {},
    },
    categories: {},
  });

  const categories = data?.categories ?? [];
  let products = data?.products ?? [];

  if (categoriaSlug !== "all") {
    products = products.filter((p: { category?: { slug: string } }) => p.category?.slug === categoriaSlug);
  }

  if (error) {
    return (
      <div className="container mx-auto px-4 py-12">
        <p className="text-[var(--destructive)]">Error al cargar el catálogo.</p>
        <Button asChild className="mt-4">
          <Link href="/">Volver al inicio</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-12">
      <h1 className="font-serif text-3xl font-semibold text-[var(--foreground)]">
        Catálogo
      </h1>
      <p className="mt-2 text-[var(--foreground)]/70">
        Lambrín acústico, duela y SPC. Filtra por categoría.
      </p>

      <div className="mt-6 flex flex-wrap items-center gap-4">
        <Select
          value={categoriaSlug}
          onValueChange={setCategoriaSlug}
        >
          <SelectTrigger className="w-[220px]">
            <SelectValue placeholder="Categoría" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todas las categorías</SelectItem>
            {(() => {
              const cats = categories as { slug: string; name: string; environment?: string; sortOrder?: number }[];
              const interior = cats.filter((c) => c.environment === "interior").sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
              const exterior = cats.filter((c) => c.environment === "exterior").sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
              const other = cats.filter((c) => !c.environment);
              return (
                <>
                  {interior.length > 0 && (
                    <>
                      <div className="px-2 py-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--foreground)]/50">Interior</div>
                      {interior.map((c) => (
                        <SelectItem key={c.slug} value={c.slug}>{c.name}</SelectItem>
                      ))}
                    </>
                  )}
                  {exterior.length > 0 && (
                    <>
                      <div className="px-2 py-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--foreground)]/50">Exterior</div>
                      {exterior.map((c) => (
                        <SelectItem key={c.slug} value={c.slug}>{c.name}</SelectItem>
                      ))}
                    </>
                  )}
                  {other.map((c) => (
                    <SelectItem key={c.slug} value={c.slug}>{c.name}</SelectItem>
                  ))}
                </>
              );
            })()}
          </SelectContent>
        </Select>
      </div>

      {isLoading ? (
        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Skeleton key={i} className="aspect-[4/3] rounded-xl" />
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="mt-10 rounded-xl border border-[var(--border)] bg-[var(--muted)]/30 p-12 text-center">
          <p className="text-[var(--foreground)]/70">
            No hay productos en esta categoría. Explora otras o crea productos desde el panel de administración.
          </p>
          <Button asChild className="mt-4">
            <Link href="/productos">Ver todo</Link>
          </Button>
        </div>
      ) : (
        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((p: { id: string; name: string; slug: string; basePrice: number; images?: string[]; status?: string; stockStatus?: string; variants?: { name?: string; color?: string; image?: string }[] }) => (
            <ProductCard
              key={p.id}
              id={p.id}
              name={p.name}
              slug={p.slug}
              basePrice={p.basePrice}
              images={p.images ?? []}
              status={p.status}
              stockStatus={p.stockStatus}
              variants={p.variants ?? []}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export default function ProductosPage() {
  return <ProductosContent />;
}
