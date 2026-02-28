"use client";

import Link from "next/link";
import { db } from "@/lib/instant";
import { Button } from "@/components/ui/button";
import { ProductForm } from "@/components/admin/product-form";
import { ArrowLeft } from "lucide-react";

export default function AdminProductoNuevoPage() {
  const { data, isLoading } = db.useQuery({ categories: {} });
  const categories = (data?.categories ?? []).map((c: { id: string; name: string; slug: string; environment?: string }) => ({
    id: c.id,
    name: c.name,
    slug: c.slug,
    environment: c.environment,
  }));

  return (
    <div>
      <Button variant="ghost" size="sm" asChild className="mb-4 gap-1">
        <Link href="/admin/productos">
          <ArrowLeft className="h-4 w-4" />
          Volver a productos
        </Link>
      </Button>
      <h1 className="font-serif text-2xl font-semibold text-[var(--foreground)]">
        Nuevo producto
      </h1>
      <p className="mt-1 text-sm text-[var(--foreground)]/70">
        Completa los datos del producto. Si falta una categoría, puedes crearla desde el formulario.
      </p>
      {isLoading ? (
        <p className="mt-8 text-[var(--foreground)]/70">Cargando categorías…</p>
      ) : (
        <div className="mt-8">
          <ProductForm categories={categories} />
        </div>
      )}
    </div>
  );
}
