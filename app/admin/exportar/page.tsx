import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Download } from "lucide-react";

export default function AdminExportarPage() {
  return (
    <div>
      <h1 className="font-serif text-2xl font-semibold text-[var(--foreground)]">
        Exportar datos
      </h1>
      <p className="mt-1 text-sm text-[var(--foreground)]/70">
        Exportación a CSV de leads, pedidos y productos. Se implementará en Fase 6.
      </p>
      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Leads / Simulaciones</CardTitle>
          </CardHeader>
          <CardContent>
            <Button variant="outline" size="sm" disabled className="w-full gap-2">
              <Download className="h-4 w-4" />
              Descargar CSV
            </Button>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Pedidos</CardTitle>
          </CardHeader>
          <CardContent>
            <Button variant="outline" size="sm" disabled className="w-full gap-2">
              <Download className="h-4 w-4" />
              Descargar CSV
            </Button>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Productos</CardTitle>
          </CardHeader>
          <CardContent>
            <Button variant="outline" size="sm" disabled className="w-full gap-2">
              <Download className="h-4 w-4" />
              Descargar CSV
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
