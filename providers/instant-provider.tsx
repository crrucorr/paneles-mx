"use client";

import { ReactNode } from "react";

/**
 * InstantDB no requiere un Provider: el cliente `db` de init() se usa
 * directamente en los componentes con db.useQuery(). Este wrapper existe
 * por si en el futuro se añade configuración global (ej. suspense).
 */
export function InstantProvider({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
