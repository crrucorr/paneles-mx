"use client";

import { useState } from "react";
import { id } from "@instantdb/react";
import { db } from "@/lib/instant";
import { Button } from "@/components/ui/button";

const DEFAULT_CATEGORIES: {
  name: string;
  slug: string;
  description: string;
  environment: "interior" | "exterior";
}[] = [
  { name: "Piedra PU", slug: "piedra-pu", description: "Piedra de poliuretano para interiores", environment: "interior" },
  { name: "Mármol Sintético", slug: "marmol-sintetico", description: "Paneles de mármol sintético", environment: "interior" },
  { name: "Panel Decorativo", slug: "panel-decorativo", description: "Paneles decorativos para muros interiores", environment: "interior" },
  { name: "Lambrín Interior", slug: "lambrin-interior", description: "Lambrín para espacios interiores", environment: "interior" },
  { name: "Línea/Moldura", slug: "linea-moldura", description: "Líneas y molduras decorativas", environment: "interior" },
  { name: "Esquineros", slug: "esquineros", description: "Esquineros decorativos y de protección", environment: "interior" },
  { name: "MDF", slug: "mdf", description: "Paneles y piezas de MDF", environment: "interior" },
  { name: "Vigas", slug: "vigas-interior", description: "Vigas decorativas para interiores", environment: "interior" },
  { name: "Piso SPC", slug: "piso-spc", description: "Piso vinílico SPC de alta resistencia", environment: "interior" },
  { name: "Difusores", slug: "difusores", description: "Difusores acústicos", environment: "interior" },
  { name: "Aromas", slug: "aromas", description: "Difusores y aromatizantes para espacios", environment: "interior" },
  { name: "Wall Panel", slug: "wall-panel", description: "Paneles para muros exteriores", environment: "exterior" },
  { name: "Deck", slug: "deck", description: "Deck para terrazas y exteriores", environment: "exterior" },
  { name: "Lambrín Exterior", slug: "lambrin-exterior", description: "Lambrín para fachadas y exteriores", environment: "exterior" },
  { name: "Vigas", slug: "vigas-exterior", description: "Vigas decorativas para exteriores", environment: "exterior" },
];

export function SeedCategories() {
  const [seeding, setSeeding] = useState(false);
  const [done, setDone] = useState(false);

  const handleSeed = async () => {
    setSeeding(true);
    setDone(false);
    try {
      const now = Date.now();
      const txs = DEFAULT_CATEGORIES.map((c, i) =>
        db.tx.categories[id()].update({
          name: c.name,
          slug: c.slug,
          description: c.description,
          environment: c.environment,
          sortOrder: i,
          createdAt: now,
        })
      );
      await db.transact(txs);
      setDone(true);
    } catch (e) {
      console.error(e);
    } finally {
      setSeeding(false);
    }
  };

  return (
    <div className="rounded-lg border border-[var(--border)] bg-[var(--muted)]/30 p-4">
      <p className="text-sm text-[var(--foreground)]/80">
        Crea las categorías de Interior y Exterior con un clic. Se crearán 15 subcategorías.
      </p>
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="mt-2"
        onClick={handleSeed}
        disabled={seeding}
      >
        {seeding ? "Creando…" : "Crear categorías"}
      </Button>
      {done && <p className="mt-2 text-sm text-[var(--success)]">Categorías creadas.</p>}
    </div>
  );
}
