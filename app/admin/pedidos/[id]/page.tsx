"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { db } from "@/lib/instant";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formatCurrency, formatDate } from "@/lib/utils";
import { ArrowLeft, Loader2 } from "lucide-react";

const STATUS_ORDER = [
  "received",
  "confirmed",
  "preparing",
  "shipped",
  "delivered",
];
const STATUS_LABELS: Record<string, string> = {
  received: "Recibido",
  confirmed: "Confirmado",
  preparing: "En preparación",
  shipped: "Enviado",
  delivered: "Entregado",
  cancelled: "Cancelado",
};

type ShippingAddress = {
  street?: string;
  colony?: string;
  city?: string;
  state?: string;
  zip?: string;
  reference?: string;
};

export default function AdminPedidoDetailPage() {
  const params = useParams();
  const id = params.id as string;
  const [saving, setSaving] = useState(false);

  const { data, isLoading, error } = db.useQuery(
    id
      ? {
          orders: {
            $: { where: { id } },
            items: {
              product: {},
              variant: {},
            },
          },
        }
      : null
  );

  const order = data?.orders?.[0] as
    | {
        id: string;
        email: string;
        customerName: string;
        phone: string;
        shippingAddress?: ShippingAddress;
        status: string;
        trackingNumber?: string;
        internalNotes?: string;
        subtotal: number;
        tax: number;
        total: number;
        stripePaymentId?: string;
        stripeSessionId?: string;
        createdAt: Date | number;
        updatedAt?: Date | number;
        items?: {
          id: string;
          areaM2: number;
          pricePerM2: number;
          wasteFactor: number;
          discount: number;
          subtotal: number;
          product?: { name: string };
          variant?: { name: string };
        }[];
      }
    | undefined;

  const [localTracking, setLocalTracking] = useState("");
  const [localNotes, setLocalNotes] = useState("");

  useEffect(() => {
    if (order) {
      setLocalTracking(order.trackingNumber ?? "");
      setLocalNotes(order.internalNotes ?? "");
    }
  }, [order?.id, order?.trackingNumber, order?.internalNotes]);

  const updateOrder = async (updates: {
    status?: string;
    trackingNumber?: string;
    internalNotes?: string;
  }) => {
    if (!id) return;
    setSaving(true);
    try {
      await db.transact([
        db.tx.orders[id].update({
          ...updates,
          updatedAt: new Date(),
        }),
      ]);
    } catch (e) {
      console.error(e);
    } finally {
      setSaving(false);
    }
  };

  const currentIndex = order ? STATUS_ORDER.indexOf(order.status) : -1;
  const address = order?.shippingAddress;

  if (error) {
    return (
      <div>
        <Button variant="ghost" size="sm" asChild className="mb-4">
          <Link href="/admin/pedidos" className="gap-2">
            <ArrowLeft className="h-4 w-4" />
            Volver a pedidos
          </Link>
        </Button>
        <Card className="border-[var(--destructive)]/50 bg-[var(--destructive)]/10">
          <CardContent className="pt-6">
            <p className="text-[var(--destructive)]">Error al cargar el pedido.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (isLoading || !order) {
    return (
      <div>
        <Button variant="ghost" size="sm" asChild className="mb-4">
          <Link href="/admin/pedidos" className="gap-2">
            <ArrowLeft className="h-4 w-4" />
            Volver a pedidos
          </Link>
        </Button>
        <Skeleton className="h-96 w-full rounded-xl" />
      </div>
    );
  }

  return (
    <div>
      <Button variant="ghost" size="sm" asChild className="mb-4">
        <Link href="/admin/pedidos" className="gap-2">
          <ArrowLeft className="h-4 w-4" />
          Volver a pedidos
        </Link>
      </Button>

      <div className="grid gap-8 lg:grid-cols-2">
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Cliente</CardTitle>
            </CardHeader>
            <CardContent className="space-y-1 text-sm">
              <p className="font-medium">{order.customerName}</p>
              <p>{order.email}</p>
              <p>{order.phone}</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Envío</CardTitle>
            </CardHeader>
            <CardContent className="space-y-1 text-sm">
              {address ? (
                <>
                  <p>{address.street}</p>
                  <p>
                    {address.colony}, {address.city}, {address.state} {address.zip}
                  </p>
                  {address.reference && (
                    <p className="text-[var(--foreground)]/70">
                      Ref: {address.reference}
                    </p>
                  )}
                </>
              ) : (
                <p className="text-[var(--foreground)]/70">Sin dirección</p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Items</CardTitle>
            </CardHeader>
            <CardContent>
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-[var(--border)]">
                    <th className="pb-2 text-left font-medium">Producto</th>
                    <th className="pb-2 text-right">m²</th>
                    <th className="pb-2 text-right">Subtotal</th>
                  </tr>
                </thead>
                <tbody>
                  {(order.items ?? []).map((item) => {
                    const product = Array.isArray(item.product)
                      ? item.product[0]
                      : item.product;
                    const variant = Array.isArray(item.variant)
                      ? item.variant[0]
                      : item.variant;
                    return (
                      <tr
                        key={item.id}
                        className="border-b border-[var(--border)]"
                      >
                        <td className="py-2">
                          {product?.name ?? "—"}
                          {variant?.name ? ` — ${variant.name}` : ""}
                        </td>
                        <td className="text-right">{item.areaM2.toFixed(2)}</td>
                        <td className="text-right">
                          {formatCurrency(item.subtotal)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              <dl className="mt-4 space-y-1 border-t border-[var(--border)] pt-4 text-sm">
                <div className="flex justify-between">
                  <dt>Subtotal</dt>
                  <dd>{formatCurrency(order.subtotal)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt>IVA</dt>
                  <dd>{formatCurrency(order.tax)}</dd>
                </div>
                <div className="flex justify-between font-semibold">
                  <dt>Total</dt>
                  <dd className="text-[var(--primary)]">
                    {formatCurrency(order.total)}
                  </dd>
                </div>
              </dl>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Estado</CardTitle>
              <p className="text-sm text-[var(--foreground)]/70">
                Pedido #{order.id.slice(0, 8)} ·{" "}
                {formatDate(
                  typeof order.createdAt === "number"
                    ? order.createdAt
                    : new Date(order.createdAt)
                )}
              </p>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex flex-col gap-2">
                {STATUS_ORDER.map((status, i) => (
                  <div
                    key={status}
                    className="flex items-center gap-3"
                  >
                    <div
                      className={`h-8 w-8 rounded-full flex items-center justify-center text-sm ${
                        i <= currentIndex
                          ? "bg-[var(--primary)] text-[var(--background)]"
                          : "bg-[var(--muted)] text-[var(--foreground)]/50"
                      }`}
                    >
                      {i < currentIndex ? "✓" : i + 1}
                    </div>
                    <span className="text-sm">
                      {STATUS_LABELS[status]}
                    </span>
                    {i === currentIndex && (
                      <span className="text-xs text-[var(--foreground)]/60">
                        (actual)
                      </span>
                    )}
                  </div>
                ))}
              </div>

              {order.status !== "cancelled" && order.status !== "delivered" && (
                <div>
                  <Label className="text-sm">Avanzar estado</Label>
                  <div className="mt-2 flex gap-2">
                    {STATUS_ORDER.map((status) => {
                      const idx = STATUS_ORDER.indexOf(status);
                      if (idx <= currentIndex) return null;
                      if (idx > currentIndex + 1) return null;
                      return (
                        <Button
                          key={status}
                          size="sm"
                          onClick={() => updateOrder({ status })}
                          disabled={saving}
                        >
                          {saving ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            STATUS_LABELS[status]
                          )}
                        </Button>
                      );
                    })}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Número de guía</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <Input
                value={localTracking}
                onChange={(e) => setLocalTracking(e.target.value)}
                placeholder="Guía de envío"
              />
              <Button
                size="sm"
                onClick={() =>
                  updateOrder({ trackingNumber: localTracking || undefined })
                }
                disabled={saving}
              >
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : "Guardar"}
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Notas internas</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <textarea
                className="min-h-[80px] w-full rounded-md border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-sm"
                value={localNotes}
                onChange={(e) => setLocalNotes(e.target.value)}
                placeholder="Notas para el equipo"
              />
              <Button
                size="sm"
                onClick={() =>
                  updateOrder({ internalNotes: localNotes || undefined })
                }
                disabled={saving}
              >
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : "Guardar"}
              </Button>
            </CardContent>
          </Card>

          {order.stripeSessionId && (
            <Card>
              <CardHeader>
                <CardTitle>Pago (Stripe)</CardTitle>
              </CardHeader>
              <CardContent className="text-xs text-[var(--foreground)]/70">
                <p>Sesión: {order.stripeSessionId.slice(0, 24)}…</p>
                {order.stripePaymentId && (
                  <p>Pago: {order.stripePaymentId.slice(0, 24)}…</p>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
