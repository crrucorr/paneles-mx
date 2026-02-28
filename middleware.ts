import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// Rutas que requieren protección de admin (por ahora solo redirigimos si no hay sesión en el futuro)
const ADMIN_PREFIX = "/admin";

export function middleware(request: NextRequest) {
  if (request.nextUrl.pathname === "/productos") {
    const categoria = request.nextUrl.searchParams.get("categoria");
    if (categoria) {
      const url = request.nextUrl.clone();
      url.pathname = `/productos/${categoria}`;
      url.searchParams.delete("categoria");
      return NextResponse.redirect(url);
    }
  }

  // En Fase 5 añadiremos verificación de auth y role === 'admin'
  // Por ahora permitimos acceso a /admin para desarrollo
  if (request.nextUrl.pathname.startsWith(ADMIN_PREFIX)) {
    return NextResponse.next();
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/cuenta/:path*", "/checkout/:path*", "/productos"],
};
