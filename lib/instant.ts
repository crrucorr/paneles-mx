import { init } from "@instantdb/react";
import schema from "@/instant.schema";

const appId = process.env.NEXT_PUBLIC_INSTANT_APP_ID;

if (!appId) {
  console.warn(
    "NEXT_PUBLIC_INSTANT_APP_ID no está definido. Crea una app en instantdb.com y añade la variable en .env.local"
  );
}

export const db = init({
  appId: appId ?? "missing-app-id",
  schema,
});
