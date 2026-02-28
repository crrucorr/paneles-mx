import Link from "next/link";
import { Package, Brain, ShoppingBag, TrendingUp } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { SeedCategories } from "@/components/admin/seed-categories";

const stats = [
  { label: "Productos", value: "—", href: "/admin/productos", icon: Package },
  { label: "Simulaciones", value: "—", href: "/admin/simulaciones", icon: Brain },
  { label: "Pedidos", value: "—", href: "/admin/pedidos", icon: ShoppingBag },
  { label: "Ingresos (mes)", value: "—", href: "/admin/pedidos", icon: TrendingUp },
];

export default function AdminDashboardPage() {
  return (
    <div>
      <h1 className="font-serif text-2xl font-semibold text-[var(--foreground)]">
        Dashboard
      </h1>
      <p className="mt-1 text-sm text-[var(--foreground)]/70">
        Resumen del Command Center. Conecta InstantDB para ver métricas en tiempo real.
      </p>
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map(({ label, value, href, icon: Icon }) => (
          <Link key={`${href}-${label}`} href={href}>
            <Card className="transition-colors hover:border-[var(--primary)]/50">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-[var(--foreground)]/70">
                  {label}
                </CardTitle>
                <Icon className="h-5 w-5 text-[var(--foreground)]/50" />
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-semibold text-[var(--foreground)]">
                  {value}
                </p>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
      <div className="mt-8">
        <SeedCategories />
      </div>
    </div>
  );
}
