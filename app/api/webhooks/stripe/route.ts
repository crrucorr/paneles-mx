import { NextResponse } from "next/server";
import Stripe from "stripe";
import { hasAdminToken, adminDb } from "@/lib/instant-admin";

export async function POST(req: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret) {
    console.warn("[webhook stripe] STRIPE_WEBHOOK_SECRET no definido");
    return NextResponse.json(
      { error: "Webhook no configurado" },
      { status: 503 }
    );
  }

  let body: string;
  try {
    body = await req.text();
  } catch {
    return NextResponse.json(
      { error: "Body inválido" },
      { status: 400 }
    );
  }

  const sig = req.headers.get("stripe-signature");
  if (!sig) {
    return NextResponse.json(
      { error: "Falta stripe-signature" },
      { status: 400 }
    );
  }

  let event: Stripe.Event;
  try {
    const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);
    event = stripe.webhooks.constructEvent(body, sig, secret);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Verificación fallida";
    console.error("[webhook stripe]", message);
    return NextResponse.json(
      { error: message },
      { status: 400 }
    );
  }

  switch (event.type) {
    case "checkout.session.completed": {
      const session = event.data.object as Stripe.Checkout.Session;
      const orderId = session.metadata?.orderId;
      const paymentIntentId =
        typeof session.payment_intent === "string"
          ? session.payment_intent
          : session.payment_intent?.id;

      if (orderId && hasAdminToken()) {
        try {
          await adminDb.transact([
            adminDb.tx.orders[orderId].update({
              status: "confirmed",
              stripePaymentId: paymentIntentId ?? session.id,
              updatedAt: new Date(),
            }),
          ]);
        } catch (e) {
          console.error("[webhook stripe] Error actualizando orden:", e);
        }
      }
      break;
    }

    case "checkout.session.expired": {
      const session = event.data.object as Stripe.Checkout.Session;
      const orderId = session.metadata?.orderId;
      if (orderId && hasAdminToken()) {
        try {
          await adminDb.transact([
            adminDb.tx.orders[orderId].update({
              status: "cancelled",
              updatedAt: new Date(),
            }),
          ]);
        } catch (e) {
          console.error("[webhook stripe] Error marcando orden expirada:", e);
        }
      }
      break;
    }

    default:
      // otros eventos se ignoran
      break;
  }

  return new Response("OK", { status: 200 });
}
