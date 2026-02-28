"use client";

import Link from "next/link";
import { useTheme } from "next-themes";
import { Moon, Sun, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";

export function AdminHeader() {
  const { theme, setTheme } = useTheme();

  return (
    <header className="flex h-14 items-center justify-between border-b border-[var(--border)] bg-[var(--background)] px-6">
      <Button variant="outline" size="sm" asChild>
        <Link href="/">Inicio</Link>
      </Button>
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="icon" asChild>
          <Link href="/" target="_blank" aria-label="Ver tienda en nueva pestaña">
            <ExternalLink className="h-5 w-5" />
          </Link>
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
      </div>
    </header>
  );
}
