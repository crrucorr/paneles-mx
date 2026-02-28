/**
 * Login con email y contraseña (usuarios que ya tienen contraseña guardada).
 * Body: { email, password }. Devuelve { token } para usar con db.auth.signInWithToken(token).
 */
import { NextResponse } from "next/server";
import { adminDb, hasAdminToken } from "@/lib/instant-admin";
import { verifyPassword } from "@/lib/password";

export async function POST(req: Request) {
  if (!hasAdminToken()) {
    return NextResponse.json(
      { error: "Servicio de login no configurado" },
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

    const user = await adminDb.auth.getUser({ email }).catch(() => null);
    if (!user) {
      return NextResponse.json(
        { error: "Correo o contraseña incorrectos" },
        { status: 401 }
      );
    }

    const { $users: users } = await adminDb.query({
      $users: {
        $: { where: { id: user.id } },
        profile: {},
      },
    });
    const profiles = users?.[0]?.profile;
    const profile = Array.isArray(profiles) ? profiles[0] : profiles;
    const passwordHash = profile?.passwordHash;

    if (!passwordHash || !verifyPassword(password, passwordHash)) {
      return NextResponse.json(
        { error: "Correo o contraseña incorrectos" },
        { status: 401 }
      );
    }

    const token = await adminDb.auth.createToken({ email });
    return NextResponse.json({ token });
  } catch (e) {
    console.error("[auth/login]", e);
    return NextResponse.json(
      { error: "Error al iniciar sesión" },
      { status: 500 }
    );
  }
}
