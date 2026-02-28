"use client";

import { useState } from "react";
import Link from "next/link";
import { db } from "@/lib/instant";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Plus, Pencil, Trash2, Loader2 } from "lucide-react";
import { formatCurrency } from "@/lib/utils";

interface Product {
  id: string;
  name: string;
  slug: string;
  basePrice: number;
  stockQty: number;
  stockStatus: string;
  status: string;
  images?: string[];
  category?: { name: string; environment?: string };
  variants?: { id: string }[];
  volumeRules?: { id: string }[];
}

function DeleteConfirmDialog({
  product,
  onClose,
}: {
  product: Product;
  onClose: () => void;
}) {
  const [deleting, setDeleting] = useState(false);

  const handleDelete = async () => {
    setDeleting(true);
    try {
      const txs: Parameters<typeof db.transact>[0] = [];

      if (product.variants?.length) {
        for (const v of product.variants) {
          txs.push(db.tx.variants[v.id].delete());
        }
      }
      if (product.volumeRules?.length) {
        for (const r of product.volumeRules) {
          txs.push(db.tx.volumeRules[r.id].delete());
        }
      }
      txs.push(db.tx.products[product.id].delete());

      await db.transact(txs);
      onClose();
    } catch (err) {
      console.error("Error al eliminar producto:", err);
      setDeleting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-sm rounded-xl border border-[var(--border)] bg-[var(--background)] p-6 shadow-lg">
        <h3 className="text-lg font-semibold text-[var(--foreground)]">
          Eliminar producto
        </h3>
        <p className="mt-2 text-sm text-[var(--foreground)]/70">
          ¿Estás seguro de que deseas eliminar{" "}
          <strong>{product.name}</strong>? Esta acción no se puede deshacer.
        </p>
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="outline" size="sm" onClick={onClose} disabled={deleting}>
            Cancelar
          </Button>
          <Button variant="destructive" size="sm" onClick={handleDelete} disabled={deleting}>
            {deleting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Trash2 className="mr-2 h-4 w-4" />}
            Eliminar
          </Button>
        </div>
      </div>
    </div>
  );
}

export default function AdminProductosPage() {
  const [productToDelete, setProductToDelete] = useState<Product | null>(null);

  const { data, isLoading, error } = db.useQuery({
    products: {
      category: {},
      variants: {},
      volumeRules: {},
    },
    categories: {},
  });

  if (error) {
    return (
      <div className="rounded-lg border border-[var(--destructive)]/50 bg-[var(--destructive)]/10 p-4 text-[var(--destructive)]">
        Error al cargar. ¿Tienes NEXT_PUBLIC_INSTANT_APP_ID y el schema sincronizado?
      </div>
    );
  }

  const products = (data?.products ?? []) as Product[];
  const categories = data?.categories ?? [];

  return (
    <div>
      {productToDelete && (
        <DeleteConfirmDialog
          product={productToDelete}
          onClose={() => setProductToDelete(null)}
        />
      )}

      <div className="flex items-center justify-between">
        <h1 className="font-serif text-2xl font-semibold text-[var(--foreground)]">
          Productos
        </h1>
        <Button asChild>
          <Link href="/admin/productos/nuevo" className="gap-2">
            <Plus className="h-5 w-5" />
            Nuevo producto
          </Link>
        </Button>
      </div>
      <p className="mt-1 text-sm text-[var(--foreground)]/70">
        {categories.length === 0 && "Crea al menos una categoría al crear tu primer producto."}
      </p>

      {isLoading ? (
        <div className="mt-8 space-y-4">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-16 w-full rounded-lg" />
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="mt-8 rounded-lg border border-[var(--border)] p-8 text-center text-[var(--foreground)]/70">
          No hay productos. Agrega tu primer producto desde &quot;Nuevo producto&quot;.
        </div>
      ) : (
        <div className="mt-8 overflow-hidden rounded-lg border border-[var(--border)]">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--border)] bg-[var(--muted)]/50">
                <th className="p-3 font-medium">Imagen</th>
                <th className="p-3 font-medium">Nombre</th>
                <th className="p-3 font-medium">Categoría</th>
                <th className="p-3 font-medium">Precio base</th>
                <th className="p-3 font-medium">Stock</th>
                <th className="p-3 font-medium">Estado</th>
                <th className="p-3 font-medium">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {products.map((p) => (
                <tr key={p.id} className="border-b border-[var(--border)]">
                  <td className="p-3">
                    {p.images?.[0] ? (
                      <img
                        src={p.images[0]}
                        alt=""
                        className="h-12 w-12 rounded object-cover"
                      />
                    ) : (
                      <div className="h-12 w-12 rounded bg-[var(--muted)]" />
                    )}
                  </td>
                  <td className="p-3 font-medium">{p.name}</td>
                  <td className="p-3">
                    {p.category?.name ?? "—"}
                    {p.category?.environment && (
                      <span className="ml-1.5 text-xs text-[var(--foreground)]/50">
                        ({p.category.environment === "exterior" ? "Ext" : "Int"})
                      </span>
                    )}
                  </td>
                  <td className="p-3">{formatCurrency(p.basePrice ?? 0)}/m²</td>
                  <td className="p-3">{p.stockQty ?? 0}</td>
                  <td className="p-3">
                    <Badge
                      variant={
                        p.status === "active"
                          ? "default"
                          : p.status === "paused"
                          ? "secondary"
                          : "outline"
                      }
                    >
                      {p.status === "active" ? "Activo" : p.status === "paused" ? "Pausado" : "Borrador"}
                    </Badge>
                  </td>
                  <td className="p-3">
                    <div className="flex items-center gap-1">
                      <Button variant="ghost" size="sm" asChild>
                        <Link href={`/admin/productos/${p.id}`} className="gap-1">
                          <Pencil className="h-4 w-4" />
                          Editar
                        </Link>
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-[var(--foreground)]/50 hover:text-[var(--destructive)]"
                        onClick={() => setProductToDelete(p)}
                        aria-label={`Eliminar ${p.name}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
