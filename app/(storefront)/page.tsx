"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { db } from "@/lib/instant";
import { Button } from "@/components/ui/button";
import { ProductCard } from "@/components/storefront/product-card";
import { ArrowRight, Sparkles, Layout, Ruler } from "lucide-react";

interface CategoryItem {
  id: string;
  slug: string;
  name: string;
  description?: string;
  environment?: string;
  sortOrder?: number;
}

const steps = [
  { icon: Layout, title: "Sube tu foto", description: "Una imagen de tu espacio (pared o piso)" },
  { icon: Sparkles, title: "Selecciona material", description: "Elige entre lambrín, duela o SPC" },
  { icon: Ruler, title: "Visualiza y cotiza", description: "Resultado en segundos con precio por m²" },
];

export default function HomePage() {
  const { data } = db.useQuery({
    products: {
      $: { where: { status: "active" } },
      category: {},
      variants: {},
    },
    categories: {},
  });
  const featuredProducts = (data?.products ?? []).slice(0, 6);
  const allCategories = (data?.categories ?? []) as CategoryItem[];
  const interiorCats = allCategories
    .filter((c) => c.environment === "interior")
    .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
  const exteriorCats = allCategories
    .filter((c) => c.environment === "exterior")
    .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));

  return (
    <div>
      {/* Hero */}
      <section className="relative flex min-h-[85vh] flex-col items-center justify-center overflow-hidden bg-[var(--muted)] px-4 py-24 text-center">
        <div className="absolute inset-0 bg-gradient-to-b from-[var(--background)]/50 to-transparent" />
        <motion.div
          className="relative z-10 max-w-3xl"
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: "easeOut" }}
        >
          <h1 className="font-serif text-4xl font-bold tracking-tight text-[var(--foreground)] sm:text-5xl md:text-6xl">
            Materiales premium para tu espacio
          </h1>
          <p className="mt-6 text-lg text-[var(--foreground)]/80 sm:text-xl">
            Lambrín acústico, duela y SPC. Visualiza cómo quedarán en tu hogar
            con nuestro simulador impulsado por IA y cotiza al instante.
          </p>
          <div className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row">
            <Button size="lg" asChild className="gap-2">
              <Link href="/simulador">
                <Sparkles className="h-5 w-5" />
                Visualiza tu espacio con IA
              </Link>
            </Button>
            <Button size="lg" variant="secondary" asChild>
              <Link href="/productos">Explorar catálogo</Link>
            </Button>
          </div>
        </motion.div>
      </section>

      {/* Categorías */}
      <section className="container mx-auto px-4 py-20">
        <h2 className="font-serif text-3xl font-semibold text-[var(--foreground)]">
          Nuestros materiales
        </h2>
        <p className="mt-2 text-[var(--foreground)]/70">
          Explora por tipo de espacio
        </p>
        <div className="mt-10 grid gap-10 md:grid-cols-2">
          {[
            { label: "Interior", items: interiorCats },
            { label: "Exterior", items: exteriorCats },
          ].map((group) => (
            <div key={group.label}>
              <h3 className="mb-4 text-xs font-semibold uppercase tracking-wider text-[var(--foreground)]/50">
                {group.label}
              </h3>
              <div className="grid gap-3">
                {group.items.map((cat, i) => (
                  <motion.div
                    key={cat.slug}
                    initial={{ opacity: 0, y: 12 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: i * 0.04, type: "spring", stiffness: 300, damping: 24 }}
                  >
                    <Link href={`/productos/${cat.slug}`}>
                      <div className="group flex items-center justify-between rounded-lg border border-[var(--border)] bg-[var(--background)] px-4 py-3 transition-all hover:border-[var(--primary)]/50 hover:shadow-sm">
                        <span className="font-medium text-[var(--foreground)] group-hover:text-[var(--primary)]">
                          {cat.name}
                        </span>
                        <ArrowRight className="h-4 w-4 text-[var(--foreground)]/30 transition-colors group-hover:text-[var(--primary)]" />
                      </div>
                    </Link>
                  </motion.div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Productos destacados */}
      {featuredProducts.length > 0 && (
        <section className="container mx-auto px-4 py-20">
          <h2 className="font-serif text-3xl font-semibold text-[var(--foreground)]">
            Productos destacados
          </h2>
          <p className="mt-2 text-[var(--foreground)]/70">
            Algunos de nuestros materiales más elegidos
          </p>
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {featuredProducts.map((p: { id: string; name: string; slug: string; basePrice: number; images?: string[]; stockStatus?: string; variants?: { color?: string }[] }, i: number) => (
              <motion.div
                key={p.id}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.05 }}
              >
                <ProductCard
                  id={p.id}
                  name={p.name}
                  slug={p.slug}
                  basePrice={p.basePrice}
                  images={p.images ?? []}
                  stockStatus={p.stockStatus}
                  variants={p.variants ?? []}
                />
              </motion.div>
            ))}
          </div>
          <div className="mt-8 text-center">
            <Button variant="outline" asChild>
              <Link href="/productos">Ver todo el catálogo</Link>
            </Button>
          </div>
        </section>
      )}

      {/* Cómo funciona */}
      <section className="border-t border-[var(--border)] bg-[var(--muted)]/30 py-20">
        <div className="container mx-auto px-4 text-center">
          <h2 className="font-serif text-3xl font-semibold text-[var(--foreground)]">
            Cómo funciona el simulador
          </h2>
          <p className="mx-auto mt-2 max-w-xl text-[var(--foreground)]/70">
            Tres pasos para ver tu espacio con el material que elijas y obtener
            una cotización al instante.
          </p>
          <div className="mt-14 grid gap-8 md:grid-cols-3">
            {steps.map((step, i) => (
              <motion.div
                key={step.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className="flex flex-col items-center"
              >
                <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[var(--primary)]/10 text-[var(--primary)]">
                  <step.icon className="h-7 w-7" />
                </div>
                <h3 className="mt-4 font-semibold text-[var(--foreground)]">
                  {step.title}
                </h3>
                <p className="mt-2 text-sm text-[var(--foreground)]/70">
                  {step.description}
                </p>
              </motion.div>
            ))}
          </div>
          <Button size="lg" asChild className="mt-10">
            <Link href="/simulador">Pruébalo ahora</Link>
          </Button>
        </div>
      </section>
    </div>
  );
}
