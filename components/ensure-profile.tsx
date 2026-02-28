"use client";

import { useEffect, useRef } from "react";
import { id } from "@instantdb/react";
import { db } from "@/lib/instant";

/**
 * Si el usuario está logueado y no tiene profile en InstantDB, crea uno
 * (role "user") y lo enlaza a su $user. Así cada registro/login tendrá
 * su registro en "profiles" y podrás asignar admin desde el dashboard.
 */
export function EnsureProfile() {
  const { user } = db.useAuth();
  const creating = useRef(false);

  useEffect(() => {
    if (!user?.id || creating.current) return;

    let cancelled = false;

    const ensure = async () => {
      creating.current = true;
      try {
        const { data } = await db.queryOnce({
          $users: {
            $: { where: { id: user.id } },
            profile: {},
          },
        });
        const users = data?.$users;

        if (cancelled) return;

        const row = users?.[0];
        const profile = row?.profile;
        const hasProfile = Array.isArray(profile) ? profile.length > 0 : !!profile;

        if (hasProfile) return;

        const profileId = id();
        const now = Date.now();
        await db.transact([
          db.tx.profiles[profileId]
            .update({
              role: "user",
              createdAt: now,
            })
            .link({ $user: user.id }),
        ]);
      } catch {
        // Evitamos ruido en dev: si otro flujo creó el profile justo antes,
        // la creación puede fallar y no requiere acción del usuario.
      } finally {
        if (!cancelled) creating.current = false;
      }
    };

    ensure();
    return () => {
      cancelled = true;
    };
  }, [user?.id]);

  return null;
}
