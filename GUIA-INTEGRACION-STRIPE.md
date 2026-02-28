# Guía de integración con Stripe

Tu proyecto ya tiene implementados el **checkout** (`/api/checkout`) y el **webhook** (`/api/webhooks/stripe`). Esta guía te lleva paso a paso para dejarlos operativos.

---

## 1. Cuenta y claves de Stripe

### 1.1 Crear cuenta (si no tienes)

1. Entra a [stripe.com](https://stripe.com) y crea una cuenta.
2. En el [Dashboard](https://dashboard.stripe.com) usa **modo Test** (interruptor "Test mode") para desarrollo.

### 1.2 Obtener las claves API

1. En el Dashboard: **Developers → API keys**.
2. Copia:
   - **Publishable key** (empieza con `pk_test_...` en test).
   - **Secret key** (empieza con `sk_test_...` en test) — clic en "Reveal".

### 1.3 Variables de entorno

En tu `.env.local` (o en Vercel: Settings → Environment Variables) define:

```env
# Stripe
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_xxxxxxxxxxxx
STRIPE_SECRET_KEY=sk_test_xxxxxxxxxxxx
STRIPE_WEBHOOK_SECRET=whsec_xxxxxxxxxxxx   # lo configuras en el paso 3
```

- **Nunca** subas `STRIPE_SECRET_KEY` ni `STRIPE_WEBHOOK_SECRET` al repo.
- `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` se usa en el frontend si quieres mostrar el botón de pago o usar Stripe.js; el checkout actual es **redirect** y no la requiere para funcionar.

Reinicia el servidor de desarrollo después de cambiar `.env.local`.

---

## 2. Probar el checkout (flujo de pago)

### 2.1 Cómo funciona tu flujo actual

1. El usuario llena datos y hace clic en "Pagar" en tu página de checkout.
2. Tu frontend hace `POST /api/checkout` con `{ items, customerInfo }`.
3. La API crea una **Stripe Checkout Session** y opcionalmente una **orden** en InstantDB (cuando hay `INSTANT_ADMIN_TOKEN`).
4. La API responde con `{ url, orderId }`; el frontend redirige a `url` (página de pago de Stripe).
5. Tras pagar, Stripe redirige a `/checkout/exito?session_id=...`.
6. Stripe envía un webhook a `/api/webhooks/stripe` para marcar la orden como `confirmed`.

### 2.2 Tarjetas de prueba (modo Test)

En [Stripe Testing](https://docs.stripe.com/testing#cards):

| Número           | Resultado        |
|------------------|------------------|
| `4242 4242 4242 4242` | Pago exitoso   |
| `4000 0000 0000 0002` | Tarjeta rechazada |
| `4000 0025 0000 3155` | Requiere 3D Secure |

- Fecha: cualquier fecha futura (ej. 12/34).
- CVC: 3 dígitos (ej. 123).
- Código postal: cualquiera (ej. 12345).

### 2.3 Probar sin frontend

Puedes probar la API con `curl`:

```bash
curl -X POST http://localhost:3000/api/checkout \
  -H "Content-Type: application/json" \
  -d '{
    "items": [
      {
        "id": "item-1",
        "productId": "tu-product-id-instantdb",
        "productName": "Panel Prueba",
        "productImage": "https://example.com/img.jpg",
        "areaM2": 10,
        "pricePerM2": 500,
        "wasteFactor": 0.1,
        "volumeDiscount": 0,
        "subtotal": 5500
      }
    ],
    "customerInfo": {
      "name": "Cliente Test",
      "email": "test@ejemplo.com",
      "phone": "5512345678",
      "shippingAddress": {
        "street": "Calle 1",
        "colony": "Centro",
        "city": "CDMX",
        "state": "CDMX",
        "zip": "06000"
      }
    }
  }'
```

La respuesta incluirá `url`: ábrela en el navegador y paga con una tarjeta de prueba.

---

## 3. Configurar el webhook de Stripe

El webhook actualiza la orden a `confirmed` cuando el pago se completa y a `cancelled` si la sesión expira. Para que Stripe pueda llamar a tu API necesitas una URL pública y el **Webhook signing secret**.

### 3.1 Opción A: Webhook en producción (Vercel u otro host)

1. Despliega tu app y anota la URL base (ej. `https://tu-app.vercel.app`).
2. En Stripe: **Developers → Webhooks → Add endpoint**.
3. **Endpoint URL:** `https://tu-app.vercel.app/api/webhooks/stripe`.
4. Eventos a escuchar:
   - `checkout.session.completed`
   - `checkout.session.expired`
5. Crear endpoint. En la página del webhook, **Reveal** el **Signing secret** (`whsec_...`).
6. Añade en tu proyecto (Vercel env o `.env.local` en producción):
   ```env
   STRIPE_WEBHOOK_SECRET=whsec_xxxxxxxxxxxx
   ```

### 3.2 Opción B: Probar webhooks en local (Stripe CLI)

Para que Stripe envíe eventos a `localhost`:

1. Instala [Stripe CLI](https://docs.stripe.com/stripe-cli).
2. Login (una vez):
   ```bash
   stripe login
   ```
3. Reenvío al puerto de tu app (ej. 3000):
   ```bash
   stripe listen --forward-to localhost:3000/api/webhooks/stripe
   ```
4. La CLI mostrará un **webhook signing secret** para local, algo como:
   ```text
   Ready! Your webhook signing secret is whsec_xxxxxxxxxxxx (^C to quit)
   ```
5. Pega ese valor en `.env.local` como `STRIPE_WEBHOOK_SECRET` y reinicia `next dev`.

Cada vez que uses `stripe listen`, el secret puede cambiar; actualiza `.env.local` si lo ves distinto.

---

## 4. Resumen de archivos y responsabilidades

| Archivo | Qué hace |
|--------|-----------|
| `app/api/checkout/route.ts` | Valida body, (opcional) valida precios con InstantDB, crea sesión Stripe y orden en InstantDB, devuelve `session.url`. |
| `app/api/webhooks/stripe/route.ts` | Verifica firma con `STRIPE_WEBHOOK_SECRET`, en `checkout.session.completed` pone la orden en `confirmed` y guarda `stripePaymentId`; en `checkout.session.expired` pone la orden en `cancelled`. |
| `instant.schema.ts` | Entidad `orders` con `stripePaymentId` y `stripeSessionId`. |

---

## 5. Checklist rápido

- [ ] Cuenta Stripe en modo Test.
- [ ] `STRIPE_SECRET_KEY` y (opcional) `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` en `.env.local`.
- [ ] Probar `POST /api/checkout` y completar un pago con tarjeta 4242... en la URL devuelta.
- [ ] Webhook: en producción, endpoint en Dashboard con `STRIPE_WEBHOOK_SECRET`; en local, `stripe listen` y el secret en `.env.local`.
- [ ] Tras un pago de prueba, comprobar en InstantDB que la orden pasa a `status: "confirmed"` y tiene `stripePaymentId` / `stripeSessionId`.

---

## 6. Pasar a producción

1. En Stripe Dashboard, desactiva "Test mode" y usa las claves **live** (`pk_live_...`, `sk_live_...`).
2. Crea un **nuevo** webhook para tu URL de producción con los mismos eventos.
3. Usa el **nuevo** signing secret de ese webhook en las variables de entorno de producción (ej. Vercel).
4. En producción, asegura que `NEXT_PUBLIC_BASE_URL` sea la URL real (ej. `https://tu-dominio.com`) para que `success_url` y `cancel_url` apunten bien.

Si quieres, en un siguiente paso se puede detallar cómo conectar el botón "Pagar" del frontend con `POST /api/checkout` y la redirección a `session.url`, o cómo mostrar el estado del pedido en `/checkout/exito` usando `session_id`.
