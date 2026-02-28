# Deploy con Vercel y GitHub

## ✅ Hecho en este proyecto

- [x] `.gitignore` creado (no se sube `.env.local`, `node_modules`, `.next`)
- [x] Git inicializado, rama `main`
- [x] Commit inicial creado (84 archivos)
- [x] Carpeta `nextapp` excluida del repo (es otro proyecto anidado)

---

## Pasos que debes hacer tú

### 1. Crear el repositorio en GitHub

1. Entra en **https://github.com/new**
2. **Repository name:** `paneles-mx` (o el nombre que prefieras)
3. Deja **Public**
4. **No** marques "Add a README" ni ".gitignore" (ya existen en tu proyecto)
5. Clic en **Create repository**

### 2. Conectar tu proyecto local y subir el código

En la terminal, desde la carpeta del proyecto:

```bash
cd /Users/crucor/Desktop/paneles-mx

# Sustituye TU_USUARIO por tu usuario de GitHub
git remote add origin https://github.com/TU_USUARIO/paneles-mx.git

git push -u origin main
```

Si GitHub te pide autenticación, usa un **Personal Access Token** (Settings → Developer settings → Personal access tokens) en lugar de la contraseña.

### 3. Conectar con Vercel e importar el proyecto

1. Entra en **https://vercel.com** e inicia sesión (con GitHub si quieres)
2. **Add New…** → **Project**
3. En **Import Git Repository** elige **paneles-mx** (conectar GitHub si es la primera vez)
4. **Framework Preset:** Next.js (detectado automáticamente)
5. No cambies Build/Output a menos que sepas que lo necesitas
6. **Deploy** (el primer deploy puede fallar si faltan variables de entorno; se configuran en el paso 4)

### 4. Variables de entorno en Vercel

En el proyecto en Vercel: **Settings** → **Environment Variables**.

Añade estas variables (copia los valores de tu `.env.local`; no subas el archivo a GitHub):

| Variable | Dónde usarla |
|----------|----------------|
| `NEXT_PUBLIC_INSTANT_APP_ID` | Production, Preview |
| `INSTANT_ADMIN_TOKEN` | Production, Preview |
| `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` | Production, Preview |
| `STRIPE_SECRET_KEY` | Production |
| `STRIPE_WEBHOOK_SECRET` | Production |
| `NANO_BANANA_API_URL` | Production (si usas IA) |
| `NANO_BANANA_API_KEY` | Production (si usas IA) |
| `BLOB_READ_WRITE_TOKEN` | Production, Preview |
| `NEXT_PUBLIC_META_PIXEL_ID` | Production (opcional) |
| `NEXT_PUBLIC_GOOGLE_TAG_ID` | Production (opcional) |
| `N8N_WEBHOOK_URL` | Production (opcional) |
| `NEXT_PUBLIC_BASE_URL` | **Pon aquí la URL de Vercel**, ej: `https://paneles-mx.vercel.app` |

Después de guardar las variables, ve a **Deployments** → los tres puntos del último deploy → **Redeploy**.

### 5. Webhook de Stripe (si usas pagos)

En **Stripe Dashboard** → Developers → Webhooks → Add endpoint:

- **URL:** `https://TU-DOMINIO-VERCEL.vercel.app/api/webhooks/stripe`
- Eventos que necesites (ej. `checkout.session.completed`)
- Copia el **Signing secret** y ponlo en Vercel como `STRIPE_WEBHOOK_SECRET`

---

## Despliegues automáticos

Cada vez que hagas `git push` a la rama `main`, Vercel desplegará automáticamente.
