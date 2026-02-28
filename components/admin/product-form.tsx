"use client";

import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { id } from "@instantdb/react";
import { db } from "@/lib/instant";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  productSchema,
  slugFromName,
  type ProductForm as ProductFormType,
  type VolumeRuleForm,
  type VariantForm,
  type ProductSpecsForm,
} from "@/lib/validations";
import { Plus, Trash2, Loader2 } from "lucide-react";

const defaultProduct: ProductFormType = {
  name: "",
  slug: "",
  description: "",
  categoryId: "",
  environment: undefined,
  status: "draft",
  basePrice: 0,
  wasteFactor: 10,
  unit: "pieza",
  piecesPerBox: undefined,
  dimHeight: undefined,
  dimWidth: undefined,
  dimThickness: undefined,
  dimUnit: "cm",
  images: [],
  specs: {},
  stockQty: 0,
  lowStockThreshold: 10,
  volumeRules: [],
  variants: [],
};

function getStockStatus(stockQty: number, lowThreshold: number): string {
  if (stockQty === 0) return "out_of_stock";
  if (stockQty <= lowThreshold) return "low_stock";
  return "in_stock";
}

interface NumberFieldProps {
  value: number | undefined | null;
  onValueChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: string;
  placeholder?: string;
}

function NumberField({ value, onValueChange, min, max, step, placeholder }: NumberFieldProps) {
  const [draft, setDraft] = useState<string | null>(null);

  return (
    <Input
      type="number"
      min={min !== undefined ? String(min) : undefined}
      max={max !== undefined ? String(max) : undefined}
      step={step}
      placeholder={placeholder}
      value={draft !== null ? draft : String(value ?? "")}
      onFocus={(e) => {
        if (e.currentTarget.value === "0") e.currentTarget.select();
      }}
      onChange={(e) => {
        const raw = e.target.value;
        setDraft(raw);

        if (raw === "") return;

        const parsed = Number(raw);
        if (Number.isNaN(parsed)) return;

        let next = parsed;
        if (typeof min === "number") next = Math.max(min, next);
        if (typeof max === "number") next = Math.min(max, next);
        onValueChange(next);
      }}
      onBlur={(e) => {
        if (e.target.value === "") onValueChange(0);
        setDraft(null);
      }}
    />
  );
}

interface ProductFormProps {
  categories: { id: string; name: string; slug: string; environment?: string }[];
  initialData?: Partial<ProductFormType> & { id?: string };
  productId?: string;
  existingVolumeRuleIds?: string[];
  existingVariantIds?: string[];
}

