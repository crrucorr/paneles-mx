/**
 * Guarda la contraseña del usuario tras registrarse con magic code (solo primera vez).
 * Body: { email, password }. El usuario debe existir en $users (recién creado por magic code).
 */
import { NextResponse } from "next/server";
import { adminDb, hasAdminToken, id } from "@/lib/instant-admin";
import { hashPassword } from "@/lib/password";

export async function POST(req: Request) {
  if (!hasAdminToken()) {
    return NextResponse.json(
      { error: "Servicio no configurado" },
      { status: 503 }
    );
  }

  try {
    const body = await req.json();
    const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : null;
    const password = typeof body?.password === "string" ? body.password : null;
    if (!email || !password) {
      return NextResponse.json(
        { error: "Faltan email o contraseña" },
        { status: 400 }
      );
    }

    if (password.length < 8) {
      return NextResponse.json(
        { error: "La contraseña debe tener al menos 8 caracteres" },
        { status: 400 }
      );
    }

    const user = await adminDb.auth.getUser({ email }).catch(() => null);
    if (!user) {
      return NextResponse.json(
        { error: "Usuario no encontrado" },
        { status: 404 }
      );
    }

    const { $users: users } = await adminDb.query({
      $users: {
        $: { where: { id: user.id } },
        profile: {},
      },
    });
    const profileRow = users?.[0]?.profile;
    const profile = Array.isArray(profileRow) ? profileRow[0] : profileRow;

    if (profile?.passwordHash) {
      return NextResponse.json(
        { error: "Ya tienes contraseña configurada. Usa Iniciar sesión." },
        { status: 400 }
      );
    }

    const passwordHash = hashPassword(password);
    if (!profile) {
      const profileId = id();
      await adminDb.transact([
        adminDb.tx.profiles[profileId]
          .update({
            role: "user",
            createdAt: Date.now(),
            passwordHash,
          })
          .link({ $user: user.id }),
      ]);
      return NextResponse.json({ ok: true });
    }

    await adminDb.transact([adminDb.tx.profiles[profile.id].update({ passwordHash })]);

    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error("[auth/set-password]", e);
    return NextResponse.json(
      { error: "Error al guardar la contraseña" },
      { status: 500 }
    );
  }
}
