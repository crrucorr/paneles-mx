/**
 * InstantDB Admin SDK para escritura desde el servidor (API Routes).
 * Usar solo en server-side; nunca exponer INSTANT_ADMIN_TOKEN al cliente.
 */
import { init, id } from "@instantdb/admin";
import schema from "@/instant.schema";

const appId = process.env.NEXT_PUBLIC_INSTANT_APP_ID;
const adminToken = process.env.INSTANT_ADMIN_TOKEN;

if (!appId) {
  console.warn("NEXT_PUBLIC_INSTANT_APP_ID no está definido");
}

export const adminDb = init({
  appId: appId ?? "missing",
  adminToken: adminToken ?? undefined,
  schema,
  useDateObjects: true,
});

export function hasAdminToken(): boolean {
  return Boolean(process.env.INSTANT_ADMIN_TOKEN);
}

export { id };
