"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useCartContext } from "@/providers/cart-provider";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { formatCurrency } from "@/lib/utils";
import { ShoppingBag, Trash2, FileDown, Loader2 } from "lucide-react";
import { db } from "@/lib/instant";

export default function CarritoPage() {
  const router = useRouter();
  const { items, totals, hydrated, removeItem, updateItemArea } =
    useCartContext();
  const { user } = db.useAuth();
  const { data: userData } = db.useQuery(
    user?.id
      ? {
          $users: {
            $: { where: { id: user.id } },
            profile: {},
          },
        }
      : null
  );
  const profileRow = userData?.$users?.[0]?.profile;
  const profile = Array.isArray(profileRow) ? profileRow[0] : profileRow;
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState("");
  const [pdfLoading, setPdfLoading] = useState(false);

  const startEdit = (id: string, areaM2: number) => {
    setEditingId(id);
    setEditValue(areaM2.toString());
  };

  const applyEdit = (id: string) => {
    const item = items.find((i) => i.id === id);
    if (!item) return;
    const val = parseFloat(editValue.replace(",", "."));
    if (!Number.isFinite(val) || val < 0.1) return;
    updateItemArea(id, val);
    setEditingId(null);
  };

  const handleDownloadPdf = async () => {
    if (items.length === 0) return;
    setPdfLoading(true);
    try {
      const res = await fetch("/api/quotes/pdf", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: profile?.name || undefined,
          email: user?.email || undefined,
          items: items.map((i) => ({
            productName: i.productName,
            sku: i.sku,
            variantName: i.variantName,
            areaM2: i.areaM2,
            pricePerM2: i.pricePerM2,
            wasteFactor: i.wasteFactor,
            volumeDiscount: i.volumeDiscount,
            subtotal: i.subtotal,
          })),
        }),
      });
      const data = await res.json();
      if (res.ok && data.url) {
        window.open(data.url, "_blank");
      }
    } finally {
      setPdfLoading(false);
    }
  };

  if (!hydrated) {
    return (
      <div className="container mx-auto px-4 py-12">
        <h1 className="font-serif text-3xl font-semibold text-[var(--foreground)]">
          Carrito
        </h1>
        <div className="mt-10 h-64 animate-pulse rounded-xl bg-[var(--muted)]" />
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="container mx-auto px-4 py-12">
        <h1 className="font-serif text-3xl font-semibold text-[var(--foreground)]">
          Carrito
        </h1>
        <Card className="mt-10 p-12 text-center">
          <CardContent className="p-0">
            <ShoppingBag className="mx-auto h-16 w-16 text-[var(--foreground)]/30" />
            <p className="mt-4 text-[var(--foreground)]/70">
              Tu carrito está vacío.
            </p>
            <Button asChild className="mt-6">
              <Link href="/productos">Ir al catálogo</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="font-serif text-3xl font-semibold text-[var(--foreground)]">
        Carrito
      </h1>

      <div className="mt-8 grid gap-8 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <ul className="space-y-4">
            {items.map((item) => (
              <li
                key={item.id}
                className="flex flex-wrap items-center gap-4 rounded-xl border border-[var(--border)] bg-[var(--background)] p-4"
              >
                <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-lg bg-[var(--muted)]">
                  <Image
                    src={item.simulationImage || item.productImage}
                    alt={item.productName}
                    fill
                    className="object-cover"
                    sizes="80px"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-medium text-[var(--foreground)]">
                    {item.productName}
                    {item.variantName ? ` — ${item.variantName}` : ""}
                  </p>
                  {item.sku && (
                    <p className="text-xs text-[var(--foreground)]/60">
                      SKU: {item.sku}
                    </p>
                  )}
                  <p className="text-sm text-[var(--foreground)]/70">
                    {formatCurrency(item.pricePerM2)}/m²
                    {item.volumeDiscount > 0 && (
                      <> · Descuento {item.volumeDiscount}%</>
                    )}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {editingId === item.id ? (
                    <>
                      <Input
                        type="number"
                        step="0.01"
                        min="0.1"
                        value={editValue}
                        onChange={(e) => setEditValue(e.target.value)}
                        onBlur={() => applyEdit(item.id)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") applyEdit(item.id);
                          if (e.key === "Escape") setEditingId(null);
                        }}
                        className="w-24"
                        autoFocus
                      />
                      <span className="text-sm text-[var(--foreground)]/70">
                        m²
                      </span>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => startEdit(item.id, item.areaM2)}
                      className="rounded border border-[var(--border)] bg-[var(--muted)]/50 px-3 py-1.5 text-sm hover:bg-[var(--muted)]"
                    >
                      {item.areaM2.toFixed(2)} m²
                    </button>
                  )}
                </div>
                <p className="w-28 text-right font-medium text-[var(--primary)]">
                  {formatCurrency(item.subtotal)}
                </p>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => removeItem(item.id)}
                  aria-label="Eliminar"
                  className="text-[var(--destructive)] hover:bg-[var(--destructive)]/10"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </li>
            ))}
          </ul>
        </div>

        <div className="lg:col-span-1">
          <Card className="sticky top-24 border-[var(--border)]">
            <CardContent className="p-6">
              <h2 className="font-semibold text-[var(--foreground)]">
                Resumen
              </h2>
              <dl className="mt-4 space-y-2 text-sm">
                <div className="flex justify-between">
                  <dt className="text-[var(--foreground)]/70">Subtotal</dt>
                  <dd>{formatCurrency(totals.subtotal)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-[var(--foreground)]/70">IVA (16%)</dt>
                  <dd>{formatCurrency(totals.tax)}</dd>
                </div>
                <div className="flex justify-between border-t border-[var(--border)] pt-2 text-base font-semibold">
                  <dt>Total</dt>
                  <dd className="text-[var(--primary)]">
                    {formatCurrency(totals.total)}
                  </dd>
                </div>
              </dl>
              <div className="mt-6 flex flex-col gap-2">
                <Button
                  className="w-full"
                  size="lg"
                  onClick={() => router.push("/checkout")}
                >
                  Proceder al checkout
                </Button>
                <Button
                  variant="secondary"
                  className="w-full gap-2"
                  size="lg"
                  onClick={handleDownloadPdf}
                  disabled={pdfLoading}
                >
                  {pdfLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <FileDown className="h-4 w-4" />
                  )}
                  Descargar cotización PDF
                </Button>
                <Button variant="ghost" asChild className="mt-2">
                  <Link href="/productos">Seguir comprando</Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
