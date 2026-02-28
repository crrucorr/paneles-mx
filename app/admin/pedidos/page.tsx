"use client";

import { useState } from "react";
import Link from "next/link";
import { db } from "@/lib/instant";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formatCurrency, formatDate } from "@/lib/utils";

const STATUS_LABELS: Record<string, string> = {
  received: "Recibido",
  confirmed: "Confirmado",
  preparing: "En preparación",
  shipped: "Enviado",
  delivered: "Entregado",
  cancelled: "Cancelado",
};

const STATUS_COLORS: Record<string, string> = {
  received: "bg-yellow-500/20 text-yellow-700 dark:text-yellow-300",
  confirmed: "bg-blue-500/20 text-blue-700 dark:text-blue-300",
  preparing: "bg-orange-500/20 text-orange-700 dark:text-orange-300",
  shipped: "bg-purple-500/20 text-purple-700 dark:text-purple-300",
  delivered: "bg-green-500/20 text-green-700 dark:text-green-300",
  cancelled: "bg-red-500/20 text-red-700 dark:text-red-300",
};

export default function AdminPedidosPage() {
  const [statusFilter, setStatusFilter] = useState<string>("all");

  const { data, isLoading, error } = db.useQuery({
    orders: {
      $: { limit: 200 },
      items: {
        product: {},
        variant: {},
      },
    },
  });

  let orders = (data?.orders ?? []) as {
    id: string;
    email: string;
    customerName: string;
    phone: string;
    status: string;
    total: number;
    createdAt: Date | number;
    items?: unknown[];
  }[];

  if (statusFilter !== "all") {
    orders = orders.filter((o) => o.status === statusFilter);
  }

  orders = [...orders].sort((a, b) => {
    const dateA = typeof a.createdAt === "number" ? a.createdAt : new Date(a.createdAt).getTime();
    const dateB = typeof b.createdAt === "number" ? b.createdAt : new Date(b.createdAt).getTime();
    return dateB - dateA;
  });

  if (error) {
    return (
      <div>
        <h1 className="font-serif text-2xl font-semibold text-[var(--foreground)]">
          Pedidos
        </h1>
        <Card className="mt-6 border-[var(--destructive)]/50 bg-[var(--destructive)]/10">
          <CardContent className="pt-6">
            <p className="text-[var(--destructive)]">
              Error al cargar. Revisa la conexión a InstantDB y los permisos.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div>
      <h1 className="font-serif text-2xl font-semibold text-[var(--foreground)]">
        Pedidos
      </h1>
      <p className="mt-1 text-sm text-[var(--foreground)]/70">
        Gestión de pedidos y estados. Actualiza estado, guía y notas.
      </p>

      <div className="mt-6 flex flex-wrap items-center gap-4">
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Estado" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos</SelectItem>
            {Object.entries(STATUS_LABELS).map(([value, label]) => (
              <SelectItem key={value} value={value}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {isLoading ? (
        <div className="mt-8 space-y-4">
          {[1, 2, 3, 4, 5].map((i) => (
            <Skeleton key={i} className="h-14 w-full rounded-lg" />
          ))}
        </div>
      ) : orders.length === 0 ? (
        <Card className="mt-8 p-8">
          <CardContent className="p-0 text-center text-[var(--foreground)]/70">
            No hay pedidos con ese filtro.
          </CardContent>
        </Card>
      ) : (
        <div className="mt-8 overflow-hidden rounded-lg border border-[var(--border)]">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--border)] bg-[var(--muted)]/50">
                <th className="p-3 font-medium"># Pedido</th>
                <th className="p-3 font-medium">Fecha</th>
                <th className="p-3 font-medium">Cliente</th>
                <th className="p-3 font-medium">Items</th>
                <th className="p-3 font-medium">Total</th>
                <th className="p-3 font-medium">Estado</th>
                <th className="p-3 font-medium">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <tr key={order.id} className="border-b border-[var(--border)]">
                  <td className="p-3 font-mono text-xs">
                    {order.id.slice(0, 8)}
                  </td>
                  <td className="p-3 text-[var(--foreground)]/80">
                    {formatDate(
                      typeof order.createdAt === "number"
                        ? order.createdAt
                        : new Date(order.createdAt)
                    )}
                  </td>
                  <td className="p-3">
                    <p className="font-medium">{order.customerName}</p>
                    <p className="text-xs text-[var(--foreground)]/60">
                      {order.email}
                    </p>
                  </td>
                  <td className="p-3">
                    {Array.isArray(order.items) ? order.items.length : 0}
                  </td>
                  <td className="p-3 font-medium text-[var(--primary)]">
                    {formatCurrency(order.total)}
                  </td>
                  <td className="p-3">
                    <Badge
                      className={
                        STATUS_COLORS[order.status] ??
                        "bg-[var(--muted)] text-[var(--foreground)]"
                      }
                    >
                      {STATUS_LABELS[order.status] ?? order.status}
                    </Badge>
                  </td>
                  <td className="p-3">
                    <Button variant="outline" size="sm" asChild>
                      <Link href={`/admin/pedidos/${order.id}`}>Ver / Editar</Link>
                    </Button>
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
