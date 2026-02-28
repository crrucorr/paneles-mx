import Link from "next/link";
import Image from "next/image";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatCurrency } from "@/lib/utils";
import { cn } from "@/lib/utils";

interface ProductCardProps {
  id: string;
  name: string;
  slug: string;
  basePrice: number;
  images: string[];
  status?: string;
  stockStatus?: string;
  variants?: { name?: string; color?: string; image?: string }[];
  className?: string;
}

export function ProductCard({
  name,
  slug,
  basePrice,
  images,
  stockStatus,
  variants = [],
  className,
}: ProductCardProps) {
  const variantImages = variants
    .map((v) => v.image)
    .filter((img): img is string => Boolean(img));
  const mainImage = images?.[0] || variantImages[0];
  const secondImage = images?.[1] || variantImages[1];

  return (
    <Link href={`/productos/${slug}`}>
      <Card
        className={cn(
          "group overflow-hidden transition-all hover:border-[var(--primary)]/50 hover:shadow-md",
          className
        )}
      >
        <div className="relative aspect-[4/3] bg-[var(--muted)]">
          {mainImage ? (
            <>
              <Image
                src={mainImage}
                alt={name}
                fill
                className="object-cover transition-transform group-hover:scale-[1.02]"
                sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
              />
              {secondImage && (
                <Image
                  src={secondImage}
                  alt=""
                  fill
                  className="object-cover opacity-0 transition-opacity group-hover:opacity-100"
                  sizes="(max-width: 768px) 100vw, 33vw"
                />
              )}
            </>
          ) : (
            <div className="flex h-full items-center justify-center text-[var(--foreground)]/40">
              Sin imagen
            </div>
          )}
          {stockStatus === "out_of_stock" && (
            <Badge className="absolute right-2 top-2" variant="secondary">
              Agotado
            </Badge>
          )}
        </div>
        <CardContent className="p-4">
          <h3 className="font-serif font-semibold text-[var(--foreground)] group-hover:text-[var(--primary)]">
            {name}
          </h3>
          <p className="mt-1 text-sm text-[var(--foreground)]/70">
            Desde {formatCurrency(basePrice ?? 0)}/m²
          </p>
          {variants.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1">
              {variants.slice(0, 5).map((v, i) => (
                <span
                  key={i}
                  className="inline-block h-4 w-4 overflow-hidden rounded-full border border-[var(--border)] bg-[var(--muted)]"
                  title={v.name || "Variante"}
                >
                  {v.image ? (
                    <img src={v.image} alt="" className="h-full w-full object-cover" />
                  ) : v.color ? (
                    <span className="block h-full w-full" style={{ backgroundColor: v.color }} />
                  ) : null}
                </span>
              ))}
              {variants.length > 5 && (
                <span className="text-xs text-[var(--foreground)]/60">+{variants.length - 5}</span>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </Link>
  );
}