export function ProductForm({
  categories,
  initialData,
  productId: existingProductId,
  existingVolumeRuleIds = [],
  existingVariantIds = [],
}: ProductFormProps) {
  const router = useRouter();
  const [form, setForm] = useState<ProductFormType>({
    ...defaultProduct,
    ...initialData,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [creatingCategory, setCreatingCategory] = useState(false);
  const [createdCategories, setCreatedCategories] = useState<{ id: string; name: string; slug: string; environment: string }[]>([]);
  const [uploadingVariantImage, setUploadingVariantImage] = useState<number | null>(null);
  const [expandedVariants, setExpandedVariants] = useState<Set<number>>(new Set());
  const [slugEditedManually, setSlugEditedManually] = useState(false);

  const allCategories = [...categories, ...createdCategories].filter(
    (category, index, arr) => arr.findIndex((item) => item.id === category.id) === index
  );

  const update = useCallback(
    (patch: Partial<ProductFormType>) => setForm((prev) => ({ ...prev, ...patch })),
    []
  );

  const handleNameChange = (name: string) => {
    update({ name });
    if (!slugEditedManually) update({ slug: slugFromName(name) });
  };

  const getUniqueCategorySlug = (name: string) => {
    const baseSlug = slugFromName(name);
    const fallbackSlug = baseSlug || "categoria";
    const existingSlugs = new Set(allCategories.map((category) => category.slug));

    if (!existingSlugs.has(fallbackSlug)) return fallbackSlug;

    let suffix = 2;
    let nextSlug = `${fallbackSlug}-${suffix}`;
    while (existingSlugs.has(nextSlug)) {
      suffix += 1;
      nextSlug = `${fallbackSlug}-${suffix}`;
    }
    return nextSlug;
  };

  const handleCreateCategory = async () => {
    const trimmedName = newCategoryName.trim();
    if (!trimmedName) {
      setErrors((prev) => ({ ...prev, newCategory: "Escribe el nombre de la categoría." }));
      return;
    }
    if (!form.environment) {
      setErrors((prev) => ({ ...prev, newCategory: "Primero selecciona Interior o Exterior." }));
      return;
    }

    const normalizedName = trimmedName.toLowerCase();
    const alreadyExists = allCategories.some((category) => category.name.trim().toLowerCase() === normalizedName);
    if (alreadyExists) {
      setErrors((prev) => ({ ...prev, newCategory: "Esa categoría ya existe." }));
      return;
    }

    setCreatingCategory(true);
    setErrors((prev) => ({ ...prev, newCategory: "" }));

    try {
      const categoryId = id();
      const now = Date.now();
      const sortOrder = allCategories.length;
      const slug = getUniqueCategorySlug(trimmedName);
      const env = form.environment;

      await db.transact([
        db.tx.categories[categoryId].update({
          name: trimmedName,
          slug,
          description: "",
          image: "",
          environment: env,
          sortOrder,
          createdAt: now,
        }),
      ]);

      const createdCategory = { id: categoryId, name: trimmedName, slug, environment: env };
      setCreatedCategories((prev) => [...prev, createdCategory]);
      update({ categoryId });
      setNewCategoryName("");
    } catch (err) {
      setErrors((prev) => ({ ...prev, newCategory: (err as Error).message || "No se pudo crear la categoría." }));
    } finally {
      setCreatingCategory(false);
    }
  };

  const uploadVariantImage = async (e: React.ChangeEvent<HTMLInputElement>, variantIndex: number) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingVariantImage(variantIndex);
    try {
      const fd = new FormData();
      fd.set("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      if (!res.ok) {
        const { error } = await res.json();
        throw new Error(error || "Error al subir");
      }
      const { url } = await res.json();
      updateVariant(variantIndex, { image: url });
    } catch (err) {
      setErrors((prev) => ({ ...prev, [`variantImage_${variantIndex}`]: (err as Error).message }));
    } finally {
      setUploadingVariantImage(null);
      e.target.value = "";
    }
  };

  const toggleVariantExpanded = (index: number) => {
    setExpandedVariants((prev) => {
      const next = new Set(prev);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      return next;
    });
  };

  const addVolumeRule = () => update({ volumeRules: [...form.volumeRules, { minM2: 50, discountPct: 5 }] });
  const removeVolumeRule = (index: number) => {
    update({ volumeRules: form.volumeRules.filter((_, i) => i !== index) });
  };
  const updateVolumeRule = (index: number, patch: Partial<VolumeRuleForm>) => {
    const next = [...form.volumeRules];
    next[index] = { ...next[index], ...patch };
    update({ volumeRules: next });
  };

  const addVariant = () =>
    update({
      variants: [
        ...form.variants,
        { name: "", sku: "", priceModifier: form.basePrice, stockQty: 0, color: "#c8956c", texture: "", finish: "", image: "" },
      ],
    });
  const removeVariant = (index: number) => update({ variants: form.variants.filter((_, i) => i !== index) });
  const updateVariant = (index: number, patch: Partial<VariantForm>) => {
    const next = [...form.variants];
    next[index] = { ...next[index], ...patch };
    update({ variants: next });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = productSchema.safeParse(form);
    if (!parsed.success) {
      const fieldErrors: Record<string, string> = {};
      parsed.error.flatten().fieldErrors &&
        Object.entries(parsed.error.flatten().fieldErrors).forEach(([k, v]) => {
          fieldErrors[k] = (v as string[])?.[0] ?? "";
        });
      setErrors(fieldErrors);
      return;
    }
    setErrors({});
    setSaving(true);
    try {
      const now = Date.now();
      const productId = existingProductId ?? id();
      const categoryId = form.categoryId;
      const totalVariantStock = form.variants.reduce((sum, variant) => sum + Math.max(0, variant.stockQty ?? 0), 0);

      const productAttrs: Record<string, unknown> = {
        name: form.name,
        slug: form.slug,
        description: form.description || "",
        status: form.status,
        basePrice: form.basePrice,
        wasteFactor: form.wasteFactor / 100,
        unit: form.unit ?? "pieza",
        piecesPerBox: form.unit === "caja" ? (form.piecesPerBox ?? null) : null,
        dimHeight: form.dimHeight ?? null,
        dimWidth: form.dimWidth ?? null,
        dimThickness: form.dimThickness ?? null,
        dimUnit: form.dimUnit ?? "cm",
        images: form.images,
        specs: form.specs || {},
        stockQty: totalVariantStock,
        stockStatus: getStockStatus(totalVariantStock, form.lowStockThreshold),
        createdAt: now,
        updatedAt: now,
      };

      const txs: unknown[] = [];
      if (existingProductId) {
        existingVolumeRuleIds.forEach((rid) => txs.push(db.tx.volumeRules[rid].delete()));
        existingVariantIds.forEach((vid) => txs.push(db.tx.variants[vid].delete()));
      }

      txs.push(
        db.tx.products[productId]
          .update(productAttrs)
          .link({ category: categoryId })
      );

      form.volumeRules.forEach((rule) => {
        const ruleId = id();
        txs.push(
          db.tx.volumeRules[ruleId]
            .update({ minM2: rule.minM2, discountPct: rule.discountPct, createdAt: now })
            .link({ product: productId })
        );
      });

      form.variants.forEach((v) => {
        const variantId = id();
        txs.push(
          db.tx.variants[variantId]
            .update({
              name: v.name,
              sku: v.sku,
              priceModifier: v.priceModifier,
              stockQty: v.stockQty,
              color: v.color || "",
              texture: v.texture || "",
              finish: v.finish || "",
              image: v.image || "",
            })
            .link({ product: productId })
        );
      });

      await db.transact(txs as Parameters<typeof db.transact>[0]);
      router.push("/admin/productos");
      router.refresh();
    } catch (err) {
      setErrors({ submit: (err as Error).message });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      {errors.submit && (
        <div className="rounded-lg bg-[var(--destructive)]/10 p-3 text-sm text-[var(--destructive)]">
          {errors.submit}
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Información básica</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label>Nombre base del producto *</Label>
            <Input
              value={form.name}
              onChange={(e) => handleNameChange(e.target.value)}
              placeholder="Ej. Lambrín Interior"
            />
            <p className="mt-1 text-xs text-[var(--foreground)]/60">
              Captura solo el nombre base. El tono se define por variante (ej. Marmol, Maple).
            </p>
            {errors.name && <p className="mt-1 text-sm text-[var(--destructive)]">{errors.name}</p>}
          </div>
          <div>
            <Label>Slug *</Label>
            <Input
              value={form.slug}
              onChange={(e) => {
                setSlugEditedManually(true);
                update({ slug: e.target.value });
              }}
              placeholder={slugFromName(form.name) || "lambrin-roble-natural"}
            />
            {errors.slug && <p className="mt-1 text-sm text-[var(--destructive)]">{errors.slug}</p>}
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <Label>Tipo *</Label>
              <Select
                value={form.environment ?? ""}
                onValueChange={(v) => {
                  update({ environment: v as "interior" | "exterior", categoryId: "" });
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Interior / Exterior" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="interior">Interior</SelectItem>
                  <SelectItem value="exterior">Exterior</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Categoría *</Label>
              <Select
                value={form.categoryId}
                onValueChange={(v) => update({ categoryId: v })}
                disabled={!form.environment}
              >
                <SelectTrigger>
                  <SelectValue placeholder={form.environment ? "Selecciona categoría" : "Elige tipo primero"} />
                </SelectTrigger>
                <SelectContent>
                  {allCategories
                    .filter((c) => (c as { environment?: string }).environment === form.environment)
                    .map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.name}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
              {errors.categoryId && (
                <p className="mt-1 text-sm text-[var(--destructive)]">{errors.categoryId}</p>
              )}
            </div>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
            <Input
              value={newCategoryName}
              onChange={(e) => setNewCategoryName(e.target.value)}
              placeholder="Nueva categoría"
              disabled={creatingCategory || !form.environment}
            />
            <Button type="button" variant="outline" onClick={handleCreateCategory} disabled={creatingCategory || !form.environment} className="shrink-0">
              {creatingCategory ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Plus className="mr-2 h-4 w-4" />}
              Agregar
            </Button>
          </div>
          {errors.newCategory && (
            <p className="mt-1 text-sm text-[var(--destructive)]">{errors.newCategory}</p>
          )}

          <div className="space-y-3 rounded-lg border border-[var(--border)] p-4">
            <p className="text-sm font-medium">Presentación y medidas</p>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <Label>Presentación *</Label>
                <Select
                  value={form.unit ?? "pieza"}
                  onValueChange={(v) => {
                    update({ unit: v as "pieza" | "caja", piecesPerBox: v === "pieza" ? undefined : form.piecesPerBox });
                  }}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="pieza">Pieza</SelectItem>
                    <SelectItem value="caja">Caja</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {form.unit === "caja" && (
                <div>
                  <Label>Piezas por caja</Label>
                  <NumberField
                    min={1}
                    value={form.piecesPerBox ?? 1}
                    onValueChange={(value) => update({ piecesPerBox: value })}
                    placeholder="Ej. 12"
                  />
                </div>
              )}
            </div>
            <div className="grid grid-cols-4 gap-2">
              <div>
                <Label>Alto</Label>
                <NumberField
                  min={0}
                  step="0.01"
                  value={form.dimHeight ?? null}
                  onValueChange={(value) => update({ dimHeight: value })}
                  placeholder="0"
                />
              </div>
              <div>
                <Label>Ancho</Label>
                <NumberField
                  min={0}
                  step="0.01"
                  value={form.dimWidth ?? null}
                  onValueChange={(value) => update({ dimWidth: value })}
                  placeholder="0"
                />
              </div>
              <div>
                <Label>Espesor</Label>
                <NumberField
                  min={0}
                  step="0.01"
                  value={form.dimThickness ?? null}
                  onValueChange={(value) => update({ dimThickness: value })}
                  placeholder="0"
                />
              </div>
              <div>
                <Label>Unidad</Label>
                <Select
                  value={form.dimUnit ?? "cm"}
                  onValueChange={(v) => update({ dimUnit: v as "m" | "cm" | "mm" })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="m">m</SelectItem>
                    <SelectItem value="cm">cm</SelectItem>
                    <SelectItem value="mm">mm</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          <div>
            <Label>Descripción *</Label>
            <Textarea
              value={form.description ?? ""}
              onChange={(e) => update({ description: e.target.value })}
              rows={3}
            />
            {errors.description && <p className="mt-1 text-sm text-[var(--destructive)]">{errors.description}</p>}
          </div>
          <div>
            <Label>Estado</Label>
            <Select value={form.status} onValueChange={(v) => update({ status: v as ProductFormType["status"] })}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="draft">Borrador</SelectItem>
                <SelectItem value="active">Activo</SelectItem>
                <SelectItem value="paused">Pausado</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Precios</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label>Precio base (MXN) *</Label>
            <NumberField
              step="0.01"
              min={0}
              value={form.basePrice}
              onValueChange={(value) => update({ basePrice: value })}
            />
            {errors.basePrice && (
              <p className="mt-1 text-sm text-[var(--destructive)]">{errors.basePrice}</p>
            )}
          </div>
          <div>
            <Label>Factor de desperdicio (%) *</Label>
            <NumberField
              min={0}
              max={30}
              value={form.wasteFactor}
              onValueChange={(value) => update({ wasteFactor: value })}
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Descuentos por volumen</CardTitle>
          <p className="text-sm text-[var(--foreground)]/70">Compra mínima y % de descuento.</p>
        </CardHeader>
        <CardContent className="space-y-2">
          {form.volumeRules.map((rule, i) => (
            <div key={i} className="flex gap-2">
              <NumberField
                placeholder="Compra mínima"
                min={0}
                value={rule.minM2}
                onValueChange={(value) => updateVolumeRule(i, { minM2: value })}
              />
              <NumberField
                placeholder="% desc"
                min={0}
                value={rule.discountPct}
                onValueChange={(value) => updateVolumeRule(i, { discountPct: value })}
              />
              <Button type="button" variant="ghost" size="icon" onClick={() => removeVolumeRule(i)}>
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          ))}
          <Button type="button" variant="outline" size="sm" onClick={addVolumeRule}>
            <Plus className="mr-2 h-4 w-4" /> Agregar regla
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Variantes de color / tono</CardTitle>
          <p className="text-sm text-[var(--foreground)]/70">
            Define aquí el nombre del tono de cada variante. En la tienda se mostrará como:
            {" "}
            <span className="font-medium text-[var(--foreground)]">Nombre base + tono</span>
            {" "}
            (ej. Lambrín Interior Marmol).
          </p>
        </CardHeader>
        <CardContent className="space-y-3">
          {form.variants.map((v, i) => {
            const isExpanded = expandedVariants.has(i);
            const hasColor = !!v.color && v.color !== "#000000";
            return (
              <div key={i} className="rounded-lg border border-[var(--border)] overflow-hidden">
                <div className="flex items-center gap-3 p-3">
                  <label
                    className="relative block h-9 w-9 shrink-0 cursor-pointer overflow-hidden rounded-full border border-[var(--border)] shadow-sm"
                    title="Subir imagen de este tono"
                  >
                    {v.image ? (
                      <img src={v.image} alt="" className="h-full w-full object-cover" />
                    ) : uploadingVariantImage === i ? (
                      <span className="flex h-full w-full items-center justify-center bg-[var(--muted)]">
                        <Loader2 className="h-3.5 w-3.5 animate-spin text-[var(--foreground)]/50" />
                      </span>
                    ) : (
                      <span className="flex h-full w-full items-center justify-center bg-[var(--muted)]">
                        <Plus className="h-3.5 w-3.5 text-[var(--foreground)]/40" />
                      </span>
                    )}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      disabled={uploadingVariantImage === i}
                      onChange={(e) => uploadVariantImage(e, i)}
                    />
                  </label>
                  <div className="flex flex-1 flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-2">
                    <Input
                      placeholder="Nombre del tono * (ej. Marmol)"
                      value={v.name}
                      onChange={(e) => updateVariant(i, { name: e.target.value })}
                      className="flex-1"
                    />
                    <Input
                      placeholder="SKU *"
                      value={v.sku}
                      onChange={(e) => updateVariant(i, { sku: e.target.value })}
                      className="w-full sm:w-32 shrink-0"
                    />
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => toggleVariantExpanded(i)}
                      className="rounded-md px-2 py-1 text-xs text-[var(--foreground)]/50 hover:bg-[var(--muted)] hover:text-[var(--foreground)]"
                    >
                      {isExpanded ? "Menos" : "Más"}
                    </button>
                    <Button type="button" variant="ghost" size="icon" className="h-8 w-8" onClick={() => removeVariant(i)}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>

                {isExpanded && (
                  <div className="border-t border-[var(--border)] bg-[var(--muted)]/30 px-3 pb-3 pt-3 space-y-3">
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                      <div>
                        <Label className="text-xs">Precio (MXN) *</Label>
                        <NumberField
                          placeholder="0"
                          min={0}
                          step="0.01"
                          value={v.priceModifier}
                          onValueChange={(value) => updateVariant(i, { priceModifier: value })}
                        />
                      </div>
                      <div>
                        <Label className="text-xs">Stock *</Label>
                        <NumberField
                          placeholder="0"
                          min={0}
                          value={v.stockQty}
                          onValueChange={(value) => updateVariant(i, { stockQty: value })}
                        />
                      </div>
                      <div>
                        <Label className="text-xs">Textura</Label>
                        <Input
                          placeholder="Ej. Madera"
                          value={v.texture ?? ""}
                          onChange={(e) => updateVariant(i, { texture: e.target.value })}
                        />
                      </div>
                      <div>
                        <Label className="text-xs">Acabado</Label>
                        <Input
                          placeholder="Ej. Mate"
                          value={v.finish ?? ""}
                          onChange={(e) => updateVariant(i, { finish: e.target.value })}
                        />
                      </div>
                    </div>
                    <div>
                      <Label className="text-xs">Imagen de este tono *</Label>
                      <div className="mt-1 flex items-center gap-3">
                        {v.image ? (
                          <div className="relative">
                            <img src={v.image} alt="" className="h-16 w-16 rounded-lg object-cover border border-[var(--border)]" />
                            <Button
                              type="button"
                              variant="destructive"
                              size="icon"
                              className="absolute -right-2 -top-2 h-5 w-5"
                              onClick={() => updateVariant(i, { image: "" })}
                            >
                              <Trash2 className="h-3 w-3" />
                            </Button>
                          </div>
                        ) : (
                          <label className="flex h-16 w-16 cursor-pointer items-center justify-center rounded-lg border border-dashed border-[var(--border)] hover:border-[var(--primary)]/50">
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              disabled={uploadingVariantImage === i}
                              onChange={(e) => uploadVariantImage(e, i)}
                            />
                            {uploadingVariantImage === i ? (
                              <Loader2 className="h-5 w-5 animate-spin" />
                            ) : (
                              <Plus className="h-5 w-5 text-[var(--foreground)]/40" />
                            )}
                          </label>
                        )}
                        <p className="text-xs text-[var(--foreground)]/50">
                          Al seleccionar este tono, la foto del producto cambiará a esta imagen.
                        </p>
                      </div>
                      {errors[`variantImage_${i}`] && (
                        <p className="mt-1 text-xs text-[var(--destructive)]">{errors[`variantImage_${i}`]}</p>
                      )}
                      {!v.image && (
                        <p className="mt-1 text-xs text-[var(--destructive)]/80">
                          La imagen de la variante es obligatoria.
                        </p>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
          {errors.variants && (
            <p className="text-sm text-[var(--destructive)]">
              Revisa las variantes: nombre, SKU, precio, stock e imagen son obligatorios.
            </p>
          )}
          <Button type="button" variant="outline" size="sm" onClick={addVariant}>
            <Plus className="mr-2 h-4 w-4" /> Agregar tono / variante
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Inventario</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label>Umbral stock bajo</Label>
            <NumberField
              min={0}
              value={form.lowStockThreshold}
              onValueChange={(value) => update({ lowStockThreshold: value })}
            />
            <p className="mt-1 text-xs text-[var(--foreground)]/60">
              Se aplica a cada variante: si su stock es 0 = agotado, si es menor o igual al umbral = pocas unidades.
            </p>
          </div>
        </CardContent>
      </Card>

      <div className="flex gap-4">
        <Button type="submit" disabled={saving}>
          {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
          {existingProductId ? "Guardar cambios" : "Crear producto"}
        </Button>
        <Button type="button" variant="outline" onClick={() => router.push("/admin/productos")}>
          Cancelar
        </Button>
      </div>
    </form>
  );
}
