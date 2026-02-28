import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function TerminosPage() {
  return (
    <div className="container mx-auto max-w-3xl px-4 py-12">
      <h1 className="font-serif text-3xl font-semibold text-[var(--foreground)]">
        Términos y condiciones
      </h1>
      <p className="mt-2 text-sm text-[var(--foreground)]/70">
        Última actualización: febrero 2026
      </p>
      <Card className="mt-8">
        <CardHeader>
          <CardTitle className="text-lg">Uso del sitio</CardTitle>
        </CardHeader>
        <CardContent className="prose prose-sm dark:prose-invert max-w-none">
          <p>
            Los términos y condiciones completos se añadirán antes del lanzamiento.
            Incluirán: aceptación, uso del simulador, pedidos, precios, envíos y
            limitación de responsabilidad.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
