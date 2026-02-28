# Cómo mostrarle al cliente el avance del desarrollo

Tienes **dos formas** de que el cliente vea lo que llevamos: en tu computadora (local o con túnel) o desplegado en internet (Vercel).

---

## Opción 1: Mostrar en vivo desde tu computadora

### Si el cliente está contigo (misma red o misma máquina)

1. En la terminal, dentro de la carpeta del proyecto:
   ```bash
   cd /Users/crucor/Desktop/paneles-mx
   npm run dev
   ```
2. Cuando diga "Ready", abre el navegador en: **http://localhost:3000**
3. Muéstrale las pantallas que quieras (ver lista más abajo).

### Si el cliente está en otro lugar (remoto)

Para que pueda entrar desde su casa u oficina necesitas una **URL pública temporal**:

- **Usar un túnel** (por ejemplo **ngrok** o **Cloudflare Tunnel**):
  1. Con el proyecto corriendo (`npm run dev`), en otra terminal ejecutas el túnel.
  2. Te dan una URL tipo `https://abc123.ngrok.io` que redirige a tu `localhost:3000`.
  3. Le pasas esa URL al cliente para que abra en su navegador.

- **Ejemplo con ngrok** (si lo tienes instalado):
  ```bash
  ngrok http 3000
  ```
  Usas la URL HTTPS que te muestre (ej. `https://xxxx.ngrok-free.app`).

**Importante:** Con túnel, tu computadora debe seguir encendida y con `npm run dev` corriendo mientras el cliente navega.

---

## Opción 2: Desplegar en Vercel (recomendado para cliente externo)

Así el cliente entra desde cualquier lugar, sin depender de tu PC.

1. **Sube el proyecto a GitHub** (si aún no está):
   - Crea un repositorio en github.com y sube el código del proyecto.

2. **Conecta con Vercel**:
   - Entra a [vercel.com](https://vercel.com) e inicia sesión (con GitHub si quieres).
   - "Add New" → "Project" y selecciona el repositorio de paneles-mx.
   - Vercel detecta Next.js; deja las opciones por defecto y haz "Deploy".

3. **Configura variables de entorno en Vercel**:
   - En el proyecto en Vercel: **Settings** → **Environment Variables**.
   - Añade las mismas que tienes en `.env.local` (sin subir el archivo .env.local):
     - `NEXT_PUBLIC_INSTANT_APP_ID`
     - `INSTANT_ADMIN_TOKEN` (para que el simulador guarde en la base de datos)
     - `BLOB_READ_WRITE_TOKEN` (para subir imágenes)
     - Opcional: `NANO_BANANA_API_URL` y `NANO_BANANA_API_KEY` si ya tienes la API de IA.

4. **Vuelve a desplegar** después de guardar las variables (Deployments → los tres puntos del último deploy → "Redeploy").

5. La URL será algo como: **https://paneles-mx.vercel.app** (o el nombre que tenga el proyecto). Esa es la que le pasas al cliente.

**Antes del deploy:** en tu máquina ejecuta una vez `npm run instant:login` y `npm run instant:push` para que InstantDB tenga el schema y permisos; la app en Vercel usará el mismo App ID.

---

## Qué mostrarle al cliente (tour sugerido)

Puedes seguir este orden para que vea el avance completo:

| Orden | Dónde | Qué enseñar |
|-------|--------|-------------|
| 1 | **Home** (`/`) | Hero, categorías, productos destacados, bloque “Cómo funciona” y botón al simulador. |
| 2 | **Catálogo** (`/productos`) | Listado de productos y filtro por categoría. |
| 3 | **Detalle de producto** (clic en un producto) | Galería, variantes, calculadora de m², descuentos por volumen, botón “Visualízalo en tu espacio”. |
| 4 | **Simulador IA** (`/simulador`) | Los 3 pasos: elegir material → subir foto → medidas; luego “Generar” y pantalla de resultado con cotización. |
| 5 | **Admin – Productos** (`/admin/productos`) | Lista de productos, “Nuevo producto”, edición y subida de imágenes. |
| 6 | **Admin – Simulaciones/Leads** (`/admin/simulaciones`) | Tabla de simulaciones con fechas, productos, cotizaciones y emails capturados. |

Puntos que puedes destacar en la reunión:

- Diseño responsive y modo oscuro.
- Flujo del simulador (sin API de IA aún se puede probar; con API se verá el resultado generado).
- Que las simulaciones y leads se guardan y se ven en el admin.

---

## Resumen rápido

- **Cliente contigo o en la misma red:** `npm run dev` → abrir **http://localhost:3000** y seguir el tour de pantallas.
- **Cliente remoto (sin Vercel):** mismo `npm run dev` + túnel (ngrok u otro) y compartir la URL que te den.
- **Cliente remoto (recomendado):** desplegar en Vercel, configurar variables de entorno y compartir la URL del proyecto (ej. `https://paneles-mx.vercel.app`).

Si quieres, en el siguiente paso podemos dejar listo un `vercel.json` o un pequeño script para desplegar con un solo comando.
