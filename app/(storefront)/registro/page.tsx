"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { db } from "@/lib/instant";

function GoogleIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden>
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      />
    </svg>
  );
}

export default function RegistroPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [step, setStep] = useState<"form" | "code">("form");
  const [emailSent, setEmailSent] = useState("");
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const passwordMinLength = password.length >= 8;
  const passwordsMatch = password === confirmPassword || confirmPassword === "";
  const formValid =
    email.trim() &&
    passwordMinLength &&
    passwordsMatch &&
    password === confirmPassword;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!email.trim() || !formValid) return;
    setLoading(true);
    try {
      await db.auth.sendMagicCode({ email: email.trim() });
      setEmailSent(email.trim());
      setStep("code");
    } catch (err: unknown) {
      const message =
        (err as { body?: { message?: string } })?.body?.message ??
        "No se pudo enviar el código. Revisa el email e intenta de nuevo.";
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim()) return;
    setError(null);
    setLoading(true);
    try {
      await db.auth.signInWithMagicCode({
        email: emailSent,
        code: code.trim(),
      });
      const res = await fetch("/api/auth/set-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: emailSent, password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data?.error ?? "No se pudo guardar la contraseña. Intenta de nuevo.");
        return;
      }
      router.push("/");
    } catch (err: unknown) {
      setError("Código incorrecto, vuelve a intentarlo.");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignUp = () => {
    const clientName =
      process.env.NEXT_PUBLIC_INSTANT_GOOGLE_CLIENT_NAME ?? "google";
    const url = db.auth.createAuthorizationURL({
      clientName,
      redirectURL: typeof window !== "undefined" ? window.location.href : "",
    });
    if (typeof window !== "undefined" && url) {
      window.location.href = url;
    }
  };

  return (
    <div className="container mx-auto flex min-h-[60vh] items-center justify-center px-4 py-12">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="font-serif">Registrarse</CardTitle>
          <p className="text-sm text-[var(--foreground)]/70">
            {step === "form"
              ? "Usa Google o ingresa tu email y te enviaremos un código de verificación."
              : `Enviamos un código a ${emailSent}. Revisa tu correo e ingrésalo abajo.`}
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          {step === "form" ? (
            <>
              <Button
                type="button"
                variant="outline"
                className="w-full gap-2"
                onClick={handleGoogleSignUp}
              >
                <GoogleIcon className="h-5 w-5" />
                Continuar con Google
              </Button>
              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <span className="w-full border-t border-[var(--border)]" />
                </div>
                <div className="relative flex justify-center text-xs uppercase">
                  <span className="bg-[var(--background)] px-2 text-[var(--foreground)]/60">
                    o
                  </span>
                </div>
              </div>
              <form onSubmit={handleSubmit} className="space-y-4">
                {error && (
                  <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
                    {error}
                  </p>
                )}
                <div>
                  <label
                    htmlFor="reg-name"
                    className="mb-1 block text-sm font-medium"
                  >
                    Nombre
                  </label>
                  <Input
                    id="reg-name"
                    type="text"
                    placeholder="Tu nombre"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    autoComplete="name"
                  />
                </div>
                <div>
                  <label
                    htmlFor="reg-email"
                    className="mb-1 block text-sm font-medium"
                  >
                    Email
                  </label>
                  <Input
                    id="reg-email"
                    type="email"
                    placeholder="tu@email.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    autoComplete="email"
                    required
                  />
                </div>
                <div>
                  <label
                    htmlFor="reg-password"
                    className="mb-1 block text-sm font-medium"
                  >
                    Contraseña
                  </label>
                  <Input
                    id="reg-password"
                    type={showPassword ? "text" : "password"}
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="new-password"
                  />
                  {password && !passwordMinLength && (
                    <p className="mt-1 text-xs text-amber-600 dark:text-amber-400">
                      Mínimo 8 caracteres
                    </p>
                  )}
                </div>
                <label className="flex cursor-pointer items-center gap-2 text-sm text-[var(--foreground)]/80">
                  <input
                    type="checkbox"
                    checked={showPassword}
                    onChange={(e) => setShowPassword(e.target.checked)}
                    className="h-4 w-4 rounded border-[var(--border)]"
                  />
                  Mostrar contraseña
                </label>
                <div>
                  <label
                    htmlFor="reg-confirm"
                    className="mb-1 block text-sm font-medium"
                  >
                    Confirmar contraseña
                  </label>
                  <Input
                    id="reg-confirm"
                    type={showPassword ? "text" : "password"}
                    placeholder="••••••••"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    autoComplete="new-password"
                  />
                  {confirmPassword && !passwordsMatch && (
                    <p className="mt-1 text-xs text-destructive">
                      Las contraseñas no coinciden
                    </p>
                  )}
                </div>
                <Button
                  type="submit"
                  className="w-full"
                  disabled={!formValid || loading}
                >
                  {loading ? "Enviando…" : "Crear cuenta"}
                </Button>
              </form>
            </>
          ) : (
            <form onSubmit={handleVerifyCode} className="space-y-4">
              {error && (
                <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
                  {error}
                </p>
              )}
              <div>
                <label
                  htmlFor="reg-code"
                  className="mb-1 block text-sm font-medium"
                >
                  Código de verificación
                </label>
                <Input
                  id="reg-code"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  placeholder="123456"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  maxLength={6}
                />
              </div>
              <Button
                type="submit"
                className="w-full"
                disabled={!code.trim() || loading}
              >
                {loading ? "Verificando…" : "Verificar e iniciar sesión"}
              </Button>
              <button
                type="button"
                onClick={() => {
                  setStep("form");
                  setCode("");
                  setError(null);
                }}
                className="w-full text-center text-sm text-[var(--foreground)]/70 hover:underline"
              >
                Usar otro email
              </button>
            </form>
          )}
          <p className="text-center text-sm text-[var(--foreground)]/70">
            ¿Ya tienes cuenta?{" "}
            <Link
              href="/login"
              className="font-medium text-[var(--primary)] hover:underline"
            >
              Iniciar sesión
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
