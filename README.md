# Paneles MX — E-commerce Premium Materiales Interiorismo

Plataforma e-commerce con **Simulador IA** para visualizar materiales (lambrín acústico, duela, SPC) en el espacio del usuario y cotizar al instante.

## Stack

- **Next.js 15** (App Router) + **React 19** + **TypeScript**
- **Tailwind CSS 4** + componentes tipo shadcn (Radix)
- **InstantDB** — base de datos en tiempo real
- **Framer Motion** — animaciones
- **next-themes** — modo claro/oscuro

## Desarrollo

1. **Clonar y dependencias**

   ```bash
   npm install
   ```

2. **Variables de entorno**

   El proyecto ya incluye `.env.local` con tu App ID de InstantDB. Para otras máquinas, copia `.env.example` a `.env.local` y rellena `NEXT_PUBLIC_INSTANT_APP_ID`.

3. **Sincronizar InstantDB (solo una vez)**

   Para que la app use las tablas (categorías, productos, etc.), hay que subir el schema y los permisos:

   ```bash
   npm run instant:login    # abre el navegador, inicia sesión en InstantDB
   npm run instant:push    # sube schema y permisos a tu app
   ```

   Tras eso, en [Admin → Dashboard](http://localhost:3000/admin) puedes usar **«Crear categorías de ejemplo»** y ya crear productos.

4. **Arrancar**

   ```bash
   npm run dev
   ```

   Abre [http://localhost:3000](http://localhost:3000).

   **Resumen:** `instant:login` solo hace falta una vez (o al cambiar de cuenta). `instant:push` cada vez que cambies `instant.schema.ts` o `instant.perms.ts`.

## Rutas

| Ruta | Descripción |
|------|-------------|
| `/` | Home — hero, categorías, CTA simulador |
| `/productos` | Catálogo (datos desde InstantDB en Fase 2) |
| `/simulador` | Simulador IA (Fase 3) |
| `/carrito` | Carrito (Fase 4) |
| `/login` | Login / registro (Fase 5) |
| `/admin` | Command Center — dashboard |
| `/admin/productos` | CRUD productos (Fase 2) |
| `/admin/simulaciones` | Leads del simulador (Fase 3) |
| `/admin/pedidos` | Pedidos (Fase 4) |
| `/admin/exportar` | Export CSV (Fase 6) |

## Fases de desarrollo (PRD)

- **Fase 1** ✅ — Cimientos
- **Fase 2** ✅ — Catálogo y admin productos (CRUD, upload Vercel Blob, catálogo con filtros, detalle producto con calculadora y variantes)
- **Fase 3** — Simulador IA + Nano Banana
- **Fase 4** — Carrito y checkout Stripe
- **Fase 5** — Auth y cuentas de usuario
- **Fase 6** — Tracking, export, polish y launch

## Documentos

- `BRD-Plataforma-Ecommerce-Materiales-Interiorismo.md` — Requerimientos de negocio
- `PRD-Plataforma-Ecommerce-Materiales-Interiorismo.md` — Requerimientos de producto y plan técnico
