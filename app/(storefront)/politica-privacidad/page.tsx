import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function PoliticaPrivacidadPage() {
  return (
    <div className="container mx-auto max-w-3xl px-4 py-12">
      <h1 className="font-serif text-3xl font-semibold text-[var(--foreground)]">
        Política de privacidad
      </h1>
      <p className="mt-2 text-sm text-[var(--foreground)]/70">
        Última actualización: febrero 2026
      </p>
      <Card className="mt-8">
        <CardHeader>
          <CardTitle className="text-lg">Aviso de privacidad (LFPDPPP)</CardTitle>
        </CardHeader>
        <CardContent className="prose prose-sm dark:prose-invert max-w-none">
          <p>
            Este aviso describe cómo recopilamos, usamos y protegemos tu información
            personal de acuerdo con la Ley Federal de Protección de Datos Personales
            en Posesión de los Particulares (LFPDPPP) de México.
          </p>
          <p className="mt-4">
            El contenido completo del aviso de privacidad se completará antes del
            lanzamiento. Incluirá: responsable del tratamiento, datos que recabamos,
            finalidades, medios para ejercer derechos ARCO, y transferencias.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
