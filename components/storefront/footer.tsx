import Link from "next/link";

const footerLinks = {
  producto: [
    { href: "/productos", label: "Catálogo" },
    { href: "/simulador", label: "Simulador IA" },
    { href: "/carrito", label: "Carrito" },
  ],
  legal: [
    { href: "/politica-privacidad", label: "Política de privacidad" },
    { href: "/terminos", label: "Términos y condiciones" },
  ],
};

export function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="border-t border-[var(--border)] bg-[var(--muted)]/50">
      <div className="container mx-auto px-4 py-12">
        <div className="grid gap-8 md:grid-cols-3">
          <div>
            <Link
              href="/"
              className="font-serif text-lg font-semibold text-[var(--foreground)]"
            >
              Paneles MX
            </Link>
            <p className="mt-2 text-sm text-[var(--foreground)]/70">
              Materiales premium para diseño de interiores. Lambrín acústico,
              duela y SPC. Visualiza tu espacio con IA.
            </p>
          </div>
          <div>
            <h4 className="text-sm font-semibold text-[var(--foreground)]">
              Producto
            </h4>
            <ul className="mt-3 space-y-2">
              {footerLinks.producto.map(({ href, label }) => (
                <li key={href}>
                  <Link
                    href={href}
                    className="text-sm text-[var(--foreground)]/70 hover:text-[var(--primary)]"
                  >
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h4 className="text-sm font-semibold text-[var(--foreground)]">
              Legal
            </h4>
            <ul className="mt-3 space-y-2">
              {footerLinks.legal.map(({ href, label }) => (
                <li key={href}>
                  <Link
                    href={href}
                    className="text-sm text-[var(--foreground)]/70 hover:text-[var(--primary)]"
                  >
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
        <div className="mt-8 border-t border-[var(--border)] pt-8 text-center text-sm text-[var(--foreground)]/60">
          © {currentYear} Paneles MX. Todos los derechos reservados.
        </div>
      </div>
    </footer>
  );
}
