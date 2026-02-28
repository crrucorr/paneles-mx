"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCartContext } from "@/providers/cart-provider";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Check } from "lucide-react";
import { motion } from "framer-motion";

function CheckoutExitoContent() {
  const searchParams = useSearchParams();
  const sessionId = searchParams.get("session_id");
  const { clear } = useCartContext();
  const [cleared, setCleared] = useState(false);

  useEffect(() => {
    if (sessionId && !cleared) {
      clear();
      setCleared(true);
    }
  }, [sessionId, clear, cleared]);

  return (
    <div className="container mx-auto flex min-h-[60vh] flex-col items-center justify-center px-4 py-12">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.3 }}
        className="w-full max-w-md"
      >
        <Card className="overflow-hidden border-[var(--success)]/30 bg-[var(--success)]/5">
          <CardContent className="p-8 text-center">
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: 0.2, type: "spring", stiffness: 200 }}
              className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-[var(--success)]/20 text-[var(--success)]"
            >
              <Check className="h-10 w-10" />
            </motion.div>
            <h1 className="font-serif text-2xl font-semibold text-[var(--foreground)]">
              ¡Pedido confirmado!
            </h1>
            <p className="mt-2 text-[var(--foreground)]/70">
              Gracias por tu compra. Un asesor te contactará para coordinar el
              envío y el costo del mismo.
            </p>
            {sessionId && (
              <p className="mt-4 text-xs text-[var(--foreground)]/50">
                Referencia: {sessionId.slice(0, 20)}…
              </p>
            )}
            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
              <Button asChild>
                <Link href="/productos">Seguir comprando</Link>
              </Button>
              <Button variant="outline" asChild>
                <Link href="/">Ir al inicio</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}

export default function CheckoutExitoPage() {
  return (
    <Suspense
      fallback={
        <div className="container mx-auto flex min-h-[60vh] items-center justify-center px-4 py-12">
          <div className="h-12 w-12 animate-spin rounded-full border-2 border-[var(--primary)] border-t-transparent" />
        </div>
      }
    >
      <CheckoutExitoContent />
    </Suspense>
  );
}
