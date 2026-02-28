"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { useTheme } from "next-themes";
import { Moon, Sun, ShoppingCart, Menu, LogOut, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCartContext } from "@/providers/cart-provider";
import { db } from "@/lib/instant";

interface Category {
  id: string;
  name: string;
  slug: string;
  environment?: string;
  sortOrder?: number;
}

function CatalogDropdown() {
  const [open, setOpen] = useState(false);
  const timeout = useRef<ReturnType<typeof setTimeout>>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const { data } = db.useQuery({ categories: {} });
  const categories = (data?.categories ?? []) as Category[];

  const interior = categories
    .filter((c) => c.environment === "interior")
    .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));

  const exterior = categories
    .filter((c) => c.environment === "exterior")
    .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));

  const handleEnter = () => {
    if (timeout.current) clearTimeout(timeout.current);
    setOpen(true);
  };

  const handleLeave = () => {
    timeout.current = setTimeout(() => setOpen(false), 150);
  };

  useEffect(() => () => {
    if (timeout.current) clearTimeout(timeout.current);
  }, []);

  return (
    <div
      ref={containerRef}
      className="relative"
      onMouseEnter={handleEnter}
      onMouseLeave={handleLeave}
    >
      <Link
        href="/productos"
        className="flex items-center gap-1 text-sm font-medium text-[var(--foreground)]/80 transition-colors hover:text-[var(--primary)]"
      >
        Catálogo
        <ChevronDown className={`h-3.5 w-3.5 transition-transform duration-200 ${open ? "rotate-180" : ""}`} />
      </Link>

      {open && (interior.length > 0 || exterior.length > 0) && (
        <div className="absolute left-1/2 top-full z-50 mt-2 -translate-x-1/2 rounded-xl border border-[var(--border)] bg-[var(--background)] p-6 shadow-lg">
          <div className="flex gap-12">
            {interior.length > 0 && (
              <div className="min-w-[160px]">
                <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-[var(--foreground)]/50">
                  Interior
                </h3>
                <ul className="space-y-1.5">
                  {interior.map((c) => (
                    <li key={c.id}>
                      <Link
                        href={`/productos/${c.slug}`}
                        onClick={() => setOpen(false)}
                        className="block whitespace-nowrap text-sm text-[var(--foreground)]/70 transition-colors hover:text-[var(--primary)]"
                      >
                        {c.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {exterior.length > 0 && (
              <div className="min-w-[160px]">
                <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-[var(--foreground)]/50">
                  Exterior
                </h3>
                <ul className="space-y-1.5">
                  {exterior.map((c) => (
                    <li key={c.id}>
                      <Link
                        href={`/productos/${c.slug}`}
                        onClick={() => setOpen(false)}
                        className="block whitespace-nowrap text-sm text-[var(--foreground)]/70 transition-colors hover:text-[var(--primary)]"
                      >
                        {c.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <div className="mt-4 border-t border-[var(--border)] pt-3">
            <Link
              href="/productos"
              onClick={() => setOpen(false)}
              className="text-xs font-medium text-[var(--primary)] transition-colors hover:text-[var(--primary)]/80"
            >
              Ver todo el catálogo →
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}

export function Header() {
  const { theme, setTheme } = useTheme();
  const { count, hydrated, clear } = useCartContext();
  const { isLoading, user } = db.useAuth();
  const { data } = db.useQuery(
    user?.id
      ? {
          $users: {
            $: { where: { id: user.id } },
            profile: {},
          },
        }
      : null
  );
  const profileRow = data?.$users?.[0]?.profile;
  const profile = Array.isArray(profileRow) ? profileRow[0] : profileRow;
  const isAdmin = profile?.role === "admin";

  return (
    <header className="sticky top-0 z-50 w-full border-b border-[var(--border)] bg-[var(--background)]/95 backdrop-blur supports-[backdrop-filter]:bg-[var(--background)]/80">
      <div className="container mx-auto flex h-16 items-center justify-between px-4">
        <Link
          href="/"
          className="font-serif text-xl font-semibold text-[var(--foreground)]"
        >
          Paneles MX
        </Link>

        <nav className="hidden md:flex md:items-center md:gap-8">
          <CatalogDropdown />
          <Link
            href="/simulador"
            className="text-sm font-medium text-[var(--foreground)]/80 transition-colors hover:text-[var(--primary)]"
          >
            Simulador IA
          </Link>
          <Button variant="ghost" size="icon" asChild className="relative h-10 w-10">
            <Link href="/carrito" aria-label="Ver carrito">
              <ShoppingCart className="h-5 w-5" />
              {hydrated && count > 0 && (
                <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-[var(--primary)] text-xs font-medium text-[var(--background)]">
                  {count > 99 ? "99+" : count}
                </span>
              )}
            </Link>
          </Button>
        </nav>

        <div className="flex items-center gap-2">
          {!isLoading && user ? (
            <>
              {isAdmin && (
                <Button variant="default" size="sm" asChild className="hidden md:inline-flex">
                  <Link href="/admin">Admin</Link>
                </Button>
              )}
              <span className="hidden max-w-[140px] truncate text-sm text-[var(--foreground)]/80 md:inline" title={user.email ?? undefined}>
                {user.email}
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  clear();
                  db.auth.signOut();
                }}
                className="hidden gap-1.5 md:inline-flex"
                aria-label="Cerrar sesión"
              >
                <LogOut className="h-4 w-4" />
                Cerrar sesión
              </Button>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
                aria-label="Cambiar tema"
              >
                <Sun className="h-5 w-5 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
                <Moon className="absolute h-5 w-5 rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
              </Button>
              <Button
                variant="outline"
                size="icon"
                onClick={() => {
                  clear();
                  db.auth.signOut();
                }}
                className="md:hidden"
                aria-label="Cerrar sesión"
              >
                <LogOut className="h-5 w-5" />
              </Button>
            </>
          ) : (
            <>
              <Button variant="outline" size="sm" asChild className="md:hidden">
                <Link href="/login">
                  <Menu className="h-5 w-5" />
                </Link>
              </Button>
              {!isLoading && (
                <>
                  <Button variant="outline" size="sm" asChild className="hidden md:inline-flex">
                    <Link href="/registro">Registrarse</Link>
                  </Button>
                  <Button variant="default" size="sm" asChild className="hidden md:inline-flex">
                    <Link href="/login">Iniciar sesión</Link>
                  </Button>
                </>
              )}
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
                aria-label="Cambiar tema"
                className="md:ml-0"
              >
                <Sun className="h-5 w-5 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
                <Moon className="absolute h-5 w-5 rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
              </Button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
