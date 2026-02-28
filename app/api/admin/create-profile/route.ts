/**
 * Crea un profile en InstantDB para un usuario que ya existe en $users.
 * Útil cuando creaste el usuario en el dashboard y no existe aún su profile.
 *
 * Requiere INSTANT_ADMIN_TOKEN. Body: { "userId": "<id del $user>" }
 * Luego en el dashboard de InstantDB puedes cambiar profile.role a "admin".
 */
import { NextResponse } from "next/server";
import { adminDb, id, hasAdminToken } from "@/lib/instant-admin";

export async function POST(req: Request) {
  if (!hasAdminToken()) {
    return NextResponse.json(
      { error: "INSTANT_ADMIN_TOKEN no configurado" },
      { status: 503 }
    );
  }

  try {
    const body = await req.json();
    const userId = typeof body?.userId === "string" ? body.userId.trim() : null;
    if (!userId) {
      return NextResponse.json(
        { error: 'Body debe incluir { "userId": "<id del usuario en $users>" }' },
        { status: 400 }
      );
    }

    const { $users: users } = await adminDb.query({
      $users: {
        $: { where: { id: userId } },
        profile: {},
      },
    });

    const user = users?.[0];
    if (user?.profile) {
      const existingId = Array.isArray(user.profile) ? user.profile[0]?.id : user.profile?.id;
      return NextResponse.json(
        { message: "Este usuario ya tiene un profile", profileId: existingId },
        { status: 200 }
      );
    }
    if (!user) {
      return NextResponse.json(
        { error: "No existe un usuario en $users con ese id" },
        { status: 404 }
      );
    }

    const profileId = id();
    const now = Date.now();
    await adminDb.transact([
      adminDb.tx.profiles[profileId]
        .update({
          role: "user",
          createdAt: now,
        })
        .link({ $user: userId }),
    ]);

    return NextResponse.json({
      message: "Profile creado. En InstantDB dashboard cambia profiles.role a 'admin' para ese registro.",
      profileId,
      userId,
    });
  } catch (e) {
    console.error("[create-profile]", e);
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Error al crear profile" },
      { status: 500 }
    );
  }
}
