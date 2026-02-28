"use client";

import { useState, useEffect, useCallback, Suspense, use } from "react";
import Link from "next/link";
import Image from "next/image";
import { useDropzone } from "react-dropzone";
import imageCompression from "browser-image-compression";
import { motion, AnimatePresence } from "framer-motion";
import { useRouter } from "next/navigation";
import { db } from "@/lib/instant";
import { getOrCreateSessionId } from "@/lib/simulator-session";
import { useCartContext } from "@/providers/cart-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCurrency } from "@/lib/utils";
import { Sparkles, Upload, Loader2, ArrowRight, Check } from "lucide-react";

const PROCESSING_MESSAGES = [
  "Analizando tu espacio...",
  "Aplicando material...",
  "Generando cotización...",
];

type Step = "product" | "photo" | "measures" | "processing" | "success" | "error";

interface ProductOption {
  id: string;
  name: string;
  slug: string;
  basePrice: number;
  images?: string[];
  variants?: { id: string; name: string; sku?: string; color?: string; priceModifier: number }[];
  volumeRules?: { minM2: number; discountPct: number }[];
  wasteFactor?: number;
}

interface SimulatorResult {
  simulationId: string;
  uploadedImage: string;
  resultImage: string;
  quote: {
    areaM2: number;
    pricePerM2: number;
    wasteFactor: number;
    volumeDiscount: number;
    subtotal: number;
    tax: number;
    total: number;
  };
  product: { id: string; name: string };
  variant: { id: string; name: string } | null;
}

async function compressImageSafely(file: File): Promise<File> {
  const options = { maxSizeMB: 2, maxWidthOrHeight: 2048 };
  const withTimeout = <T,>(promise: Promise<T>, ms: number) =>
    Promise.race([
      promise,
      new Promise<T>((_, reject) =>
        setTimeout(() => reject(new Error("compression-timeout")), ms)
      ),
    ]);

  try {
    // Intento principal con web worker (más rápido normalmente).
    return await withTimeout(
      imageCompression(file, { ...options, useWebWorker: true }),
      10000
    );
  } catch {
    try {
      // Fallback sin worker para navegadores/entornos donde el worker se atora.
      return await withTimeout(
        imageCompression(file, { ...options, useWebWorker: false }),
        10000
      );
    } catch {
      // Último fallback: usar archivo original para no bloquear el flujo.
      return file;
    }
  }
}

