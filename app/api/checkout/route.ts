import { NextResponse } from "next/server";
import Stripe from "stripe";
import { z } from "zod";
import { adminDb, id, hasAdminToken } from "@/lib/instant-admin";

const shippingAddressSchema = z.object({
  street: z.string().min(1),
  colony: z.string().min(1),
  city: z.string().min(1),
  state: z.string().min(1),
  zip: z.string().min(1),
  reference: z.string().optional(),
});

const bodySchema = z.object({
  items: z.array(
    z.object({
      id: z.string(),
      productId: z.string(),
      productName: z.string(),
      productImage: z.string(),
      variantId: z.string().optional(),
      variantName: z.string().optional(),
      areaM2: z.number().positive(),
      pricePerM2: z.number(),
      wasteFactor: z.number(),
      volumeDiscount: z.number(),
      subtotal: z.number().positive(),
    })
  ),
  customerInfo: z.object({
    name: z.string().min(1),
    email: z.string().email(),
    phone: z.string().min(1),
    shippingAddress: shippingAddressSchema,
  }),
});

export async function POST(req: Request) {
  try {
    const secret = process.env.STRIPE_SECRET_KEY;
    if (!secret) {
      return NextResponse.json(
        { error: "Checkout no configurado (Stripe)" },
        { status: 503 }
      );
    }

    const body = await req.json();
    const parsed = bodySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Datos inválidos", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { items, customerInfo } = parsed.data;
    if (items.length === 0) {
      return NextResponse.json(
        { error: "El carrito está vacío" },
        { status: 400 }
      );
    }

    // Validar precios contra InstantDB (opcional si no hay admin token)
    let validatedItems = items;
    if (hasAdminToken()) {
      const productIds = [...new Set(items.map((i) => i.productId))];
      const { products } = await adminDb.query({
        products: {
          $: { where: { id: { $in: productIds } } },
          variants: {},
          volumeRules: {},
        },
      });
      const productMap = new Map(
        (products ?? []).map((p: { id: string }) => [p.id, p])
      );
      validatedItems = items.map((item) => {
        const product = productMap.get(item.productId) as {
          basePrice: number;
          wasteFactor: number;
          volumeRules?: { minM2: number; discountPct: number }[];
          variants?: { id: string; priceModifier: number }[];
        } | undefined;
        if (product) {
          const variant = item.variantId
            ? product.variants?.find((v: { id: string }) => v.id === item.variantId)
            : null;
          const pricePerM2 =
            product.basePrice + (variant?.priceModifier ?? 0);
          const effectiveArea = item.areaM2 * (1 + (product.wasteFactor ?? 0.1));
          const rules = product.volumeRules ?? [];
          const rule = rules
            .filter((r) => item.areaM2 >= r.minM2)
            .sort((a, b) => b.minM2 - a.minM2)[0];
          const discountPct = rule?.discountPct ?? 0;
          const subtotalBeforeDiscount = effectiveArea * pricePerM2;
          const subtotal =
            subtotalBeforeDiscount * (1 - discountPct / 100);
          return { ...item, pricePerM2, subtotal };
        }
        return item;
      });
    }

    const subtotal = validatedItems.reduce((s, i) => s + i.subtotal, 0);
    const tax = subtotal * 0.16;
    const total = subtotal + tax;

    const stripe = new Stripe(secret);
    const orderId = id();
    const now = new Date();

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ["card"],
      mode: "payment",
      currency: "mxn",
      customer_email: customerInfo.email,
      line_items: validatedItems.map((item) => ({
        price_data: {
          currency: "mxn",
          product_data: {
            name: `${item.productName}${item.variantName ? ` - ${item.variantName}` : ""}`,
            description: `${item.areaM2.toFixed(2)} m² (incl. desperdicio)`,
            images: item.productImage ? [item.productImage] : undefined,
          },
          unit_amount: Math.round(item.subtotal * 100),
        },
        quantity: 1,
      })),
      metadata: {
        orderId,
      },
      success_url: `${process.env.NEXT_PUBLIC_BASE_URL ?? "http://localhost:3000"}/checkout/exito?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${process.env.NEXT_PUBLIC_BASE_URL ?? "http://localhost:3000"}/carrito`,
    });

    if (hasAdminToken()) {
      const orderTx = adminDb.tx.orders[orderId].update({
        email: customerInfo.email,
        customerName: customerInfo.name,
        phone: customerInfo.phone,
        shippingAddress: customerInfo.shippingAddress,
        status: "received",
        stripeSessionId: session.id,
        subtotal,
        tax,
        total,
        createdAt: now,
        updatedAt: now,
      });

      const itemTxs = validatedItems.map((item) => {
        const itemId = id();
        const tx = adminDb.tx.orderItems[itemId]
          .update({
            areaM2: item.areaM2,
            pricePerM2: item.pricePerM2,
            wasteFactor: item.wasteFactor,
            discount: item.volumeDiscount,
            subtotal: item.subtotal,
          })
          .link({ order: orderId, product: item.productId });
        return item.variantId
          ? tx.link({ variant: item.variantId })
          : tx;
      });

      await adminDb.transact([orderTx, ...itemTxs]);
    }

    return NextResponse.json({
      url: session.url,
      orderId,
    });
  } catch (err) {
    console.error("[checkout]", err);
    const message = err instanceof Error ? err.message : "Error en checkout";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
