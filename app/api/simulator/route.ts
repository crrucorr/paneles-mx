import { NextResponse } from "next/server";
import { uploadImage, uploadBuffer } from "@/lib/upload";
import { calculateQuote, type QuoteCalculation } from "@/lib/pricing";
import { adminDb, id, hasAdminToken } from "@/lib/instant-admin";
import { generateSimulation, ImageValidationError } from "@/lib/nano-banana";

export const maxDuration = 60;

const FREEMIUM_LIMIT_NO_EMAIL = 3;
const FREEMIUM_LIMIT_WITH_EMAIL = 8;

export async function POST(req: Request) {
  try {
    const formData = await req.formData();
    const sessionId = formData.get("sessionId") as string | null;
    const email = (formData.get("email") as string)?.trim() || undefined;
    const productId = formData.get("productId") as string | null;
    const variantId = (formData.get("variantId") as string) || undefined;
    const widthM = Number(formData.get("widthM"));
    const heightM = Number(formData.get("heightM"));
    const surfaceType = (formData.get("surfaceType") as string) || "wall";
    const image = formData.get("image") as File | null;

    if (!sessionId || !productId || !image || Number.isNaN(widthM) || Number.isNaN(heightM)) {
      return NextResponse.json(
        { error: "Faltan campos: sessionId, productId, image, widthM, heightM" },
        { status: 400 }
      );
    }

    const areaM2 = widthM * heightM;
    if (areaM2 < 0.5 || areaM2 > 500) {
      return NextResponse.json(
        { error: "El área debe estar entre 0.5 y 500 m²" },
        { status: 400 }
      );
    }

    if (!hasAdminToken()) {
      return NextResponse.json(
        { error: "Servidor no configurado para guardar simulaciones" },
        { status: 503 }
      );
    }

    // Contar simulaciones por sesión (freemium)
    const { simulations: existing } = await adminDb.query({
      simulations: {
        $: { where: { sessionId } },
      },
    });
    const count = existing?.length ?? 0;
    const hasEmailInSession = existing?.some((s: { email?: string }) => s.email) ?? false;

    if (count >= FREEMIUM_LIMIT_WITH_EMAIL) {
      return NextResponse.json(
        { error: "limit_reached", maxReached: true },
        { status: 429 }
      );
    }
    if (count >= FREEMIUM_LIMIT_NO_EMAIL && !hasEmailInSession && !email) {
      return NextResponse.json(
        { error: "limit_reached", requireEmail: true },
        { status: 429 }
      );
    }

    // Subir imagen del usuario a Blob
    const uploadFd = new FormData();
    uploadFd.set("file", image);
    const { url: uploadedImageUrl } = await uploadImage(uploadFd);

    // Obtener producto y variante para precio e IA
    const { products } = await adminDb.query({
      products: {
        $: { where: { id: productId } },
        volumeRules: {},
        variants: {},
      },
    });
    const product = products?.[0] as {
      id: string;
      name: string;
      basePrice: number;
      wasteFactor: number;
      images?: string[];
      volumeRules?: { minM2: number; discountPct: number }[];
      variants?: { id: string; priceModifier: number; image?: string }[];
    } | undefined;

    if (!product) {
      return NextResponse.json({ error: "Producto no encontrado" }, { status: 404 });
    }

    const volumeRules = product.volumeRules ?? [];
    const variant = product.variants?.find((v: { id: string }) => v.id === variantId);
    const effectivePricePerM2 = variant?.priceModifier ?? product.basePrice;
    const productImageUrl = variant?.image || product.images?.[0] || "";
    const wasteFactor = product.wasteFactor ?? 0.1;

    if (!productImageUrl) {
      return NextResponse.json(
        { error: "missing_material_image", message: "Este producto no tiene imagen de material para simular." },
        { status: 422 }
      );
    }

    let resultImageUrl: string;

    if (!process.env.GEMINI_API_KEY) {
      return NextResponse.json(
        {
          error: "simulator_not_configured",
          message:
            "El simulador IA no está configurado (falta GEMINI_API_KEY).",
        },
        { status: 503 }
      );
    }

    const imageBuffer = Buffer.from(await image.arrayBuffer());
    const result = await generateSimulation({
      image: imageBuffer,
      productImageUrl,
      productName: product.name,
      surfaceType: surfaceType === "floor" ? "floor" : "wall",
    });
    const { url } = await uploadBuffer(
      `simulations/${Date.now()}-result.png`,
      result.resultImage,
      "image/png"
    );
    resultImageUrl = url;

    const quote: QuoteCalculation = calculateQuote(
      areaM2,
      effectivePricePerM2,
      0,
      wasteFactor,
      volumeRules
    );

    const simulationId = id();
    const now = new Date();

    const createTx = adminDb.tx.simulations[simulationId]
      .update({
        sessionId,
        uploadedImage: uploadedImageUrl,
        resultImage: resultImageUrl,
        widthM,
        heightM,
        areaM2,
        quotedPrice: quote.total,
        email: email || undefined,
        convertedToCart: false,
        status: "completed",
        createdAt: now,
      })
      .link({ product: productId });

    const txs = variantId
      ? [createTx.link({ variant: variantId })]
      : [createTx];

    await adminDb.transact(txs);

    return NextResponse.json({
      success: true,
      simulationId,
      uploadedImage: uploadedImageUrl,
      resultImage: resultImageUrl,
      quote: {
        areaM2: quote.areaM2,
        pricePerM2: quote.pricePerM2,
        wasteFactor: quote.wasteFactor,
        volumeDiscount: quote.volumeDiscount,
        subtotal: quote.subtotal,
        tax: quote.tax,
        total: quote.total,
      },
      product: {
        id: product.id,
        name: product.name,
      },
      variant: variant ? { id: variant.id, name: (variant as { name?: string }).name } : null,
    });
  } catch (err) {
    if (err instanceof ImageValidationError) {
      return NextResponse.json(
        { error: "invalid_image", message: err.message },
        { status: 422 }
      );
    }

    const message = err instanceof Error ? err.message : "Error en el simulador";
    if (message.includes("abort") || message.includes("timeout")) {
      return NextResponse.json(
        { error: "timeout", message: "La generación tardó demasiado. Intenta de nuevo." },
        { status: 504 }
      );
    }
    console.error("[simulator]", err);
    return NextResponse.json(
      { error: "server_error", message },
      { status: 500 }
    );
  }
}
