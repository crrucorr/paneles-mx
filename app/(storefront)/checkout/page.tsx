"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { useCartContext } from "@/providers/cart-provider";
import { db } from "@/lib/instant";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formatCurrency } from "@/lib/utils";
import { z } from "zod";
import { Loader2, ArrowRight, ArrowLeft } from "lucide-react";

const ESTADOS_MX = [
  "Aguascalientes",
  "Baja California",
  "Baja California Sur",
  "Campeche",
  "Chiapas",
  "Chihuahua",
  "Ciudad de México",
  "Coahuila",
  "Colima",
  "Durango",
  "Estado de México",
  "Guanajuato",
  "Guerrero",
  "Hidalgo",
  "Jalisco",
  "Michoacán",
  "Morelos",
  "Nayarit",
  "Nuevo León",
  "Oaxaca",
  "Puebla",
  "Querétaro",
  "Quintana Roo",
  "San Luis Potosí",
  "Sinaloa",
  "Sonora",
  "Tabasco",
  "Tamaulipas",
  "Tlaxcala",
  "Veracruz",
  "Yucatán",
  "Zacatecas",
];

const addressSchema = z.object({
  street: z.string().min(1, "Calle y número requeridos"),
  colony: z.string().min(1, "Colonia requerida"),
  city: z.string().min(1, "Ciudad requerida"),
  state: z.string().min(1, "Estado requerido"),
  zip: z.string().min(1, "Código postal requerido"),
  reference: z.string().optional(),
});

const formSchema = z.object({
  name: z.string().min(1, "Nombre requerido"),
  email: z.string().email("Email inválido"),
  phone: z.string().min(1, "Teléfono requerido"),
  street: z.string().min(1, "Calle y número requeridos"),
  colony: z.string().min(1, "Colonia requerida"),
  city: z.string().min(1, "Ciudad requerida"),
  state: z.string().min(1, "Estado requerido"),
  zip: z.string().min(1, "Código postal requerido"),
  reference: z.string().optional(),
});

type FormValues = z.infer<typeof formSchema>;

const checkoutDraftSchema = z.object({
  form: formSchema.partial(),
  step: z.number().int().min(1).max(3).optional(),
});

const defaultForm: FormValues = {
  name: "",
  email: "",
  phone: "",
  street: "",
  colony: "",
  city: "",
  state: "",
  zip: "",
  reference: "",
};

