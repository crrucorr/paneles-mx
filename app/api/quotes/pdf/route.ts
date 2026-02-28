import { NextResponse } from "next/server";
import React from "react";
import { renderToBuffer, type DocumentProps } from "@react-pdf/renderer";
import { z } from "zod";
import { uploadBuffer } from "@/lib/upload";
import { QuotePdfDocument } from "@/lib/quote-pdf-document";
import { adminDb, id, hasAdminToken } from "@/lib/instant-admin";

const itemSchema = z.object({
  productName: z.string(),
  sku: z.string().optional(),
  variantName: z.string().optional(),
  areaM2: z.number(),
  pricePerM2: z.number(),
  wasteFactor: z.number(),
  volumeDiscount: z.number(),
  subtotal: z.number(),
});

const bodySchema = z.object({
  items: z.array(itemSchema).min(1),
  name: z.string().min(1).optional(),
  email: z.string().email().optional(),
  phone: z.string().optional(),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = bodySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Datos inválidos", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { items, name, email, phone } = parsed.data;
    const subtotal = items.reduce((s, i) => s + i.subtotal, 0);
    const tax = subtotal * 0.16;
    const total = subtotal + tax;

    let customerName = name?.trim() || "";
    let customerEmail = email?.trim().toLowerCase() || "";
    let customerPhone = phone?.trim() || "";

    if (hasAdminToken() && customerEmail) {
      const data = await adminDb.query({
        $users: {
          $: { where: { email: customerEmail } },
          profile: {},
        },
        orders: {
          $: { where: { email: customerEmail } },
        },
      });

      const profileRow = data?.$users?.[0]?.profile;
      const profile = Array.isArray(profileRow) ? profileRow[0] : profileRow;
      if (!customerName && profile?.name) customerName = profile.name;

      if (!customerPhone) {
        const orders = (data?.orders ?? []) as { phone?: string; createdAt?: string | Date }[];
        const latestOrder = orders
          .filter((o) => o.phone)
          .sort((a, b) => {
            const ta = a.createdAt ? new Date(a.createdAt).getTime() : 0;
            const tb = b.createdAt ? new Date(b.createdAt).getTime() : 0;
            return tb - ta;
          })[0];
        if (latestOrder?.phone) customerPhone = latestOrder.phone;
      }
    }

    const fallbackEmail = customerEmail || "sin-email@cotizacion.local";
    const fallbackName = customerName || "Cliente";
    const fallbackPhone = customerPhone || "—";

    const date = new Date().toLocaleDateString("es-MX", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });

    const doc = React.createElement(QuotePdfDocument, {
      customerName: fallbackName,
      email: fallbackEmail,
      phone: fallbackPhone,
      items,
      subtotal,
      tax,
      total,
      date,
    }) as React.ReactElement<DocumentProps>;

    const buffer = await renderToBuffer(doc);
    const pathname = `quotes/cotizacion-${Date.now()}.pdf`;
    const { url } = await uploadBuffer(pathname, Buffer.from(buffer), "application/pdf");

    if (hasAdminToken() && (fallbackName || fallbackEmail || fallbackPhone)) {
      await adminDb.transact([
        adminDb.tx.quotes[id()].update({
          name: fallbackName,
          email: fallbackEmail,
          phone: fallbackPhone,
          items,
          subtotal,
          tax,
          total,
          pdfUrl: url,
          createdAt: new Date(),
        }),
      ]);
    }

    return NextResponse.json({ url });
  } catch (err) {
    console.error("[quotes/pdf]", err);
    const message = err instanceof Error ? err.message : "Error generando PDF";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
