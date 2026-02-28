"use client";

import { useState } from "react";
import Image from "next/image";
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

type StatusFilter = "all" | "completed" | "processing" | "failed";
type LeadFilter = "all" | "with_email" | "without_email";

export default function AdminSimulacionesPage() {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [leadFilter, setLeadFilter] = useState<LeadFilter>("all");

  const { data, isLoading, error } = db.useQuery({
    simulations: {
      $: { limit: 200 },
      product: {},
      variant: {},
    },
  });

  const rawSimulations = (data?.simulations ?? []) as {
    id: string;
    sessionId: string;
    uploadedImage: string;
    resultImage?: string;
    widthM: number;
    heightM: number;
    areaM2: number;
    quotedPrice: number;
    email?: string;
    convertedToCart: boolean;
    status: string;
    createdAt: Date | number | string;
    product?: { id: string; name: string } | { id: string; name: string }[];
    variant?: { id: string; name: string } | { id: string; name: string }[];
  }[];

  let simulations = rawSimulations;

  if (statusFilter !== "all") {
    simulations = simulations.filter((s) => s.status === statusFilter);
  }
  if (leadFilter === "with_email") {
    simulations = simulations.filter((s) => s.email?.trim());
  }
  if (leadFilter === "without_email") {
    simulations = simulations.filter((s) => !s.email?.trim());
  }

  // Ordenar por fecha más reciente primero
  simulations = [...simulations].sort((a, b) => {
    const dateA = typeof a.createdAt === "number" ? a.createdAt : new Date(a.createdAt).getTime();
    const dateB = typeof b.createdAt === "number" ? b.createdAt : new Date(b.createdAt).getTime();
    return dateB - dateA;
  });

  if (error) {
    return (
      <div>
        <h1 className="font-serif text-2xl font-semibold text-[var(--foreground)]">
          Simulaciones / Leads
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
        Simulaciones / Leads
      </h1>
      <p className="mt-1 text-sm text-[var(--foreground)]/70">
        Leads capturados desde el simulador IA. Filtra por estado o por si tienen email.
      </p>

      <div className="mt-6 flex flex-wrap items-center gap-4">
        <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v as StatusFilter)}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Estado" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos los estados</SelectItem>
            <SelectItem value="completed">Completadas</SelectItem>
            <SelectItem value="processing">En proceso</SelectItem>
            <SelectItem value="failed">Fallidas</SelectItem>
          </SelectContent>
        </Select>
        <Select value={leadFilter} onValueChange={(v) => setLeadFilter(v as LeadFilter)}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Lead" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos</SelectItem>
            <SelectItem value="with_email">Con email (lead)</SelectItem>
            <SelectItem value="without_email">Sin email</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {isLoading ? (
        <div className="mt-8 space-y-4">
          {[1, 2, 3, 4, 5].map((i) => (
            <Skeleton key={i} className="h-24 w-full rounded-lg" />
          ))}
        </div>
      ) : simulations.length === 0 ? (
        <Card className="mt-8 p-8">
          <CardContent className="p-0 text-center text-[var(--foreground)]/70">
            No hay simulaciones que coincidan con los filtros. Las nuevas ejecuciones del simulador
            aparecerán aquí.
          </CardContent>
        </Card>
      ) : (
        <div className="mt-8 overflow-x-auto rounded-lg border border-[var(--border)]">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--border)] bg-[var(--muted)]/50">
                <th className="p-3 font-medium">Fecha</th>
                <th className="p-3 font-medium">Imagen</th>
                <th className="p-3 font-medium">Producto</th>
                <th className="p-3 font-medium">Área (m²)</th>
                <th className="p-3 font-medium">Cotización</th>
                <th className="p-3 font-medium">Email (lead)</th>
                <th className="p-3 font-medium">Estado</th>
                <th className="p-3 font-medium">Carrito</th>
              </tr>
            </thead>
            <tbody>
              {simulations.map((s) => {
                const product = Array.isArray(s.product) ? s.product[0] : s.product;
                const variant = Array.isArray(s.variant) ? s.variant[0] : s.variant;

                return (
                  <tr key={s.id} className="border-b border-[var(--border)]">
                    <td className="p-3 text-[var(--foreground)]/80">
                      {formatDate(s.createdAt)}
                    </td>
                    <td className="p-3">
                      {s.uploadedImage ? (
                        <a
                          href={s.uploadedImage}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="block h-12 w-12 overflow-hidden rounded border border-[var(--border)]"
                        >
                          <Image
                            src={s.uploadedImage}
                            alt=""
                            width={48}
                            height={48}
                            className="h-full w-full object-cover"
                          />
                        </a>
                      ) : (
                        <span className="text-[var(--foreground)]/50">—</span>
                      )}
                    </td>
                    <td className="p-3">
                      {product?.name ?? "—"}
                      {variant?.name ? ` (${variant.name})` : ""}
                    </td>
                    <td className="p-3">{s.areaM2.toFixed(2)}</td>
                    <td className="p-3 font-medium">{formatCurrency(s.quotedPrice)}</td>
                    <td className="p-3">
                      {s.email ? (
                        <a
                          href={`mailto:${s.email}`}
                          className="text-[var(--primary)] hover:underline"
                        >
                          {s.email}
                        </a>
                      ) : (
                        <span className="text-[var(--foreground)]/50">—</span>
                      )}
                    </td>
                    <td className="p-3">
                      <Badge
                        variant={
                          s.status === "completed"
                            ? "default"
                            : s.status === "failed"
                              ? "destructive"
                              : "secondary"
                        }
                      >
                        {s.status === "completed"
                          ? "Completada"
                          : s.status === "failed"
                            ? "Fallida"
                            : "Procesando"}
                      </Badge>
                    </td>
                    <td className="p-3">
                      {s.convertedToCart ? (
                        <Badge variant="default">Sí</Badge>
                      ) : (
                        <span className="text-[var(--foreground)]/50">No</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <p className="mt-4 text-sm text-[var(--foreground)]/60">
        Total: {simulations.length} simulaciones. Exportación CSV disponible en la Fase 6.
      </p>
    </div>
  );
}