export default function CheckoutPage() {
  const router = useRouter();
  const { items, totals, hydrated } = useCartContext();
  const { user } = db.useAuth();
  const [step, setStep] = useState(1);
  const [form, setForm] = useState<FormValues>(defaultForm);
  const [errors, setErrors] = useState<Partial<Record<keyof FormValues, string>>>({});
  const [loading, setLoading] = useState(false);
  const [draftReady, setDraftReady] = useState(false);

  const storageKey = `paneles-checkout-draft-${user?.id ?? "guest"}`;

  // Carga perfil/draft de checkout al abrir o al cambiar de usuario.
  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const parsed = checkoutDraftSchema.safeParse(JSON.parse(raw));
        if (parsed.success) {
          const nextForm = { ...defaultForm, ...parsed.data.form };
          if (!nextForm.email && user?.email) nextForm.email = user.email;
          setForm(nextForm);
          if (parsed.data.step) setStep(parsed.data.step);
        } else {
          setForm((prev) => ({ ...prev, email: prev.email || user?.email || "" }));
          setStep(1);
        }
      } else {
        setForm((prev) => ({ ...defaultForm, ...prev, email: prev.email || user?.email || "" }));
      }
    } catch {
      setForm((prev) => ({ ...defaultForm, ...prev, email: prev.email || user?.email || "" }));
      setStep(1);
    } finally {
      setDraftReady(true);
    }
  }, [storageKey, user?.email]);

  // Guarda automáticamente el draft del checkout para continuar después.
  useEffect(() => {
    if (typeof window === "undefined" || !draftReady) return;
    localStorage.setItem(
      storageKey,
      JSON.stringify({
        form,
        step,
      })
    );
  }, [draftReady, form, step, storageKey]);

  const update = (k: keyof FormValues, v: string) => {
    setForm((prev) => ({ ...prev, [k]: v }));
    if (errors[k]) setErrors((prev) => ({ ...prev, [k]: undefined }));
  };

  const validateStep1 = (): boolean => {
    const result = formSchema.safeParse(form);
    if (!result.success) {
      const fieldErrors: Partial<Record<keyof FormValues, string>> = {};
      result.error.flatten().fieldErrors &&
        Object.entries(result.error.flatten().fieldErrors).forEach(
          ([key, msgs]) => {
            if (msgs?.[0]) fieldErrors[key as keyof FormValues] = msgs[0];
          }
        );
      setErrors(fieldErrors);
      return false;
    }
    setErrors({});
    return true;
  };

  const handlePay = async () => {
    if (!validateStep1() || items.length === 0) return;
    setLoading(true);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: items.map((i) => ({
            id: i.id,
            productId: i.productId,
            productName: i.productName,
            productImage: i.productImage,
            variantId: i.variantId,
            variantName: i.variantName,
            areaM2: i.areaM2,
            pricePerM2: i.pricePerM2,
            wasteFactor: i.wasteFactor,
            volumeDiscount: i.volumeDiscount,
            subtotal: i.subtotal,
          })),
          customerInfo: {
            name: form.name,
            email: form.email,
            phone: form.phone,
            shippingAddress: {
              street: form.street,
              colony: form.colony,
              city: form.city,
              state: form.state,
              zip: form.zip,
              reference: form.reference || undefined,
            },
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrors({ email: data.error ?? "Error al crear la sesión de pago" });
        setLoading(false);
        return;
      }
      if (data.url) {
        window.location.href = data.url;
        return;
      }
      setErrors({ email: "No se recibió URL de pago" });
    } catch (e) {
      setErrors({ email: "Error de conexión. Intenta de nuevo." });
    }
    setLoading(false);
  };

  if (!hydrated || !draftReady) {
    return (
      <div className="container mx-auto px-4 py-12">
        <div className="h-64 animate-pulse rounded-xl bg-[var(--muted)]" />
      </div>
    );
  }

  if (items.length === 0 && step > 1) {
    return (
      <div className="container mx-auto px-4 py-12">
        <p className="text-[var(--foreground)]/70">Tu carrito está vacío.</p>
        <Button asChild className="mt-4">
          <Link href="/carrito">Ver carrito</Link>
        </Button>
      </div>
    );
  }

  if (items.length === 0) {
    router.replace("/carrito");
    return null;
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="font-serif text-3xl font-semibold text-[var(--foreground)]">
        Checkout
      </h1>

      <div className="mt-8 flex gap-4 text-sm">
        <span
          className={
            step >= 1
              ? "font-medium text-[var(--primary)]"
              : "text-[var(--foreground)]/60"
          }
        >
          1. Datos y envío
        </span>
        <span className="text-[var(--foreground)]/40">→</span>
        <span
          className={
            step >= 2
              ? "font-medium text-[var(--primary)]"
              : "text-[var(--foreground)]/60"
          }
        >
          2. Revisar pedido
        </span>
        <span className="text-[var(--foreground)]/40">→</span>
        <span
          className={
            step >= 3
              ? "font-medium text-[var(--primary)]"
              : "text-[var(--foreground)]/60"
          }
        >
          3. Pago
        </span>
      </div>

      {step === 1 && (
        <Card className="mt-8 max-w-2xl">
          <CardHeader>
            <CardTitle>Datos de contacto y envío</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label>Nombre completo *</Label>
                <Input
                  value={form.name}
                  onChange={(e) => update("name", e.target.value)}
                  placeholder="Juan Pérez"
                  className="mt-1"
                />
                {errors.name && (
                  <p className="mt-1 text-sm text-[var(--destructive)]">
                    {errors.name}
                  </p>
                )}
              </div>
              <div>
                <Label>Email *</Label>
                <Input
                  type="email"
                  value={form.email}
                  onChange={(e) => update("email", e.target.value)}
                  placeholder="tu@email.com"
                  className="mt-1"
                />
                {errors.email && (
                  <p className="mt-1 text-sm text-[var(--destructive)]">
                    {errors.email}
                  </p>
                )}
              </div>
            </div>
            <div>
              <Label>Teléfono *</Label>
              <Input
                value={form.phone}
                onChange={(e) => update("phone", e.target.value)}
                placeholder="55 1234 5678"
                className="mt-1"
              />
              {errors.phone && (
                <p className="mt-1 text-sm text-[var(--destructive)]">
                  {errors.phone}
                </p>
              )}
            </div>
            <div>
              <Label>Calle y número *</Label>
              <Input
                value={form.street}
                onChange={(e) => update("street", e.target.value)}
                placeholder="Av. Principal 123"
                className="mt-1"
              />
              {errors.street && (
                <p className="mt-1 text-sm text-[var(--destructive)]">
                  {errors.street}
                </p>
              )}
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label>Colonia *</Label>
                <Input
                  value={form.colony}
                  onChange={(e) => update("colony", e.target.value)}
                  placeholder="Centro"
                  className="mt-1"
                />
                {errors.colony && (
                  <p className="mt-1 text-sm text-[var(--destructive)]">
                    {errors.colony}
                  </p>
                )}
              </div>
              <div>
                <Label>Ciudad *</Label>
                <Input
                  value={form.city}
                  onChange={(e) => update("city", e.target.value)}
                  placeholder="Ciudad de México"
                  className="mt-1"
                />
                {errors.city && (
                  <p className="mt-1 text-sm text-[var(--destructive)]">
                    {errors.city}
                  </p>
                )}
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label>Estado *</Label>
                <Select
                  value={form.state}
                  onValueChange={(v) => update("state", v)}
                >
                  <SelectTrigger className="mt-1">
                    <SelectValue placeholder="Selecciona" />
                  </SelectTrigger>
                  <SelectContent>
                    {ESTADOS_MX.map((s) => (
                      <SelectItem key={s} value={s}>
                        {s}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.state && (
                  <p className="mt-1 text-sm text-[var(--destructive)]">
                    {errors.state}
                  </p>
                )}
              </div>
              <div>
                <Label>Código postal *</Label>
                <Input
                  value={form.zip}
                  onChange={(e) => update("zip", e.target.value)}
                  placeholder="06000"
                  className="mt-1"
                />
                {errors.zip && (
                  <p className="mt-1 text-sm text-[var(--destructive)]">
                    {errors.zip}
                  </p>
                )}
              </div>
            </div>
            <div>
              <Label>Referencias de entrega (opcional)</Label>
              <Input
                value={form.reference ?? ""}
                onChange={(e) => update("reference", e.target.value)}
                placeholder="Entre calle X y Y"
                className="mt-1"
              />
            </div>
            <div className="flex justify-end pt-4">
              <Button onClick={() => validateStep1() && setStep(2)}>
                Siguiente: Revisar pedido
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {step === 2 && (
        <div className="mx-auto mt-6 grid max-w-5xl gap-6 lg:grid-cols-2">
          <Card className="h-full">
            <CardHeader>
              <CardTitle>Resumen del pedido</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {items.map((item) => (
                <div
                  key={item.id}
                  className="flex gap-3 border-b border-[var(--border)] pb-3 last:border-0"
                >
                  <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-[var(--muted)]">
                    <Image
                      src={item.simulationImage || item.productImage}
                      alt={item.productName}
                      fill
                      className="object-cover"
                      sizes="64px"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">
                      {item.productName}
                      {item.variantName ? ` — ${item.variantName}` : ""}
                    </p>
                    <p className="text-sm text-[var(--foreground)]/70">
                      {item.areaM2.toFixed(2)} m² · {formatCurrency(item.subtotal)}
                    </p>
                  </div>
                </div>
              ))}
              <dl className="space-y-1 pt-2 text-sm">
                <div className="flex justify-between">
                  <dt>Subtotal</dt>
                  <dd className="text-right">{formatCurrency(totals.subtotal)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt>IVA (16%)</dt>
                  <dd className="text-right">{formatCurrency(totals.tax)}</dd>
                </div>
                <div className="flex justify-between font-semibold">
                  <dt>Total</dt>
                  <dd className="text-[var(--primary)]">
                    {formatCurrency(totals.total)}
                  </dd>
                </div>
              </dl>
            </CardContent>
          </Card>
          <Card className="h-full overflow-hidden">
            <CardHeader>
              <CardTitle>Envío</CardTitle>
            </CardHeader>
            <CardContent className="space-y-5 px-6 pb-6 text-sm">
              <div className="space-y-1.5 text-[var(--foreground)]">
                <p>{form.name}</p>
                <p>{form.email}</p>
                <p>{form.phone}</p>
                <p>
                  {form.street}, {form.colony}, {form.city}, {form.state}{" "}
                  {form.zip}
                </p>
                {form.reference && (
                  <p className="text-[var(--foreground)]/70">
                    Ref: {form.reference}
                  </p>
                )}
              </div>
              <p className="text-sm text-[var(--foreground)]/70">
                El envío se cotiza por separado. Un asesor te contactará para
                confirmar el costo de envío.
              </p>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Button variant="outline" onClick={() => setStep(1)}>
                  <ArrowLeft className="mr-2 h-4 w-4" />
                  Editar datos
                </Button>
                <Button onClick={() => setStep(3)}>
                  Ir a pago
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {step === 3 && (
        <Card className="mt-8 max-w-2xl">
          <CardHeader>
            <CardTitle>Pago con tarjeta</CardTitle>
            <p className="text-sm text-[var(--foreground)]/70">
              Serás redirigido a Stripe para pagar de forma segura.
            </p>
          </CardHeader>
          <CardContent>
            <p className="mb-4 font-semibold">
              Total: {formatCurrency(totals.total)} MXN
            </p>
            {errors.email && (
              <p className="mb-4 text-sm text-[var(--destructive)]">
                {errors.email}
              </p>
            )}
            <div className="flex gap-3">
              <Button variant="outline" onClick={() => setStep(2)}>
                <ArrowLeft className="mr-2 h-4 w-4" />
                Atrás
              </Button>
              <Button onClick={handlePay} disabled={loading}>
                {loading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Redirigiendo...
                  </>
                ) : (
                  "Pagar con tarjeta"
                )}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
