import { z } from "zod";

const productStatusEnum = z.enum(["draft", "active", "paused"]);
const stockStatusEnum = z.enum(["in_stock", "low_stock", "out_of_stock"]);

export const categorySchema = z.object({
  name: z.string().min(1, "Nombre requerido"),
  slug: z.string().min(1, "Slug requerido").regex(/^[a-z0-9-]+$/, "Solo minúsculas, números y guiones"),
  description: z.string().optional(),
  sortOrder: z.coerce.number().int().min(0),
});

export const volumeRuleSchema = z.object({
  minM2: z.coerce.number().positive("Mínimo m² debe ser positivo"),
  discountPct: z.coerce.number().min(0).max(100, "Entre 0 y 100"),
});

export const variantSchema = z.object({
  name: z.string().min(1, "Nombre requerido"),
  color: z.string().optional(),
  texture: z.string().optional(),
  finish: z.string().optional(),
  image: z.string().url("Imagen requerida"),
  priceModifier: z.coerce.number().positive("Precio requerido"),
  stockQty: z.coerce.number().int().min(0, "Stock requerido"),
  sku: z.string().min(1, "SKU requerido"),
});

export const productSpecsSchema = z.object({
  material: z.string().optional(),
  dimensions: z.string().optional(),
  acousticCoeff: z.string().optional(),
  resistance: z.string().optional(),
  certifications: z.string().optional(),
});

const unitEnum = z.enum(["pieza", "caja"]);
const dimUnitEnum = z.enum(["m", "cm", "mm"]);

export const productSchema = z.object({
  name: z.string().min(1, "Nombre requerido"),
  slug: z.string().min(1, "Slug requerido").regex(/^[a-z0-9-]+$/, "Solo minúsculas, números y guiones"),
  description: z.string().trim().min(1, "Descripción requerida"),
  categoryId: z.string().min(1, "Selecciona una categoría"),
  environment: z.enum(["interior", "exterior"]).optional(),
  status: productStatusEnum,
  basePrice: z.coerce.number().positive("Precio debe ser positivo"),
  wasteFactor: z.coerce.number().min(0).max(30, "Entre 0 y 30%"),
  unit: unitEnum.default("pieza"),
  piecesPerBox: z.coerce.number().int().min(1).optional(),
  dimHeight: z.coerce.number().min(0).optional(),
  dimWidth: z.coerce.number().min(0).optional(),
  dimThickness: z.coerce.number().min(0).optional(),
  dimUnit: dimUnitEnum.default("cm"),
  images: z.array(z.string().url()).max(5).default([]),
  specs: productSpecsSchema.optional(),
  stockQty: z.coerce.number().int().min(0),
  lowStockThreshold: z.coerce.number().int().min(0).default(10),
  volumeRules: z.array(volumeRuleSchema).default([]),
  variants: z.array(variantSchema).default([]),
});

export type CategoryForm = z.infer<typeof categorySchema>;
export type VolumeRuleForm = z.infer<typeof volumeRuleSchema>;
export type VariantForm = z.infer<typeof variantSchema>;
export type ProductSpecsForm = z.infer<typeof productSpecsSchema>;
export type ProductForm = z.infer<typeof productSchema>;

export function slugFromName(name: string): string {
  return name
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}