function SimuladorContent({ initialProductoSlug }: { initialProductoSlug?: string }) {
  const router = useRouter();
  const productSlugParam = initialProductoSlug ?? null;
  const { addItem } = useCartContext();

  const [step, setStep] = useState<Step>("product");
  const [productId, setProductId] = useState<string>("");
  const [variantId, setVariantId] = useState<string>("");
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [widthM, setWidthM] = useState("");
  const [heightM, setHeightM] = useState("");
  const [surfaceType, setSurfaceType] = useState<"wall" | "floor">("wall");
  const [compressing, setCompressing] = useState(false);
  const [result, setResult] = useState<SimulatorResult | null>(null);
  const [errorMessage, setErrorMessage] = useState<string>("");
  const [processingMsgIndex, setProcessingMsgIndex] = useState(0);
  const [showEmailModal, setShowEmailModal] = useState(false);
  const [emailValue, setEmailValue] = useState("");
  const [emailConsent, setEmailConsent] = useState(false);
  const [limitMaxReached, setLimitMaxReached] = useState(false);

  const { data, isLoading } = db.useQuery({
    products: {
      $: { where: { status: "active" } },
      category: {},
      variants: {},
      volumeRules: {},
    },
  });

  const products = (data?.products ?? []) as ProductOption[];

  useEffect(() => {
    if (productSlugParam && products.length > 0) {
      const p = products.find((x) => x.slug === productSlugParam);
      if (p) setProductId(p.id);
    }
  }, [productSlugParam, products]);

  const selectedProduct = products.find((p) => p.id === productId);
  const areaM2 = (parseFloat(widthM) || 0) * (parseFloat(heightM) || 0);

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    const file = acceptedFiles[0];
    if (!file) return;
    setCompressing(true);
    try {
      const processedFile = await compressImageSafely(file);
      setPhotoFile(processedFile);
      const url = URL.createObjectURL(processedFile);
      setPhotoPreview(url);
      return () => URL.revokeObjectURL(url);
    } finally {
      setCompressing(false);
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    maxFiles: 1,
    accept: { "image/jpeg": [".jpg", ".jpeg"], "image/png": [".png"], "image/webp": [".webp"] },
    maxSize: 10 * 1024 * 1024,
    disabled: compressing,
  });

  useEffect(() => {
    if (step !== "processing") return;
    const interval = setInterval(() => {
      setProcessingMsgIndex((i) => (i + 1) % PROCESSING_MESSAGES.length);
    }, 4000);
    return () => clearInterval(interval);
  }, [step]);

  const runSimulation = async (email?: string) => {
    if (!photoFile || !productId || !selectedProduct) return;
    const sessionId = getOrCreateSessionId();
    const w = parseFloat(widthM) || 0;
    const h = parseFloat(heightM) || 0;
    if (w <= 0 || h <= 0) {
      setErrorMessage("Indica ancho y alto válidos.");
      return;
    }

    setStep("processing");
    setErrorMessage("");

    const formData = new FormData();
    formData.set("sessionId", sessionId);
    formData.set("productId", productId);
    formData.set("widthM", String(w));
    formData.set("heightM", String(h));
    formData.set("surfaceType", surfaceType);
    formData.set("image", photoFile);
    if (variantId) formData.set("variantId", variantId);
    if (email) formData.set("email", email);

    try {
      const res = await fetch("/api/simulator", { method: "POST", body: formData });
      const data = await res.json();

      if (res.status === 429) {
        setStep("product");
        if (data.maxReached) {
          setLimitMaxReached(true);
          setErrorMessage("Has alcanzado el límite de simulaciones. Contacta a un asesor para más.");
        } else if (data.requireEmail) {
          setShowEmailModal(true);
        }
        return;
      }

      if (!res.ok) {
        setStep("error");
        setErrorMessage(data.message || data.error || "Error al generar la simulación.");
        return;
      }

      setResult(data);
      setStep("success");
    } catch (err) {
      setStep("error");
      setErrorMessage(err instanceof Error ? err.message : "Error de conexión.");
    }
  };

  const handleSubmitEmail = () => {
    if (!emailValue.trim() || !emailConsent) return;
    setShowEmailModal(false);
    runSimulation(emailValue.trim());
  };

  const handleStartOver = () => {
    setStep("product");
    setProductId("");
    setVariantId("");
    setPhotoFile(null);
    setPhotoPreview(null);
    setWidthM("");
    setHeightM("");
    setResult(null);
    setErrorMessage("");
    setLimitMaxReached(false);
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="font-serif text-3xl font-semibold text-[var(--foreground)]">
        Simulador IA
      </h1>
      <p className="mt-2 text-[var(--foreground)]/70">
        Visualiza materiales en tu espacio y obtén una cotización al instante.
      </p>

      {limitMaxReached && (
        <Card className="mt-6 border-[var(--destructive)]/30 bg-[var(--destructive)]/5">
          <CardContent className="pt-6">
            <p className="text-[var(--foreground)]">{errorMessage}</p>
            <Button asChild className="mt-4">
              <Link href="/productos">Explorar catálogo</Link>
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Modal: captura de email (freemium) */}
      {showEmailModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <Card className="w-full max-w-md">
            <CardHeader>
              <CardTitle>Desbloquea 5 simulaciones más</CardTitle>
              <p className="text-sm text-[var(--foreground)]/70">
                Introduce tu correo para seguir probando el simulador.
              </p>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label>Correo electrónico</Label>
                <Input
                  type="email"
                  placeholder="tu@email.com"
                  value={emailValue}
                  onChange={(e) => setEmailValue(e.target.value)}
                  className="mt-1"
                />
              </div>
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={emailConsent}
                  onChange={(e) => setEmailConsent(e.target.checked)}
                />
                Acepto la política de privacidad
              </label>
              <div className="flex gap-2">
                <Button onClick={() => setShowEmailModal(false)} variant="secondary">
                  Cancelar
                </Button>
                <Button onClick={handleSubmitEmail} disabled={!emailValue.trim() || !emailConsent}>
                  Continuar
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      <AnimatePresence mode="wait">
        {step === "product" && (
          <motion.div
            key="product"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="mt-10"
          >
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--primary)]/20 text-[var(--primary)]">
                    1
                  </span>
                  Selecciona el material
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {isLoading ? (
                  <p className="text-[var(--foreground)]/70">Cargando productos...</p>
                ) : (
                  <>
                    <Select value={productId} onValueChange={setProductId}>
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Elige un producto" />
                      </SelectTrigger>
                      <SelectContent>
                        {products.map((p) => (
                          <SelectItem key={p.id} value={p.id}>
                            {p.name} — {formatCurrency(p.basePrice)}/m²
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {selectedProduct?.variants && selectedProduct.variants.length > 0 && (
                      <div>
                        <Label>Variante</Label>
                        <Select value={variantId} onValueChange={setVariantId}>
                          <SelectTrigger className="mt-1">
                            <SelectValue placeholder="Opcional" />
                          </SelectTrigger>
                          <SelectContent>
                            {selectedProduct.variants.map((v) => (
                              <SelectItem key={v.id} value={v.id}>
                                {v.name || v.color || v.id}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    )}
                    <Button
                      onClick={() => setStep("photo")}
                      disabled={!productId}
                      className="gap-2"
                    >
                      Siguiente
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </>
                )}
              </CardContent>
            </Card>
          </motion.div>
        )}

        {step === "photo" && (
          <motion.div
            key="photo"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="mt-10"
          >
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--primary)]/20 text-[var(--primary)]">
                    2
                  </span>
                  Sube una foto de tu espacio
                </CardTitle>
                <p className="text-sm text-[var(--foreground)]/70">
                  JPEG, PNG o WebP. Máx. 10 MB. Se comprimirá antes de enviar.
                </p>
              </CardHeader>
              <CardContent className="space-y-4">
                <div
                  {...getRootProps()}
                  className={`flex min-h-[200px] cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-[var(--border)] bg-[var(--muted)]/30 p-6 transition-colors ${
                    isDragActive ? "border-[var(--primary)] bg-[var(--primary)]/5" : ""
                  }`}
                >
                  <input {...getInputProps()} />
                  {compressing ? (
                    <Loader2 className="h-12 w-12 animate-spin text-[var(--primary)]" />
                  ) : photoPreview ? (
                    <div className="relative h-48 w-full max-w-sm overflow-hidden rounded-lg">
                      <Image src={photoPreview} alt="Vista previa" fill className="object-contain" />
                    </div>
                  ) : (
                    <>
                      <Upload className="h-12 w-12 text-[var(--foreground)]/50" />
                      <p className="mt-2 text-sm text-[var(--foreground)]/70">
                        Arrastra una imagen o haz clic para seleccionar
                      </p>
                    </>
                  )}
                </div>
                <div className="flex gap-2">
                  <Button variant="secondary" onClick={() => setStep("product")}>
                    Atrás
                  </Button>
                  <Button onClick={() => setStep("measures")} disabled={!photoFile} className="gap-2">
                    Siguiente
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {step === "measures" && (
          <motion.div
            key="measures"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="mt-10"
          >
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--primary)]/20 text-[var(--primary)]">
                    3
                  </span>
                  Medidas de la superficie
                </CardTitle>
                <p className="text-sm text-[var(--foreground)]/70">
                  Pared: ancho × alto. Piso: largo × ancho. Mín. 0.5 m², máx. 500 m².
                </p>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label>Tipo de superficie</Label>
                  <Select
                    value={surfaceType}
                    onValueChange={(v) => setSurfaceType(v as "wall" | "floor")}
                  >
                    <SelectTrigger className="mt-1">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="wall">Pared</SelectItem>
                      <SelectItem value="floor">Piso</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>{surfaceType === "wall" ? "Ancho (m)" : "Largo (m)"}</Label>
                    <Input
                      type="number"
                      step="0.01"
                      min="0.1"
                      value={widthM}
                      onChange={(e) => setWidthM(e.target.value)}
                      className="mt-1"
                    />
                  </div>
                  <div>
                    <Label>{surfaceType === "wall" ? "Alto (m)" : "Ancho (m)"}</Label>
                    <Input
                      type="number"
                      step="0.01"
                      min="0.1"
                      value={heightM}
                      onChange={(e) => setHeightM(e.target.value)}
                      className="mt-1"
                    />
                  </div>
                </div>
                {areaM2 > 0 && (
                  <p className="text-sm text-[var(--foreground)]/70">
                    Área: <strong>{areaM2.toFixed(2)} m²</strong>
                  </p>
                )}
                <div className="flex gap-2">
                  <Button variant="secondary" onClick={() => setStep("photo")}>
                    Atrás
                  </Button>
                  <Button
                    onClick={() => runSimulation()}
                    disabled={areaM2 < 0.5 || areaM2 > 500}
                    className="gap-2"
                  >
                    <Sparkles className="h-4 w-4" />
                    Generar simulación
                  </Button>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {step === "processing" && (
          <motion.div
            key="processing"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="mt-10 flex flex-col items-center justify-center py-20"
          >
            <Loader2 className="h-16 w-16 animate-spin text-[var(--primary)]" />
            <p className="mt-6 text-lg text-[var(--foreground)]/80">
              {PROCESSING_MESSAGES[processingMsgIndex]}
            </p>
            <p className="mt-2 text-sm text-[var(--foreground)]/60">
              Esto puede tardar hasta 15 segundos.
            </p>
          </motion.div>
        )}

        {step === "success" && result && (
          <motion.div
            key="success"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="mt-10"
          >
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-[var(--success)]">
                  <Check className="h-6 w-6" />
                  Resultado
                </CardTitle>
                <p className="text-sm text-[var(--foreground)]/70">
                  {result.product.name}
                  {result.variant ? ` — ${result.variant.name}` : ""}
                </p>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid gap-6 md:grid-cols-2">
                  <div>
                    <p className="mb-2 text-sm font-medium text-[var(--foreground)]/70">Tu foto</p>
                    <div className="relative aspect-video overflow-hidden rounded-lg bg-[var(--muted)]">
                      <Image
                        src={result.uploadedImage}
                        alt="Tu espacio"
                        fill
                        className="object-contain"
                      />
                    </div>
                  </div>
                  <div>
                    <p className="mb-2 text-sm font-medium text-[var(--foreground)]/70">
                      Con material aplicado
                    </p>
                    <div className="relative aspect-video overflow-hidden rounded-lg bg-[var(--muted)]">
                      <Image
                        src={result.resultImage}
                        alt="Resultado"
                        fill
                        className="object-contain"
                      />
                    </div>
                  </div>
                </div>
                <div className="rounded-lg border border-[var(--border)] bg-[var(--muted)]/20 p-4">
                  <p className="mb-2 font-medium">Cotización</p>
                  <p className="text-sm text-[var(--foreground)]/70">
                    {result.quote.areaM2.toFixed(2)} m² × {formatCurrency(result.quote.pricePerM2)}/m²
                    {result.quote.volumeDiscount > 0 && (
                      <> — Descuento por volumen: {result.quote.volumeDiscount}%</>
                    )}
                  </p>
                  <p className="mt-2 text-xl font-semibold text-[var(--primary)]">
                    Total: {formatCurrency(result.quote.total)}
                  </p>
                </div>
                <div className="flex flex-wrap gap-3">
                  <Button
                    size="lg"
                    className="min-w-[190px] justify-center"
                    onClick={() => {
                      const prod = selectedProduct;
                      addItem({
                        productId: result.product.id,
                        productName: result.product.name,
                        sku: prod?.variants?.find((v) => v.id === result.variant?.id)?.sku,
                        productImage: result.resultImage ?? prod?.images?.[0] ?? "",
                        variantId: result.variant?.id,
                        variantName: result.variant?.name,
                        areaM2: result.quote.areaM2,
                        basePricePerM2:
                          prod?.variants?.find((v) => v.id === result.variant?.id)
                            ?.priceModifier ?? prod?.basePrice ?? result.quote.pricePerM2,
                        variantPriceModifier: 0,
                        wasteFactor: result.quote.wasteFactor,
                        volumeRules: prod?.volumeRules ?? [],
                        simulationId: result.simulationId,
                        simulationImage: result.resultImage,
                      });
                      router.push("/carrito");
                    }}
                  >
                    Agregar al carrito
                  </Button>
                  <Button
                    variant="secondary"
                    size="lg"
                    onClick={handleStartOver}
                    className="min-w-[190px] justify-center gap-2"
                  >
                    <Sparkles className="h-4 w-4" />
                    Nueva simulación
                  </Button>
                  <Button
                    variant="outline"
                    size="lg"
                    className="min-w-[190px] justify-center"
                    asChild
                  >
                    <Link href="/productos">Ver catálogo</Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {step === "error" && (
          <motion.div
            key="error"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="mt-10"
          >
            <Card className="border-[var(--destructive)]/30">
              <CardContent className="pt-6">
                <p className="text-[var(--destructive)]">{errorMessage}</p>
                <div className="mt-4 flex gap-2">
                  <Button onClick={() => setStep("measures")}>Reintentar</Button>
                  <Button variant="secondary" onClick={handleStartOver}>
                    Empezar de nuevo
                  </Button>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function SimuladorPage({ searchParams }: { searchParams?: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = searchParams ? use(searchParams) : {};
  const initialProductoSlug = typeof sp?.producto === "string" ? sp.producto : Array.isArray(sp?.producto) ? sp.producto[0] : undefined;
  return (
    <Suspense
      fallback={
        <div className="container mx-auto px-4 py-8">
          <Skeleton className="h-10 w-64" />
          <Skeleton className="mt-4 h-6 w-96" />
          <Skeleton className="mt-10 h-80 w-full rounded-xl" />
        </div>
      }
    >
      <SimuladorContent initialProductoSlug={initialProductoSlug} />
    </Suspense>
  );
}
