# DOCUMENTO DE REQUERIMIENTOS DE PRODUCTO (PRD)

## Plataforma E-Commerce Premium de Materiales de Diseño de Interiores

**Versión:** 1.0 (MVP)  
**Fecha:** 17 de febrero de 2026  
**Clasificación:** Confidencial  
**Autor:** Arquitecto de Software  
**BRD de referencia:** BRD v1.1 — CTO / Head of Product Design  
**Timeline:** ASAP — Vibe coding

---

## ÍNDICE

1. [Visión General del Producto](#1-visión-general-del-producto)
2. [Decisiones de Arquitectura](#2-decisiones-de-arquitectura)
3. [Stack Tecnológico](#3-stack-tecnológico)
4. [Modelo de Datos](#4-modelo-de-datos)
5. [Storefront — Especificación Funcional](#5-storefront--especificación-funcional)
6. [Simulador IA — Especificación Técnica](#6-simulador-ia--especificación-técnica)
7. [Carrito y Checkout — Especificación Técnica](#7-carrito-y-checkout--especificación-técnica)
8. [Command Center (Admin) — Especificación Funcional](#8-command-center-admin--especificación-funcional)
9. [Autenticación y Autorización](#9-autenticación-y-autorización)
10. [Tracking y Analytics](#10-tracking-y-analytics)
11. [Estructura del Proyecto](#11-estructura-del-proyecto)
12. [API Endpoints](#12-api-endpoints)
13. [Estrategia de Rendering](#13-estrategia-de-rendering)
14. [Seguridad](#14-seguridad)
15. [Performance y Optimización](#15-performance-y-optimización)
16. [Infraestructura y Despliegue](#16-infraestructura-y-despliegue)
17. [Plan de Desarrollo por Fases](#17-plan-de-desarrollo-por-fases)
18. [Variables de Entorno](#18-variables-de-entorno)
19. [Criterios de Aceptación](#19-criterios-de-aceptación)

---

## 1. VISIÓN GENERAL DEL PRODUCTO

### 1.1 Producto

Plataforma e-commerce premium compuesta por dos módulos:


| Módulo             | Descripción                                          | Acceso                         |
| ------------------ | ---------------------------------------------------- | ------------------------------ |
| **Storefront**     | Tienda pública con catálogo, simulador IA y checkout | Público + usuarios registrados |
| **Command Center** | Panel administrativo para gestión operativa          | Solo administrador autenticado |


### 1.2 Propuesta de Valor Técnica

El diferenciador central es el **Simulador IA** integrado con la API de Nano Banana, que permite al usuario subir una foto de su espacio, seleccionar un material y recibir una visualización renderizada + cotización automática en menos de 15 segundos.

### 1.3 Usuarios Objetivo


| Persona              | Descripción                                        | Flujo Principal                                               |
| -------------------- | -------------------------------------------------- | ------------------------------------------------------------- |
| **Comprador Final**  | Diseñador de interiores, arquitecto, o propietario | Explorar catálogo → Simular en su espacio → Cotizar → Comprar |
| **Comprador Casual** | Visitante explorando opciones                      | Explorar catálogo → Simular → Descargar cotización PDF        |
| **Administrador**    | Equipo interno de la empresa                       | Gestionar productos, ver leads, gestionar pedidos             |


---

## 2. DECISIONES DE ARQUITECTURA

### 2.1 Patrón Arquitectónico

**Monolito modular** dentro de una aplicación Next.js 15 (App Router).

**Justificación:** Para un MVP con timeline ASAP, un monolito modular maximiza la velocidad de desarrollo eliminando la complejidad de servicios distribuidos, mientras mantiene una separación limpia de concerns que permite extraer módulos en el futuro.

```
┌─────────────────────────────────────────────────┐
│                  Next.js 15 App                  │
│                                                  │
│  ┌──────────────┐  ┌───────────────────────────┐ │
│  │  Storefront   │  │    Command Center (/admin)│ │
│  │  (Public)     │  │    (Protected)            │ │
│  └──────┬───────┘  └──────────┬────────────────┘ │
│         │                      │                  │
│  ┌──────┴──────────────────────┴────────────────┐ │
│  │           Shared Services Layer              │ │
│  │  ┌─────────┐ ┌──────────┐ ┌───────────────┐ │ │
│  │  │InstantDB│ │ Stripe   │ │ Nano Banana   │ │ │
│  │  │  SDK    │ │ SDK      │ │ API Client    │ │ │
│  │  └─────────┘ └──────────┘ └───────────────┘ │ │
│  └──────────────────────────────────────────────┘ │
│                                                    │
│  ┌────────────────────────────────────────────────┐│
│  │          Next.js API Routes (/api)             ││
│  │  • /api/simulator   • /api/checkout            ││
│  │  • /api/quotes      • /api/webhooks/stripe     ││
│  │  • /api/upload       • /api/admin/*            ││
│  └────────────────────────────────────────────────┘│
└────────────────────────────────────────────────────┘
         │              │                │
    ┌────┴────┐   ┌────┴─────┐   ┌─────┴──────┐
    │InstantDB│   │  Stripe  │   │Nano Banana │
    │ (DB+RT) │   │ (Pagos)  │   │  (IA API)  │
    └─────────┘   └──────────┘   └────────────┘
```

### 2.2 Estrategia de Estado


| Tipo de Estado                               | Solución                               | Justificación                             |
| -------------------------------------------- | -------------------------------------- | ----------------------------------------- |
| **Server state (productos, pedidos, leads)** | InstantDB SDK (reactivo)               | Sincronización en tiempo real nativa      |
| **Client state (UI, formularios)**           | React 19 `useState` / `useActionState` | Suficiente para estado local de UI        |
| **Carrito (no autenticado)**                 | `localStorage` + React Context         | Persistencia sin servidor para visitantes |
| **Carrito (autenticado)**                    | InstantDB                              | Sincronización cross-device               |
| **Estado del simulador**                     | React Context + Server Actions         | Flujo complejo que requiere state machine |


### 2.3 Estrategia de API

**Híbrida:** InstantDB SDK directo desde cliente para lecturas reactivas (catálogo, inventario, pedidos) + Next.js API Routes para operaciones sensibles (checkout, simulador IA, webhooks).

**Justificación:** InstantDB proporciona queries reactivas en tiempo real desde el cliente con reglas de permisos declarativas. Sin embargo, las operaciones con servicios externos (Stripe, Nano Banana) y lógica de negocio sensible deben ejecutarse en el servidor para proteger API keys y garantizar integridad.

---

## 3. STACK TECNOLÓGICO

### 3.1 Frontend


| Tecnología                    | Versión | Uso                                       |
| ----------------------------- | ------- | ----------------------------------------- |
| **Next.js**                   | 15.x    | Framework principal (App Router)          |
| **React**                     | 19.x    | Librería de UI                            |
| **TypeScript**                | 5.x     | Tipado estático en todo el proyecto       |
| **Tailwind CSS**              | 4.x     | Estilos utilitarios                       |
| **shadcn/ui**                 | latest  | Componentes base (Radix primitives)       |
| **Framer Motion**             | latest  | Animaciones y micro-interacciones         |
| **next-themes**               | latest  | Modo claro/oscuro                         |
| **react-dropzone**            | latest  | Upload de imágenes (drag & drop)          |
| **browser-image-compression** | latest  | Compresión client-side de imágenes        |
| **nuqs**                      | latest  | State management en URL (filtros, search) |


### 3.2 Backend y Base de Datos


| Tecnología                              | Uso                                                   |
| --------------------------------------- | ----------------------------------------------------- |
| **Next.js API Routes** (Route Handlers) | Endpoints del servidor                                |
| **Next.js Server Actions**              | Mutaciones de formularios                             |
| **InstantDB**                           | Base de datos principal (relacional + real-time)      |
| **Stripe**                              | Procesamiento de pagos                                |
| **Vercel Blob**                         | Almacenamiento de imágenes (productos + simulaciones) |


### 3.3 Servicios Externos


| Servicio                 | Uso                              | Tipo de Integración    |
| ------------------------ | -------------------------------- | ---------------------- |
| **Nano Banana API**      | Generación de visualizaciones IA | REST API (server-side) |
| **Stripe**               | Pasarela de pagos (MXN)          | SDK + Webhooks         |
| **Vercel Blob**          | Almacenamiento de imágenes       | SDK server-side        |
| **Meta Pixel**           | Tracking publicitario            | Client-side script     |
| **Google Tag (gtag.js)** | Tracking publicitario            | Client-side script     |
| **n8n**                  | Automatizaciones                 | Webhooks               |


### 3.4 Herramientas de Desarrollo


| Herramienta               | Uso                                |
| ------------------------- | ---------------------------------- |
| **ESLint** + **Prettier** | Linting y formateo                 |
| **Zod**                   | Validación de schemas (forms, API) |
| **@react-pdf/renderer**   | Generación de cotizaciones PDF     |


---

## 4. MODELO DE DATOS

### 4.1 Diagrama de Entidades (InstantDB)

```
┌─────────────────┐       ┌──────────────────┐
│    categories    │       │     products     │
├─────────────────┤       ├──────────────────┤
│ id              │──┐    │ id               │
│ name            │  │    │ name             │
│ slug            │  │    │ slug             │
│ description     │  │    │ description      │
│ image           │  │    │ category (link)  │◄──┘
│ sortOrder       │  │    │ basePrice        │
│ createdAt       │  │    │ images[]         │
└─────────────────┘  │    │ specs{}          │
                     │    │ wasteFactor      │
                     │    │ status           │
                     │    │ stockQty         │
                     │    │ stockStatus      │
                     │    │ createdAt        │
                     │    │ updatedAt        │
                     │    └──────┬───────────┘
                     │           │
                     │    ┌──────┴───────────┐
                     │    │    variants      │
                     │    ├──────────────────┤
                     │    │ id               │
                     │    │ product (link)   │
                     │    │ name             │
                     │    │ color            │
                     │    │ texture          │
                     │    │ finish           │
                     │    │ image            │
                     │    │ priceModifier    │
                     │    │ stockQty         │
                     │    │ sku              │
                     │    └──────────────────┘
                     │
┌─────────────────┐  │    ┌──────────────────┐
│  volumeRules    │  │    │   simulations    │
├─────────────────┤  │    ├──────────────────┤
│ id              │  │    │ id               │
│ product (link)  │──┘    │ user (link)?     │
│ minM2           │       │ sessionId        │
│ discountPct     │       │ product (link)   │
│ createdAt       │       │ variant (link)?  │
└─────────────────┘       │ uploadedImage    │
                          │ resultImage      │
                          │ widthM           │
                          │ heightM          │
                          │ areaM2           │
                          │ quotedPrice      │
                          │ email            │
                          │ convertedToCart  │
                          │ status           │
                          │ createdAt        │
                          └──────┬───────────┘
                                 │
┌─────────────────┐       ┌──────┴───────────┐
│     users       │       │     orders       │
├─────────────────┤       ├──────────────────┤
│ id              │──┐    │ id               │
│ email           │  │    │ user (link)?     │
│ name            │  │    │ email            │
│ provider        │  │    │ name             │
│ role            │  │    │ phone            │
│ createdAt       │  │    │ shippingAddress{}│
│                 │  │    │ status           │
└─────────────────┘  │    │ trackingNumber   │
                     │    │ internalNotes    │
                     │    │ subtotal         │
                     │    │ tax              │
                     │    │ total            │
                     │    │ stripePaymentId  │
                     │    │ stripeSesionId   │
                     │    │ createdAt        │
                     │    │ updatedAt        │
                     │    └──────┬───────────┘
                     │           │
                     │    ┌──────┴───────────┐
                     │    │   orderItems     │
                     │    ├──────────────────┤
                     │    │ id               │
                     │    │ order (link)     │
                     │    │ product (link)   │
                     │    │ variant (link)?  │
                     │    │ areaM2           │
                     │    │ pricePerM2       │
                     │    │ wasteFactor      │
                     │    │ discount         │
                     │    │ subtotal         │
                     │    │ simulationId?    │
                     │    └──────────────────┘
                     │
                     │    ┌──────────────────┐
                     │    │   cartItems      │
                     │    ├──────────────────┤
                     │    │ id               │
                     │    │ user (link)      │
                     │    │ product (link)   │
                     │    │ variant (link)?  │
                     │    │ areaM2           │
                     │    │ simulationId?    │
                     │    │ createdAt        │
                     │    └──────────────────┘
                     │
                     └────┐
                          │
                     ┌────┴──────────────┐
                     │    quotes         │
                     ├───────────────────┤
                     │ id                │
                     │ user (link)?      │
                     │ email             │
                     │ name              │
                     │ phone             │
                     │ items[]           │
                     │ subtotal          │
                     │ tax               │
                     │ total             │
                     │ pdfUrl            │
                     │ createdAt         │
                     └───────────────────┘
```

### 4.2 Schema de InstantDB

```typescript
// instant.schema.ts

import { i } from "@instantdb/react";

const _schema = i.schema({
  entities: {
    categories: i.entity({
      name: i.string(),
      slug: i.string().unique().indexed(),
      description: i.string(),
      image: i.string(),
      sortOrder: i.number(),
      createdAt: i.number(), // timestamp
    }),

    products: i.entity({
      name: i.string(),
      slug: i.string().unique().indexed(),
      description: i.string(),
      basePrice: i.number(), // precio por m²
      images: i.json(), // string[] — URLs de imágenes
      specs: i.json(), // { material, dimensions, acousticCoeff, resistance, certifications }
      wasteFactor: i.number(), // 0.08 - 0.12 (8-12%)
      status: i.string(), // "draft" | "active" | "paused"
      stockQty: i.number(),
      stockStatus: i.string(), // "in_stock" | "low_stock" | "out_of_stock"
      createdAt: i.number(),
      updatedAt: i.number(),
    }),

    variants: i.entity({
      name: i.string(),
      color: i.string(),
      texture: i.string(),
      finish: i.string(),
      image: i.string(), // URL de imagen de la variante
      priceModifier: i.number(), // ej: 0 para sin cambio, 50 para +$50/m²
      stockQty: i.number(),
      sku: i.string().unique().indexed(),
    }),

    volumeRules: i.entity({
      minM2: i.number(), // metros cuadrados mínimos para aplicar descuento
      discountPct: i.number(), // porcentaje de descuento (ej: 5, 10)
      createdAt: i.number(),
    }),

    simulations: i.entity({
      sessionId: i.string().indexed(), // para tracking de sesión sin auth
      uploadedImage: i.string(), // URL de imagen subida
      resultImage: i.string(), // URL de imagen generada por IA
      widthM: i.number(),
      heightM: i.number(),
      areaM2: i.number(),
      quotedPrice: i.number(),
      email: i.string().indexed(), // captura de lead (opcional)
      convertedToCart: i.boolean(),
      status: i.string(), // "processing" | "completed" | "failed"
      createdAt: i.number(),
    }),

    users: i.entity({
      email: i.string().unique().indexed(),
      name: i.string(),
      provider: i.string(), // "email" | "google"
      role: i.string(), // "customer" | "admin"
      createdAt: i.number(),
    }),

    orders: i.entity({
      email: i.string().indexed(),
      customerName: i.string(),
      phone: i.string(),
      shippingAddress: i.json(), // { street, city, state, zip, colony, reference }
      status: i.string().indexed(), // "received" | "confirmed" | "preparing" | "shipped" | "delivered"
      trackingNumber: i.string(),
      internalNotes: i.string(),
      subtotal: i.number(),
      tax: i.number(),
      total: i.number(),
      stripePaymentId: i.string(),
      stripeSessionId: i.string(),
      createdAt: i.number(),
      updatedAt: i.number(),
    }),

    orderItems: i.entity({
      areaM2: i.number(),
      pricePerM2: i.number(),
      wasteFactor: i.number(),
      discount: i.number(), // porcentaje de descuento aplicado
      subtotal: i.number(),
      simulationId: i.string(), // referencia opcional a simulación
    }),

    cartItems: i.entity({
      areaM2: i.number(),
      simulationId: i.string(),
      createdAt: i.number(),
    }),

    quotes: i.entity({
      email: i.string().indexed(),
      name: i.string(),
      phone: i.string(),
      items: i.json(), // snapshot del carrito al momento de generar
      subtotal: i.number(),
      tax: i.number(),
      total: i.number(),
      pdfUrl: i.string(),
      createdAt: i.number(),
    }),
  },

  links: {
    productCategory: {
      forward: { on: "products", has: "one", label: "category" },
      reverse: { on: "categories", has: "many", label: "products" },
    },
    variantProduct: {
      forward: { on: "variants", has: "one", label: "product" },
      reverse: { on: "products", has: "many", label: "variants" },
    },
    volumeRuleProduct: {
      forward: { on: "volumeRules", has: "one", label: "product" },
      reverse: { on: "products", has: "many", label: "volumeRules" },
    },
    simulationProduct: {
      forward: { on: "simulations", has: "one", label: "product" },
      reverse: { on: "products", has: "many", label: "simulations" },
    },
    simulationVariant: {
      forward: { on: "simulations", has: "one", label: "variant" },
      reverse: { on: "variants", has: "many", label: "simulations" },
    },
    simulationUser: {
      forward: { on: "simulations", has: "one", label: "user" },
      reverse: { on: "users", has: "many", label: "simulations" },
    },
    orderUser: {
      forward: { on: "orders", has: "one", label: "user" },
      reverse: { on: "users", has: "many", label: "orders" },
    },
    orderItemOrder: {
      forward: { on: "orderItems", has: "one", label: "order" },
      reverse: { on: "orders", has: "many", label: "items" },
    },
    orderItemProduct: {
      forward: { on: "orderItems", has: "one", label: "product" },
      reverse: { on: "products", has: "many", label: "orderItems" },
    },
    orderItemVariant: {
      forward: { on: "orderItems", has: "one", label: "variant" },
      reverse: { on: "variants", has: "many", label: "orderItems" },
    },
    cartItemUser: {
      forward: { on: "cartItems", has: "one", label: "user" },
      reverse: { on: "users", has: "many", label: "cartItems" },
    },
    cartItemProduct: {
      forward: { on: "cartItems", has: "one", label: "product" },
      reverse: { on: "products", has: "many", label: "cartItems" },
    },
    cartItemVariant: {
      forward: { on: "cartItems", has: "one", label: "variant" },
      reverse: { on: "variants", has: "many", label: "cartItems" },
    },
    quoteUser: {
      forward: { on: "quotes", has: "one", label: "user" },
      reverse: { on: "users", has: "many", label: "quotes" },
    },
  },
});

type _AppSchema = typeof _schema;
interface AppSchema extends _AppSchema {}
const schema: AppSchema = _schema;
export type { AppSchema };
export default schema;
```

### 4.3 Reglas de Permisos (InstantDB)

```typescript
// instant.perms.ts

import type { InstantRules } from "@instantdb/react";

const rules = {
  categories: {
    allow: {
      view: "true", // público
      create: "auth.role == 'admin'",
      update: "auth.role == 'admin'",
      delete: "auth.role == 'admin'",
    },
  },
  products: {
    allow: {
      view: "true", // público (filtrar status=active en queries)
      create: "auth.role == 'admin'",
      update: "auth.role == 'admin'",
      delete: "auth.role == 'admin'",
    },
  },
  variants: {
    allow: {
      view: "true",
      create: "auth.role == 'admin'",
      update: "auth.role == 'admin'",
      delete: "auth.role == 'admin'",
    },
  },
  volumeRules: {
    allow: {
      view: "true", // necesario para cálculo de precios en cliente
      create: "auth.role == 'admin'",
      update: "auth.role == 'admin'",
      delete: "auth.role == 'admin'",
    },
  },
  simulations: {
    allow: {
      view: "auth.role == 'admin' || data.ref('user.id') == auth.id",
      create: "true", // cualquier usuario puede crear simulaciones
      update: "auth.role == 'admin'",
      delete: "false",
    },
  },
  orders: {
    allow: {
      view: "auth.role == 'admin' || data.ref('user.id') == auth.id",
      create: "true", // se crean desde el checkout
      update: "auth.role == 'admin'",
      delete: "false",
    },
  },
  orderItems: {
    allow: {
      view: "auth.role == 'admin' || data.ref('order.user.id') == auth.id",
      create: "true",
      update: "auth.role == 'admin'",
      delete: "false",
    },
  },
  cartItems: {
    allow: {
      view: "data.ref('user.id') == auth.id",
      create: "auth.id != null",
      update: "data.ref('user.id') == auth.id",
      delete: "data.ref('user.id') == auth.id",
    },
  },
  quotes: {
    allow: {
      view: "auth.role == 'admin' || data.ref('user.id') == auth.id",
      create: "true",
      update: "false",
      delete: "false",
    },
  },
  users: {
    allow: {
      view: "auth.role == 'admin' || data.id == auth.id",
      create: "false", // se crean mediante auth flow
      update: "data.id == auth.id",
      delete: "false",
    },
  },
} satisfies InstantRules;

export default rules;
```

---

## 5. STOREFRONT — ESPECIFICACIÓN FUNCIONAL

### 5.1 Mapa de Páginas


| Ruta                   | Página              | Rendering       | Descripción                                               |
| ---------------------- | ------------------- | --------------- | --------------------------------------------------------- |
| `/`                    | Home                | SSG + ISR       | Landing con hero, categorías destacadas, CTA al simulador |
| `/productos`           | Catálogo            | SSG + ISR       | Grid de productos con filtros por categoría               |
| `/productos/[slug]`    | Detalle de Producto | SSG + ISR       | Ficha completa del producto                               |
| `/simulador`           | Simulador IA        | CSR             | Flujo completo del simulador                              |
| `/carrito`             | Carrito             | CSR             | Resumen de items con edición                              |
| `/checkout`            | Checkout            | CSR (protegido) | Flujo de pago en 3 pasos                                  |
| `/checkout/exito`      | Confirmación        | CSR             | Confirmación post-pago exitoso                            |
| `/cuenta`              | Mi Cuenta           | CSR (protegido) | Dashboard del usuario                                     |
| `/cuenta/pedidos`      | Mis Pedidos         | CSR (protegido) | Historial de pedidos                                      |
| `/cuenta/simulaciones` | Mis Simulaciones    | CSR (protegido) | Galería de simulaciones guardadas                         |
| `/cuenta/cotizaciones` | Mis Cotizaciones    | CSR (protegido) | Historial de cotizaciones                                 |
| `/login`               | Login               | CSR             | Registro/Login                                            |
| `/politica-privacidad` | Privacidad          | SSG             | Aviso de privacidad (LFPDPPP)                             |
| `/terminos`            | Términos            | SSG             | Términos y condiciones                                    |


### 5.2 Página Home (`/`)

**Secciones:**

1. **Hero Section**
  - Imagen/video de fondo a pantalla completa (material instalado en espacio premium)
  - Headline: Tipografía Playfair Display, animada con Framer Motion (fade-up)
  - CTA principal: "Visualiza tu espacio con IA" → `/simulador`
  - CTA secundario: "Explorar catálogo" → `/productos`
2. **Categorías Destacadas**
  - Grid de 3 cards (Lambrín Acústico, Duela, SPC)
  - Imagen de fondo con overlay gradiente
  - Hover: scale(1.02) con transición spring
  - Click → `/productos?categoria=[slug]`
3. **Cómo Funciona (Simulador)**
  - 3 pasos visuales: Sube tu foto → Selecciona material → Visualiza el resultado
  - Animaciones de scroll reveal (Framer Motion `whileInView`)
  - CTA: "Pruébalo ahora" → `/simulador`
4. **Productos Destacados**
  - Carousel horizontal con 6-8 productos
  - Card de producto: imagen, nombre, precio desde $X/m²
  - Hover: aparece CTA "Ver producto"
5. **Social Proof / Confianza**
  - Logos de certificaciones / marcas de materiales
  - Estadísticas: "+500 proyectos simulados", "+200 materiales"
6. **Footer**
  - Links: Catálogo, Simulador, Contacto, Políticas
  - Redes sociales
  - Copyright

### 5.3 Catálogo de Productos (`/productos`)

**Layout:**

- Sidebar de filtros (desktop) / Bottom sheet de filtros (mobile)
- Grid de productos: 3 columnas desktop, 2 tablet, 1 mobile

**Filtros:**

- Categoría (Lambrín, Duela, SPC)
- Rango de precio (slider)
- Color (swatches visuales)
- Disponibilidad (en stock / todos)
- Ordenar por: Relevancia, Precio (asc/desc), Nombre, Más recientes

**Card de Producto:**

- Imagen principal con aspect-ratio 4:3
- Swatches de colores disponibles (máximo 5 visibles + "+N")
- Nombre del producto
- Precio: "Desde $X.XX /m²"
- Badge de estado: "Nuevo", "Más vendido", "Agotado"
- Hover: segunda imagen (si disponible) + botón "Vista rápida"

**Estado vacío:** Mensaje amigable + CTA para ver todo el catálogo.

### 5.4 Detalle de Producto (`/productos/[slug]`)

**Layout principal (desktop):** 2 columnas — galería izquierda, info derecha.

**Columna izquierda — Galería:**

- Imagen principal con zoom on hover (lens zoom)
- Thumbnails debajo (2-3 imágenes)
- Lightbox fullscreen al click
- Lazy loading con blur placeholder (LQIP)

**Columna derecha — Información:**

1. Breadcrumb: Home > Categoría > Producto
2. Nombre del producto (h1, Playfair Display)
3. Precio: "$X.XX /m²" (fuente destacada)
4. Selector de variante (color/textura/acabado):
  - Swatches visuales clickeables
  - Al seleccionar variante, la imagen principal cambia
5. Calculadora de m²:
  - Inputs: Ancho (m) × Alto/Largo (m)
  - Resultado: "X.XX m² — $X,XXX.XX MXN"
  - Incluye factor de desperdicio (mostrar desglose)
  - Descuento por volumen: "¡Ahorra X% en pedidos >50m²!"
6. Botones de acción:
  - "Agregar al carrito" (primary)
  - "Visualízalo en tu espacio" → `/simulador?producto=[slug]` (secondary, con icono de IA)
7. Indicador de stock: "En stock", "Quedan pocas unidades", "Agotado"

**Debajo del fold:**

- Tabs: Descripción | Ficha Técnica | Descuentos por volumen
- **Descripción:** Texto enriquecido del producto
- **Ficha Técnica:** Tabla con campos estructurados (material, dimensiones, coeficiente acústico, resistencia, certificaciones)
- **Descuentos por volumen:** Tabla con rangos de m² y % de descuento

### 5.5 Componentes UI Compartidos


| Componente            | Descripción                                                                         |
| --------------------- | ----------------------------------------------------------------------------------- |
| `<Header />`          | Logo, navegación, search (futuro), carrito con badge de cantidad, avatar de usuario |
| `<Footer />`          | Links, redes, copyright                                                             |
| `<ProductCard />`     | Card reutilizable para grids y carousels                                            |
| `<PriceCalculator />` | Calculadora de m² con factor de desperdicio y descuentos                            |
| `<VariantSelector />` | Swatches de color/textura/acabado                                                   |
| `<ImageGallery />`    | Galería con zoom, thumbnails y lightbox                                             |
| `<SimulatorCTA />`    | Botón/banner para ir al simulador con el producto preseleccionado                   |
| `<LoadingSkeleton />` | Skeletons para cada tipo de contenido                                               |
| `<EmptyState />`      | Estado vacío reutilizable                                                           |
| `<Badge />`           | Badges de estado (stock, nuevo, etc.)                                               |


### 5.6 Sistema de Diseño

**Tipografía:**

- Headlines: `Playfair Display` (serif) — elegancia, premium
- Body/UI: `Inter` (sans-serif) — legibilidad, modernidad
- Escalas: text-xs a text-6xl (Tailwind defaults)

**Paleta de Color:**

```
Modo Claro:
  --background:     #FAFAF8  (warm white)
  --foreground:     #1A1A1A  (near black)
  --primary:        #8B7355  (warm bronze)
  --primary-hover:  #7A6349
  --secondary:      #D4C5B2  (warm sand)
  --accent:         #C4956A  (copper)
  --muted:          #F0EDE8  (light warm gray)
  --border:         #E5E0D8
  --destructive:    #DC2626
  --success:        #16A34A

Modo Oscuro:
  --background:     #141413
  --foreground:     #F5F5F0
  --primary:        #C4956A  (copper)
  --primary-hover:  #D4A57A
  --secondary:      #3D3830
  --accent:         #8B7355
  --muted:          #262522
  --border:         #3D3830
```

**Espaciado:** Sistema de 4px base (Tailwind).

**Bordes:** `rounded-lg` (8px) para cards, `rounded-xl` (12px) para modales, `rounded-full` para avatares y badges.

**Sombras:** Mínimas, sutiles. Usar elevación con bordes y fondos antes que sombras.

**Animaciones (Framer Motion):**

- Fade-up en scroll: `initial={{ opacity: 0, y: 20 }}` → `animate={{ opacity: 1, y: 0 }}`
- Spring physics para hover: `transition={{ type: "spring", stiffness: 300, damping: 20 }}`
- Stagger children: 50ms entre elementos de listas/grids
- Page transitions: fade de 200ms

---

## 6. SIMULADOR IA — ESPECIFICACIÓN TÉCNICA

### 6.1 Flujo Completo

```
┌─────────────────────────────────────────────────────────┐
│                  FLUJO DEL SIMULADOR                     │
│                                                          │
│  ┌─────────┐   ┌──────────┐   ┌────────────┐           │
│  │  PASO 1  │──▶│  PASO 2   │──▶│   PASO 3   │          │
│  │ Producto │   │   Foto    │   │  Medidas   │          │
│  └─────────┘   └──────────┘   └─────┬──────┘          │
│                                       │                  │
│                                       ▼                  │
│                              ┌────────────────┐         │
│                              │ PROCESAMIENTO  │         │
│                              │  (Nano Banana) │         │
│                              └───────┬────────┘         │
│                                       │                  │
│                          ┌────────────┴──────────┐      │
│                          ▼                       ▼      │
│                   ┌────────────┐         ┌──────────┐   │
│                   │  RESULTADO │         │  ERROR   │   │
│                   │ + Cotizac. │         │ Fallback │   │
│                   └─────┬──────┘         └──────────┘   │
│                         │                                │
│              ┌──────────┼──────────┐                    │
│              ▼          ▼          ▼                    │
│        ┌──────────┐ ┌────────┐ ┌──────────┐           │
│        │ Agregar  │ │Contacto│ │  Nueva   │           │
│        │ Carrito  │ │ Asesor │ │ Simulac. │           │
│        └──────────┘ └────────┘ └──────────┘           │
└─────────────────────────────────────────────────────────┘
```

### 6.2 Paso 1 — Selección de Producto

- Si el usuario viene de una página de producto (`?producto=[slug]`), preseleccionar ese producto.
- Si accede directamente, mostrar selector de producto:
  - Grid compacto de productos con imagen, nombre y precio/m²
  - Filtro por categoría
  - Al seleccionar, mostrar variantes disponibles
- Almacenar selección en estado del simulador.

### 6.3 Paso 2 — Subida de Foto

**Upload de imagen:**

- Drag & drop zone con `react-dropzone`
- También permitir click para seleccionar archivo
- En mobile: opción de cámara nativa (`capture="environment"`)
- Formatos aceptados: JPEG, PNG, WebP
- Tamaño máximo: 10MB (pre-compresión)

**Procesamiento client-side (antes del envío):**

- Compresión con `browser-image-compression`:
  - `maxSizeMB: 2`
  - `maxWidthOrHeight: 2048`
  - `useWebWorker: true`
- Validación de dimensiones mínimas: 800 × 600px
- Preview de la imagen subida con opción de cambiar
- Mostrar tamaño original vs. comprimido

### 6.4 Paso 3 — Ingreso de Medidas

**Inputs:**

- Tipo de superficie: Pared (ancho × alto) | Piso (largo × ancho)
- Campos numéricos: largo/ancho (m) y alto/ancho (m) — con step de 0.01
- Cálculo reactivo de m² totales
- Validación: mínimo 0.5m², máximo 500m²

### 6.5 Procesamiento — Integración con Nano Banana

**Arquitectura: Síncrona con timeout.**

**Flujo técnico:**

1. Cliente envía datos a `/api/simulator` (Server Action / API Route)
2. El servidor:
  a. Verifica límite freemium (3 gratis / sesión, +5 con email)
   b. Sube imagen del usuario a Vercel Blob (para persistencia)
   c. Envía request a Nano Banana API con imagen + producto
   d. Espera respuesta (timeout: 15s)
   e. Si éxito: sube imagen resultado a Vercel Blob, calcula cotización
   f. Si timeout/error: devuelve estado de error con opciones de retry
   g. Guarda registro completo en InstantDB (simulations)
3. Cliente recibe resultado y muestra vista de resultado

**Request a Nano Banana (ejemplo):**

```typescript
// lib/nano-banana.ts

interface SimulationRequest {
  image: Buffer;           // imagen del espacio del usuario
  productImage: string;    // URL de imagen del material/producto
  productName: string;     // nombre del producto para contexto
  surfaceType: "wall" | "floor";
}

interface SimulationResponse {
  resultImage: Buffer;     // imagen generada
  processingTime: number;  // ms
}

async function generateSimulation(req: SimulationRequest): Promise<SimulationResponse> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);

  try {
    const formData = new FormData();
    formData.append("image", new Blob([req.image]));
    formData.append("product_image", req.productImage);
    formData.append("product_name", req.productName);
    formData.append("surface_type", req.surfaceType);

    const response = await fetch(process.env.NANO_BANANA_API_URL!, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${process.env.NANO_BANANA_API_KEY}`,
      },
      body: formData,
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new Error(`Nano Banana API error: ${response.status}`);
    }

    const resultImage = Buffer.from(await response.arrayBuffer());
    return { resultImage, processingTime: Date.now() };
  } finally {
    clearTimeout(timeout);
  }
}
```

**Nota:** La estructura exacta del request depende de la documentación del API de Nano Banana. El esquema anterior es una referencia que se ajustará al recibir la documentación.

### 6.6 Cálculo de Cotización

```typescript
// lib/pricing.ts

interface QuoteCalculation {
  areaM2: number;
  pricePerM2: number;
  wasteFactor: number;
  volumeDiscount: number;    // porcentaje
  subtotalBeforeWaste: number;
  wasteAmount: number;
  discountAmount: number;
  subtotal: number;
  tax: number;              // IVA 16%
  total: number;
}

function calculateQuote(
  areaM2: number,
  basePricePerM2: number,
  variantPriceModifier: number,
  wasteFactor: number,        // ej: 0.10 para 10%
  volumeRules: { minM2: number; discountPct: number }[]
): QuoteCalculation {
  const pricePerM2 = basePricePerM2 + variantPriceModifier;
  const effectiveArea = areaM2 * (1 + wasteFactor);
  const subtotalBeforeDiscount = effectiveArea * pricePerM2;

  // Encontrar regla de descuento aplicable (la mayor que aplique)
  const applicableRule = volumeRules
    .filter(r => areaM2 >= r.minM2)
    .sort((a, b) => b.minM2 - a.minM2)[0];

  const volumeDiscount = applicableRule?.discountPct ?? 0;
  const discountAmount = subtotalBeforeDiscount * (volumeDiscount / 100);
  const subtotal = subtotalBeforeDiscount - discountAmount;
  const tax = subtotal * 0.16; // IVA México
  const total = subtotal + tax;

  return {
    areaM2,
    pricePerM2,
    wasteFactor,
    volumeDiscount,
    subtotalBeforeWaste: areaM2 * pricePerM2,
    wasteAmount: (effectiveArea - areaM2) * pricePerM2,
    discountAmount,
    subtotal,
    tax,
    total,
  };
}
```

### 6.7 Vista de Resultado

**Layout:**

- Comparación lado a lado (desktop) / antes-después swipe (mobile):
  - Izquierda: foto original del usuario
  - Derecha: foto con material aplicado (generada por IA)
- Desglose de cotización debajo:
  - Producto y variante seleccionados
  - Área: X.XX m²
  - Precio por m²: $X.XX
  - Desperdicio (X%): +$X.XX
  - Descuento por volumen (X%): -$X.XX (si aplica)
  - Subtotal: $X,XXX.XX
  - IVA (16%): $X,XXX.XX
  - **Total: $X,XXX.XX MXN**

**CTAs:**

- "Agregar al carrito" (primary, full-width)
- "Solicitar contacto con asesor" (secondary) — botón para iniciar conversación por WhatsApp
- "Nueva simulación" (tertiary)
- "Descargar cotización PDF" (icon button) — solicita correo electronico para descargar

### 6.8 Límite Freemium

**Lógica:**

```
Sesión sin email:    máximo 3 simulaciones (tracking por cookie/sessionId)
Sesión con email:    máximo 8 simulaciones (3 + 5 desbloqueadas)
```

**Implementación:**

- Tracking por `sessionId` (cookie httpOnly generada en primer visita)
- Contador almacenado en InstantDB (query por sessionId)
- Al alcanzar el límite de 3:
  - Modal: "¡Desbloquea 5 simulaciones más!"
  - Input de email con validación
  - Checkbox de aceptación de privacidad
  - Al proporcionar email → guardar en simulations.email → desbloquear 5 más
- Al alcanzar el límite de 8:
  - Mensaje: "¿Necesitas más simulaciones? Contacta a un asesor"
  - CTA: WhatsApp / formulario de contacto

### 6.9 Estados del Simulador (UI)


| Estado            | UI                                                                                                                                                            |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Idle**          | Formulario del paso actual                                                                                                                                    |
| **Uploading**     | Progress bar + "Subiendo imagen..."                                                                                                                           |
| **Processing**    | Animación visual premium + mensajes contextuales rotativos ("Analizando tu espacio...", "Aplicando material...", "Generando cotización...") — cambiar cada 4s |
| **Success**       | Vista de resultado (sección 6.7)                                                                                                                              |
| **Error**         | Mensaje amigable + botón "Reintentar" + opción "Notificarme por correo cuando esté listo"                                                                     |
| **Limit Reached** | Modal de captura de email (sección 6.8)                                                                                                                       |


---

## 7. CARRITO Y CHECKOUT — ESPECIFICACIÓN TÉCNICA

### 7.1 Carrito

**Persistencia dual:**

```typescript
// hooks/useCart.ts

// Usuario NO autenticado:
//   → localStorage con key "cart"
//   → Estructura: CartItem[]
//   → Al autenticarse: merge local → InstantDB, limpiar localStorage

// Usuario autenticado:
//   → InstantDB (entidad cartItems)
//   → Reactivo en tiempo real (sync cross-device)
```

**Estructura de un CartItem:**

```typescript
interface CartItem {
  id: string;                 // ID único del item
  productId: string;
  productName: string;
  productImage: string;
  variantId?: string;
  variantName?: string;
  areaM2: number;
  pricePerM2: number;
  wasteFactor: number;
  volumeDiscount: number;
  subtotal: number;
  simulationId?: string;      // si viene del simulador
  simulationImage?: string;   // thumbnail de la simulación
}
```

**Vista del carrito (`/carrito`):**

- Lista de items con:
  - Thumbnail del producto (o de la simulación si aplica)
  - Nombre del producto + variante
  - Área (m²) — editable inline
  - Precio por m²
  - Descuento aplicado (si aplica)
  - Subtotal del item
  - Botón eliminar
- Resumen lateral (desktop) / inferior sticky (mobile):
  - Subtotal
  - IVA (16%)
  - Total
  - "Proceder al checkout" (primary)
  - "Descargar cotización PDF" (secondary) — captura de lead
- Estado vacío: Ilustración + "Tu carrito está vacío" + CTA al catálogo

### 7.2 Checkout — Flujo de 3 Pasos

**Paso 1: Información de contacto y envío**

- Formulario con validación Zod:
  - Nombre completo *
  - Email *
  - Teléfono *
  - Dirección de envío:
    - Calle y número *
    - Colonia *
    - Ciudad *
    - Estado * (select con estados de México)
    - Código Postal *
    - Referencias de entrega
- Si está autenticado, precargar datos del perfil

**Paso 2: Revisión del pedido**

- Resumen visual de todos los items
- Desglose de precios (subtotal, IVA, total)
- Información de envío capturada en paso 1
- Opción de editar (volver al paso anterior)
- Nota: "El envío se cotiza por separado. Un asesor te contactará para confirmar el costo de envío."

**Paso 3: Pago (Stripe Checkout)**

- Redirect a Stripe Checkout Session (hosted page)
- Configuración de Stripe:
  - `mode: "payment"`
  - `currency: "mxn"`
  - `success_url: "/checkout/exito?session_id={CHECKOUT_SESSION_ID}"`
  - `cancel_url: "/carrito"`
  - Line items mapeados desde el carrito

**Página de éxito (`/checkout/exito`):**

- Animación de confetti (Framer Motion)
- "¡Pedido confirmado!"
- Número de pedido
- Resumen del pedido
- "Un asesor te contactará para coordinar el envío"
- CTA: "Ver mis pedidos" / "Seguir comprando"

### 7.3 Integración Stripe

**Server-side (API Route):**

```typescript
// app/api/checkout/route.ts

import Stripe from "stripe";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);

export async function POST(req: Request) {
  const { items, customerInfo } = await req.json();

  // Validar items contra precios reales en InstantDB
  // (nunca confiar en precios enviados por el cliente)

  const session = await stripe.checkout.sessions.create({
    payment_method_types: ["card"],
    mode: "payment",
    currency: "mxn",
    customer_email: customerInfo.email,
    line_items: items.map((item) => ({
      price_data: {
        currency: "mxn",
        product_data: {
          name: `${item.productName}${item.variantName ? ` - ${item.variantName}` : ""}`,
          description: `${item.areaM2} m² (incluye ${(item.wasteFactor * 100).toFixed(0)}% desperdicio)`,
          images: [item.productImage],
        },
        unit_amount: Math.round(item.subtotal * 100), // Stripe usa centavos
      },
      quantity: 1,
    })),
    metadata: {
      orderId: "pending", // se actualiza post-creación
    },
    success_url: `${process.env.NEXT_PUBLIC_BASE_URL}/checkout/exito?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${process.env.NEXT_PUBLIC_BASE_URL}/carrito`,
  });

  // Crear orden en InstantDB con status "received"
  // Guardar stripeSessionId en la orden

  return Response.json({ url: session.url });
}
```

**Webhook de Stripe:**

```typescript
// app/api/webhooks/stripe/route.ts

export async function POST(req: Request) {
  const body = await req.text();
  const sig = req.headers.get("stripe-signature")!;

  const event = stripe.webhooks.constructEvent(
    body,
    sig,
    process.env.STRIPE_WEBHOOK_SECRET!
  );

  switch (event.type) {
    case "checkout.session.completed":
      // Actualizar orden en InstantDB: status → "confirmed"
      // Actualizar stripePaymentId
      // Enviar tracking events (Meta Pixel CAPI, Google)
      // Trigger n8n webhook para notificaciones
      break;

    case "checkout.session.expired":
      // Marcar orden como "cancelled"
      break;
  }

  return new Response("OK", { status: 200 });
}
```

### 7.4 Generación de Cotización PDF

**Trigger:** Botón "Descargar cotización PDF" en carrito o resultado del simulador.

**Si el usuario NO está autenticado:** Solicitar nombre, email y teléfono antes de generar (captura de lead).

**Contenido del PDF:**

- Logo de la empresa
- Fecha de emisión
- Datos del cliente (nombre, email, teléfono)
- Tabla de productos:
  - Producto, variante, m², precio/m², desperdicio, descuento, subtotal
- Subtotal, IVA, Total
- Nota: "Cotización válida por 15 días"
- Nota: "El envío se cotiza por separado"
- Datos de contacto de la empresa

**Implementación:** `@react-pdf/renderer` con generación server-side vía API Route. El PDF se almacena en Vercel Blob y se devuelve la URL.

---

## 8. COMMAND CENTER (ADMIN) — ESPECIFICACIÓN FUNCIONAL

### 8.1 Layout General

```
┌──────────────────────────────────────────────────────┐
│  ┌─────────┐  Command Center              [🌓] [👤] │
│  │         │                                          │
│  │ SIDEBAR │  ┌──────────────────────────────────┐   │
│  │         │  │                                    │   │
│  │ 📦 Prod │  │         CONTENT AREA              │   │
│  │ 🧠 Simul│  │                                    │   │
│  │ 📋 Pedid│  │                                    │   │
│  │ 📊 Leads│  │                                    │   │
│  │ ⬇️ Export│  │                                    │   │
│  │         │  │                                    │   │
│  │         │  └──────────────────────────────────┘   │
│  └─────────┘                                          │
└──────────────────────────────────────────────────────┘
```

**Sidebar:**

- Colapsable (icono hamburger en móvil/tablet)
- Items:
  - Dashboard (contadores rápidos)
  - Productos (CRUD)
  - Simulaciones / Leads
  - Pedidos
  - Exportar Datos

**Header:**

- Nombre "Command Center"
- Toggle modo claro/oscuro
- Avatar + menú de usuario (cerrar sesión)

### 8.2 Rutas del Admin


| Ruta                     | Página               | Descripción                                        |
| ------------------------ | -------------------- | -------------------------------------------------- |
| `/admin`                 | Dashboard            | Contadores: simulaciones, leads, pedidos, ingresos |
| `/admin/productos`       | Lista de Productos   | Tabla con búsqueda, filtros, estado                |
| `/admin/productos/nuevo` | Crear Producto       | Formulario completo                                |
| `/admin/productos/[id]`  | Editar Producto      | Formulario con datos precargados                   |
| `/admin/simulaciones`    | Leads / Simulaciones | Tabla con filtros y métricas                       |
| `/admin/pedidos`         | Lista de Pedidos     | Tabla con filtros y estados                        |
| `/admin/pedidos/[id]`    | Detalle de Pedido    | Vista completa + gestión de estado                 |
| `/admin/exportar`        | Exportación de Datos | Botones de export CSV                              |


### 8.3 Dashboard (`/admin`)

**Contadores (cards en grid):**


| Métrica                                 | Cálculo                                                               |
| --------------------------------------- | --------------------------------------------------------------------- |
| Total Simulaciones (hoy / semana / mes) | `COUNT(simulations)` con filtro de fecha                              |
| Leads Capturados                        | `COUNT(simulations WHERE email IS NOT NULL)`                          |
| Tasa de Conversión Simulador → Carrito  | `COUNT(simulations WHERE convertedToCart) / COUNT(simulations) * 100` |
| Pedidos (hoy / semana / mes)            | `COUNT(orders)` con filtro de fecha                                   |
| Ingresos Totales (mes)                  | `SUM(orders.total WHERE status != 'cancelled')`                       |


**Cada card:** Valor numérico grande + label + mini indicador de tendencia (si hay datos anteriores).

### 8.4 Gestión de Productos (`/admin/productos`)

**Vista de lista:**

- Tabla con columnas: Imagen, Nombre, SKU, Categoría, Precio base, Stock, Estado, Acciones
- Búsqueda por nombre/SKU
- Filtros: categoría, estado (borrador/activo/pausado), stock
- Acciones por fila: Editar, Cambiar estado, Duplicar
- Botón "Nuevo producto" (esquina superior derecha)
- Skeleton loading mientras carga

**Formulario de creación/edición:**

Organizado en secciones colapsables:

1. **Información básica:**
  - Nombre * (text input)
  - Slug * (auto-generado desde nombre, editable)
  - Categoría * (select)
  - Descripción (textarea / rich text básico)
  - Estado (select: borrador, activo, pausado)
2. **Imágenes:**
  - Drag & drop zone para subir imágenes (2-3 máximo)
  - Reordenar con drag
  - Preview con opción de eliminar
  - Upload a Vercel Blob
3. **Precios:**
  - Precio base por m² * (number input, MXN)
  - Factor de desperdicio * (number input, ej: 10 para 10%)
4. **Descuentos por volumen:**
  - Tabla dinámica (agregar/eliminar filas):
    - Mínimo m² | % Descuento
  - Ej: 50m² → 5%, 100m² → 10%, 200m² → 15%
5. **Variantes:**
  - Lista de variantes (agregar/editar/eliminar):
    - Nombre, Color, Textura, Acabado
    - Imagen de la variante
    - Modificador de precio (+ o - respecto al precio base)
    - SKU *
    - Stock
6. **Ficha técnica:**
  - Campos estructurados:
    - Material (text)
    - Dimensiones (text)
    - Coeficiente acústico (text)
    - Resistencia (text)
    - Certificaciones (text)
7. **Inventario:**
  - Stock total (number)
  - Umbral de stock bajo (number, default: 10)

**Validación:** Zod schema en cliente y servidor. Errores inline en cada campo.

### 8.5 Simulaciones / Leads (`/admin/simulaciones`)

**Vista de tabla:**


| Columna      | Tipo                 |
| ------------ | -------------------- |
| Fecha/hora   | datetime             |
| Email        | string (o "Anónimo") |
| Producto     | string + link        |
| Foto subida  | thumbnail clickeable |
| Medidas (m²) | number               |
| Cotización   | currency (MXN)       |
| Convertido   | badge (Sí/No)        |
| Resultado IA | thumbnail clickeable |


**Filtros:**

- Rango de fechas (date picker)
- Producto (select)
- Estado de conversión (Todos / Convertidos / No convertidos)
- Solo con email (toggle)

**Métricas superiores (en cards):**

- Total simulaciones (filtradas)
- Total con email (leads)
- Tasa de conversión
- Cotización promedio

**Acciones:**

- Click en fila → modal con detalle completo (fotos a tamaño grande, datos completos)
- Exportar a CSV (respeta filtros activos)

### 8.6 Gestión de Pedidos (`/admin/pedidos`)

**Vista de lista:**


| Columna  | Tipo            |
| -------- | --------------- |
| # Pedido | string          |
| Fecha    | datetime        |
| Cliente  | nombre + email  |
| Items    | conteo          |
| Total    | currency (MXN)  |
| Estado   | badge con color |
| Acciones | botones         |


**Filtros:**

- Estado (Recibido, Confirmado, En preparación, Enviado, Entregado)
- Rango de fechas
- Búsqueda por cliente/email/# pedido

**Colores de estado:**

- Recibido: `yellow`
- Confirmado: `blue`
- En preparación: `orange`
- Enviado: `purple`
- Entregado: `green`

**Detalle de pedido (`/admin/pedidos/[id]`):**

Layout en 2 columnas:

**Columna izquierda:**

- Información del cliente (nombre, email, teléfono)
- Dirección de envío completa
- Lista de items del pedido (producto, variante, m², precio, subtotal)
- Desglose: subtotal, IVA, total

**Columna derecha:**

- **Estado actual** con timeline visual (stepper vertical)
- **Cambiar estado:** botón para avanzar al siguiente estado
- **Número de guía:** input para ingresar número de tracking
- **Notas internas:** textarea para comunicación del equipo
- **Datos de pago:** referencia de Stripe

### 8.7 Exportación de Datos (`/admin/exportar`)

**Tres secciones:**

1. **Exportar Leads / Simulaciones:**
  - Filtros: rango de fechas, producto, estado
  - Botón "Descargar CSV"
  - Columnas: fecha, email, producto, variante, m², cotización, convertido
2. **Exportar Pedidos:**
  - Filtros: rango de fechas, estado
  - Botón "Descargar CSV"
  - Columnas: # pedido, fecha, cliente, email, total, estado, # guía
3. **Exportar Productos:**
  - Sin filtros (exporta todo)
  - Botón "Descargar CSV"
  - Columnas: nombre, SKU, categoría, precio base, stock, estado

**Implementación:** Generación CSV en el servidor (API Route) con streaming para datasets grandes.

---

## 9. AUTENTICACIÓN Y AUTORIZACIÓN

### 9.1 Estrategia

**Proveedor:** Autenticación nativa de InstantDB + Google OAuth.

**Justificación:** InstantDB ofrece autenticación integrada con soporte para email/password y proveedores OAuth, lo que elimina la necesidad de un servicio externo y simplifica la integración con las reglas de permisos de la base de datos.

### 9.2 Flujos de Autenticación

**Registro con email:**

1. Usuario ingresa email + contraseña (mínimo 8 caracteres)
2. InstantDB crea la cuenta
3. Se crea el documento `users` con `role: "customer"`
4. Redirect a la página de origen o home

**Login con email:**

1. Usuario ingresa credenciales
2. InstantDB valida y devuelve token
3. Redirect a la página de origen

**Login con Google:**

1. Click en "Continuar con Google"
2. Flujo OAuth de InstantDB
3. Si es nuevo usuario, crear documento `users`
4. Redirect a la página de origen

**Protección de rutas:**

```typescript
// middleware.ts — o verificación en layout

// Rutas protegidas para usuarios autenticados:
//   /cuenta/*
//   /checkout

// Rutas protegidas para admin:
//   /admin/*

// Verificación: comprobar token de InstantDB
// Admin: verificar role == "admin" en el documento users
```

### 9.3 Asignación de Rol Admin

Para el MVP, el primer usuario administrador se configura manualmente:

1. Crear cuenta normal (email/password o Google)
2. Actualizar el campo `role` a `"admin"` directamente en InstantDB dashboard
3. Este usuario tendrá acceso a `/admin/*`

No hay flujo de crear admins desde la UI en el MVP.

---

## 10. TRACKING Y ANALYTICS

### 10.1 Meta Pixel

**Implementación:** Script en `<head>` via `next/script` con strategy `afterInteractive`.

**Eventos:**


| Evento                   | Trigger               | Datos                                     |
| ------------------------ | --------------------- | ----------------------------------------- |
| `PageView`               | Cada navegación       | URL                                       |
| `ViewContent`            | Vista de producto     | product_id, product_name, value, currency |
| `AddToCart`              | Agregar al carrito    | product_id, value, currency, quantity     |
| `InitiateCheckout`       | Inicio de checkout    | value, currency, num_items                |
| `Purchase`               | Pago exitoso          | value, currency, order_id                 |
| `SimulatorUsed` (custom) | Simulación completada | product_id, area_m2, quoted_value         |


### 10.2 Google Tag (gtag.js)

**Implementación:** Script de Google Tag via `next/script`.

**Eventos:** Los mismos que Meta Pixel, mapeados al formato de Google:


| Meta Event       | Google Event              |
| ---------------- | ------------------------- |
| ViewContent      | `view_item`               |
| AddToCart        | `add_to_cart`             |
| InitiateCheckout | `begin_checkout`          |
| Purchase         | `purchase`                |
| SimulatorUsed    | `simulator_used` (custom) |


### 10.3 Integración n8n

**Trigger:** Webhook HTTP POST desde el servidor en eventos clave.

**Eventos a enviar:**

- Nuevo pedido confirmado
- Nueva simulación completada (con email)
- Lead capturado (email del simulador)

**Payload de ejemplo:**

```json
{
  "event": "order_confirmed",
  "data": {
    "orderId": "...",
    "email": "...",
    "total": 12500.00,
    "currency": "MXN",
    "items": [...]
  },
  "timestamp": "2026-02-17T12:00:00Z"
}
```

### 10.4 Utilidad de Tracking

```typescript
// lib/tracking.ts

export function trackEvent(
  eventName: string,
  params: Record<string, unknown>
) {
  // Meta Pixel
  if (typeof window !== "undefined" && window.fbq) {
    if (["PageView", "ViewContent", "AddToCart", "InitiateCheckout", "Purchase"].includes(eventName)) {
      window.fbq("track", eventName, params);
    } else {
      window.fbq("trackCustom", eventName, params);
    }
  }

  // Google Tag
  if (typeof window !== "undefined" && window.gtag) {
    const googleEventMap: Record<string, string> = {
      ViewContent: "view_item",
      AddToCart: "add_to_cart",
      InitiateCheckout: "begin_checkout",
      Purchase: "purchase",
    };
    const googleEvent = googleEventMap[eventName] || eventName.toLowerCase();
    window.gtag("event", googleEvent, params);
  }
}

// Server-side: n8n webhook
export async function triggerN8nWebhook(
  event: string,
  data: Record<string, unknown>
) {
  if (!process.env.N8N_WEBHOOK_URL) return;

  await fetch(process.env.N8N_WEBHOOK_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ event, data, timestamp: new Date().toISOString() }),
  });
}
```

---

## 11. ESTRUCTURA DEL PROYECTO

```
paneles-mx/
├── app/
│   ├── (storefront)/                  # Grupo de rutas público
│   │   ├── layout.tsx                 # Layout del storefront (header + footer)
│   │   ├── page.tsx                   # Home
│   │   ├── productos/
│   │   │   ├── page.tsx               # Catálogo
│   │   │   └── [slug]/
│   │   │       └── page.tsx           # Detalle de producto
│   │   ├── simulador/
│   │   │   └── page.tsx               # Simulador IA
│   │   ├── carrito/
│   │   │   └── page.tsx               # Carrito
│   │   ├── checkout/
│   │   │   ├── page.tsx               # Flujo de checkout
│   │   │   └── exito/
│   │   │       └── page.tsx           # Confirmación
│   │   ├── cuenta/
│   │   │   ├── layout.tsx             # Layout de cuenta (sidebar)
│   │   │   ├── page.tsx               # Dashboard de cuenta
│   │   │   ├── pedidos/
│   │   │   │   └── page.tsx           # Historial de pedidos
│   │   │   ├── simulaciones/
│   │   │   │   └── page.tsx           # Galería de simulaciones
│   │   │   └── cotizaciones/
│   │   │       └── page.tsx           # Cotizaciones
│   │   ├── login/
│   │   │   └── page.tsx               # Login / Registro
│   │   ├── politica-privacidad/
│   │   │   └── page.tsx               # Aviso de privacidad
│   │   └── terminos/
│   │       └── page.tsx               # Términos
│   │
│   ├── admin/                         # Panel de administración
│   │   ├── layout.tsx                 # Layout admin (sidebar + header)
│   │   ├── page.tsx                   # Dashboard
│   │   ├── productos/
│   │   │   ├── page.tsx               # Lista
│   │   │   ├── nuevo/
│   │   │   │   └── page.tsx           # Crear producto
│   │   │   └── [id]/
│   │   │       └── page.tsx           # Editar producto
│   │   ├── simulaciones/
│   │   │   └── page.tsx               # Leads / Simulaciones
│   │   ├── pedidos/
│   │   │   ├── page.tsx               # Lista de pedidos
│   │   │   └── [id]/
│   │   │       └── page.tsx           # Detalle
│   │   └── exportar/
│   │       └── page.tsx               # Exportación
│   │
│   ├── api/
│   │   ├── simulator/
│   │   │   └── route.ts               # Endpoint del simulador
│   │   ├── checkout/
│   │   │   └── route.ts               # Crear sesión Stripe
│   │   ├── quotes/
│   │   │   └── route.ts               # Generar cotización PDF
│   │   ├── upload/
│   │   │   └── route.ts               # Upload de imágenes
│   │   ├── export/
│   │   │   └── route.ts               # Export CSV
│   │   └── webhooks/
│   │       └── stripe/
│   │           └── route.ts           # Webhook de Stripe
│   │
│   ├── layout.tsx                     # Root layout
│   ├── globals.css                    # Estilos globales + Tailwind
│   └── not-found.tsx                  # 404
│
├── components/
│   ├── ui/                            # shadcn/ui components
│   │   ├── button.tsx
│   │   ├── card.tsx
│   │   ├── input.tsx
│   │   ├── select.tsx
│   │   ├── dialog.tsx
│   │   ├── table.tsx
│   │   ├── badge.tsx
│   │   ├── skeleton.tsx
│   │   ├── tabs.tsx
│   │   ├── dropdown-menu.tsx
│   │   └── ...
│   │
│   ├── storefront/                    # Componentes del storefront
│   │   ├── header.tsx
│   │   ├── footer.tsx
│   │   ├── hero-section.tsx
│   │   ├── product-card.tsx
│   │   ├── product-gallery.tsx
│   │   ├── variant-selector.tsx
│   │   ├── price-calculator.tsx
│   │   ├── simulator/
│   │   │   ├── simulator-wizard.tsx   # Componente principal (wizard)
│   │   │   ├── step-product.tsx
│   │   │   ├── step-upload.tsx
│   │   │   ├── step-dimensions.tsx
│   │   │   ├── processing-view.tsx
│   │   │   ├── result-view.tsx
│   │   │   └── lead-capture-modal.tsx
│   │   ├── cart/
│   │   │   ├── cart-sheet.tsx         # Slide-over del carrito
│   │   │   ├── cart-item.tsx
│   │   │   └── cart-summary.tsx
│   │   └── checkout/
│   │       ├── checkout-wizard.tsx
│   │       ├── step-info.tsx
│   │       ├── step-review.tsx
│   │       └── step-payment.tsx
│   │
│   └── admin/                         # Componentes del admin
│       ├── sidebar.tsx
│       ├── admin-header.tsx
│       ├── stats-card.tsx
│       ├── data-table.tsx             # Tabla reutilizable con filtros
│       ├── product-form.tsx
│       ├── order-timeline.tsx
│       └── csv-export-button.tsx
│
├── lib/
│   ├── instant.ts                     # Configuración InstantDB client
│   ├── instant-admin.ts               # InstantDB admin client (server)
│   ├── nano-banana.ts                 # Cliente API de Nano Banana
│   ├── stripe.ts                      # Configuración Stripe
│   ├── pricing.ts                     # Lógica de cálculo de precios
│   ├── tracking.ts                    # Meta Pixel + gtag utilities
│   ├── pdf.ts                         # Generación de PDFs
│   ├── csv.ts                         # Generación de CSV
│   ├── upload.ts                      # Utilidades de upload (Vercel Blob)
│   ├── validations.ts                 # Schemas Zod compartidos
│   └── utils.ts                       # Utilidades generales (cn, formatCurrency, etc.)
│
├── hooks/
│   ├── useCart.ts                     # Lógica del carrito (dual storage)
│   ├── useSimulator.ts               # Estado del simulador
│   ├── useFreemiumLimit.ts           # Control de límite freemium
│   └── usePricing.ts                 # Cálculo de precios reactivo
│
├── providers/
│   ├── instant-provider.tsx           # Provider de InstantDB
│   ├── theme-provider.tsx             # next-themes provider
│   ├── cart-provider.tsx              # Context del carrito
│   └── tracking-provider.tsx          # Inicialización de tracking
│
├── instant.schema.ts                  # Schema de InstantDB
├── instant.perms.ts                   # Reglas de permisos
├── middleware.ts                      # Middleware de Next.js (auth, redirects)
├── tailwind.config.ts                 # Configuración de Tailwind
├── next.config.ts                     # Configuración de Next.js
├── package.json
├── tsconfig.json
├── .env.local                         # Variables de entorno (NO commitear)
├── .env.example                       # Template de variables de entorno
└── README.md
```

---

## 12. API ENDPOINTS

### 12.1 Endpoints Públicos


| Método | Ruta                   | Descripción                     | Auth                       |
| ------ | ---------------------- | ------------------------------- | -------------------------- |
| POST   | `/api/simulator`       | Ejecutar simulación IA          | No (rate limit por sesión) |
| POST   | `/api/upload`          | Subir imagen (usuario)          | No (rate limit)            |
| POST   | `/api/checkout`        | Crear sesión de Stripe Checkout | No*                        |
| POST   | `/api/quotes`          | Generar cotización PDF          | No                         |
| POST   | `/api/webhooks/stripe` | Webhook de Stripe               | Stripe signature           |


### 12.2 Endpoints Admin


| Método | Ruta                        | Descripción                 | Auth  |
| ------ | --------------------------- | --------------------------- | ----- |
| POST   | `/api/upload`               | Subir imágenes de productos | Admin |
| GET    | `/api/export?type=leads`    | Export CSV de leads         | Admin |
| GET    | `/api/export?type=orders`   | Export CSV de pedidos       | Admin |
| GET    | `/api/export?type=products` | Export CSV de productos     | Admin |


### 12.3 Nota sobre Lecturas

Las lecturas de datos (productos, pedidos, simulaciones, etc.) se realizan **directamente desde el cliente** usando el SDK de InstantDB con queries reactivas. No se necesitan API Routes para lecturas.

```typescript
// Ejemplo: query reactiva de productos
const { data, isLoading } = db.useQuery({
  products: {
    $: { where: { status: "active" } },
    category: {},
    variants: {},
    volumeRules: {},
  },
});
```

---

## 13. ESTRATEGIA DE RENDERING


| Página                 | Estrategia                   | Justificación                                               |
| ---------------------- | ---------------------------- | ----------------------------------------------------------- |
| **Home**               | SSG + ISR (revalidate: 3600) | Contenido relativamente estático, velocidad de carga máxima |
| **Catálogo**           | SSG + ISR (revalidate: 60)   | SEO importante, pero precios/stock cambian                  |
| **Detalle Producto**   | SSG + ISR (revalidate: 60)   | SEO importante, `generateStaticParams` para todos los slugs |
| **Simulador**          | CSR                          | Altamente interactivo, no necesita SEO                      |
| **Carrito**            | CSR                          | Datos de usuario, no indexable                              |
| **Checkout**           | CSR                          | Datos sensibles, no indexable                               |
| **Cuenta/****          | CSR                          | Datos privados del usuario                                  |
| **Login**              | CSR                          | Formularios interactivos                                    |
| **Admin/****           | CSR                          | Panel privado, datos en tiempo real                         |
| **Políticas/Términos** | SSG                          | Contenido estático puro                                     |


**ISR (Incremental Static Regeneration):** Se usa para que las páginas de catálogo y productos se regeneren automáticamente cada 60 segundos cuando reciben tráfico, manteniendo datos frescos sin sacrificar performance.

---

## 14. SEGURIDAD

### 14.1 Medidas Implementadas


| Área                     | Medida                                        | Implementación                    |
| ------------------------ | --------------------------------------------- | --------------------------------- |
| **HTTPS**                | Obligatorio en toda la plataforma             | Vercel lo proporciona por defecto |
| **Headers de seguridad** | HSTS, X-Frame-Options, X-Content-Type-Options | `next.config.ts` → `headers()`    |
| **Datos de pago**        | Nunca tocar datos de tarjeta                  | Stripe Checkout hosted            |
| **API Keys**             | Solo en servidor                              | Variables de entorno server-side  |
| **Uploads**              | Validación de tipo y tamaño                   | Zod + file type check             |
| **Inputs**               | Validación con Zod en client y server         | Schemas compartidos               |
| **XSS**                  | React escapa por defecto + CSP                | Headers + React                   |
| **CSRF**                 | Verificación de origin en API routes          | Headers check                     |
| **Rate limiting**        | Simulador: límite por sesión                  | Cookie + conteo en DB             |
| **Imágenes de usuarios** | Almacenamiento privado                        | Vercel Blob con URLs firmadas     |
| **Permisos de DB**       | Reglas declarativas                           | InstantDB permissions             |
| **Sesiones**             | Tokens con expiración                         | InstantDB auth                    |


### 14.2 Headers de Seguridad

```typescript
// next.config.ts

const securityHeaders = [
  { key: "X-DNS-Prefetch-Control", value: "on" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(self), microphone=(), geolocation=()" },
];
```

### 14.3 LFPDPPP (Protección de Datos México)

- Aviso de privacidad accesible en `/politica-privacidad`
- Consentimiento explícito al registrarse y al capturar email en simulador
- Derecho de acceso, rectificación y cancelación: email de contacto visible

---

## 15. PERFORMANCE Y OPTIMIZACIÓN

### 15.1 Imágenes


| Técnica                   | Implementación                                    |
| ------------------------- | ------------------------------------------------- |
| **Formatos modernos**     | WebP obligatorio (Vercel Image Optimization)      |
| **Lazy loading**          | `loading="lazy"` en imágenes below-the-fold       |
| **Blur placeholder**      | LQIP generados en build/upload con `plaiceholder` |
| **Responsive sizes**      | `next/image` con `sizes` prop y srcset automático |
| **CDN**                   | Vercel Edge Network (automático)                  |
| **Compresión de uploads** | `browser-image-compression` en client             |


### 15.2 JavaScript


| Técnica             | Implementación                                                 |
| ------------------- | -------------------------------------------------------------- |
| **Code splitting**  | Automático con App Router (por ruta)                           |
| **Dynamic imports** | Componentes pesados: simulador, PDF renderer, galería lightbox |
| **Tree shaking**    | Imports específicos de librerías                               |


### 15.3 Datos


| Técnica                | Implementación                                   |
| ---------------------- | ------------------------------------------------ |
| **Real-time sync**     | InstantDB subscriptions (solo datos que cambian) |
| **Optimistic updates** | InstantDB transact con rollback automático       |
| **Prefetching**        | `<Link prefetch>` para rutas probables           |


---

## 16. INFRAESTRUCTURA Y DESPLIEGUE

### 16.1 Plataforma


| Servicio                       | Proveedor    | Costo Estimado (MVP)          |
| ------------------------------ | ------------ | ----------------------------- |
| **Hosting + CDN + Serverless** | Vercel (Pro) | ~$20 USD/mes                  |
| **Base de datos**              | InstantDB    | Free tier → ~$25/mes          |
| **Almacenamiento de imágenes** | Vercel Blob  | ~$5/mes                       |
| **Pagos**                      | Stripe       | 3.6% + $3 MXN por transacción |
| **IA (Nano Banana)**           | Variable     | Según consumo                 |
| **Dominio**                    | Existente    | $0                            |
| **Total infraestructura**      |              | ~$50 USD/mes + variable IA    |


### 16.2 Despliegue

- **Branch principal:** `main` — producción
- **Preview deployments:** Automáticos por PR en Vercel
- **Variables de entorno:** Configuradas en Vercel dashboard
- **Dominio custom:** Configurar DNS apuntando a Vercel

### 16.3 Monitoreo MVP

- **Errores:** Vercel Analytics (incluido) + `console.error` con contexto
- **Performance:** Vercel Speed Insights (incluido)
- **Uptime:** Vercel status (automático)

---

## 17. PLAN DE DESARROLLO POR FASES

### Fase 1 — Cimientos (Foundation)

**Objetivo:** Proyecto funcional con estructura base.

- Inicializar proyecto Next.js 15 + TypeScript + Tailwind
- Configurar shadcn/ui + tema custom (paleta, tipografías)
- Configurar InstantDB (schema, permisos, provider)
- Configurar Vercel Blob para uploads
- Implementar sistema de diseño base (colores, tipografía, componentes UI)
- Implementar layout del storefront (header, footer, modo oscuro)
- Implementar layout del admin (sidebar, header)
- Configurar middleware de autenticación

### Fase 2 — Catálogo y Admin de Productos

**Objetivo:** Poder cargar y visualizar productos.

- CRUD completo de productos en admin
- Upload de imágenes de productos
- Gestión de variantes y descuentos por volumen
- Página de catálogo con filtros
- Página de detalle de producto con galería, variantes, calculadora
- Página Home con secciones

### Fase 3 — Simulador IA

**Objetivo:** El killer feature funcionando end-to-end.

- Integración con Nano Banana API
- Wizard del simulador (3 pasos)
- Compresión y upload de imágenes del usuario
- Vista de procesamiento (animaciones)
- Vista de resultado con cotización
- Sistema freemium (límite + captura de email)
- Registro de simulaciones en InstantDB
- Vista de leads en admin

### Fase 4 — Carrito y Checkout

**Objetivo:** Flujo de compra completo.

- Carrito con persistencia dual (localStorage + InstantDB)
- Página de carrito con edición
- Checkout wizard (3 pasos)
- Integración Stripe Checkout
- Webhook de Stripe para confirmación
- Página de éxito
- Generación de cotización PDF
- Gestión de pedidos en admin

### Fase 5 — Autenticación y Cuentas

**Objetivo:** Usuarios pueden registrarse, iniciar sesión y acceder a su historial de pedidos, simulaciones y cotizaciones con rutas protegidas y carrito unificado.

- **Login y registro**
  - Página `/login` unificada: formulario de registro (email + contraseña, mín. 8 caracteres) y formulario de login
  - Botón "Continuar con Google" con flujo OAuth de InstantDB
  - Validación de credenciales y mensajes de error amigables
  - Redirect a página de origen o home tras login/registro exitoso
- **Proveedor de autenticación**
  - Uso de autenticación nativa de InstantDB (email/password + Google)
  - Creación automática de documento `users` con `role: "customer"` en primer registro
- **Protección de rutas**
  - Middleware o verificación en layout para rutas `/cuenta/*` y `/checkout`: redirigir a `/login` si no hay sesión
  - Protección de `/admin/*`: verificar `role === "admin"` en el documento del usuario; redirigir a home o 403 si no es admin
  - Documentación interna para asignación manual del primer admin vía InstantDB dashboard (sin flujo en UI en MVP)
- **Área de cuenta**
  - Layout de cuenta con sidebar o tabs: enlaces a dashboard, pedidos, simulaciones, cotizaciones
  - `/cuenta` — Dashboard: resumen (último pedido, última simulación, acceso rápido)
  - `/cuenta/pedidos` — Historial de pedidos con estado, total, fecha y enlace a detalle
  - `/cuenta/simulaciones` — Galería de simulaciones guardadas (imagen resultado, producto, fecha, cotización)
  - `/cuenta/cotizaciones` — Historial de cotizaciones (PDF descargados o generados sin compra)
- **Sincronización de carrito al autenticarse**
  - Al detectar login exitoso: leer carrito de `localStorage` (key `cart`)
  - Hacer merge con carrito del usuario en InstantDB (evitar duplicados por producto/variante/area)
  - Persistir items fusionados en InstantDB y limpiar `localStorage`
  - Mantener UX: no perder items del carrito al pasar de visitante a usuario logueado
- **UX y enlaces**
  - En header: si no autenticado, "Iniciar sesión" → `/login`; si autenticado, menú o dropdown con "Mi cuenta" y "Cerrar sesión"
  - En checkout: si el usuario no está logueado, opción de "Continuar como invitado" (email en pedido) o "Iniciar sesión para guardar dirección y pedidos"

### Fase 6 — Tracking, Polish y Launch

**Objetivo:** Listo para producción: tracking completo, métricas en admin, cumplimiento legal, seguridad endurecida y go-live con dominio.

- **Meta Pixel**
  - Script en `<head>` via `next/script` con strategy `afterInteractive`
  - Eventos: `PageView` (cada navegación), `ViewContent` (vista de producto), `AddToCart`, `InitiateCheckout`, `Purchase`, `SimulatorUsed` (custom) con datos: product_id, value, currency, order_id, area_m2, quoted_value según corresponda
  - Utilidad centralizada `trackEvent(eventName, params)` en `lib/tracking.ts`; llamadas desde páginas de producto, carrito, checkout, simulador y página de éxito
- **Google Tag (gtag.js)**
  - Script de Google Tag via `next/script`
  - Mismo set de eventos mapeados al formato Google: `view_item`, `add_to_cart`, `begin_checkout`, `purchase`, `simulator_used` (custom)
  - Reutilizar `trackEvent()` para disparar ambos (Meta + Google) desde un solo punto
- **Integración n8n**
  - Función server-side `triggerN8nWebhook(event, data)` usando `N8N_WEBHOOK_URL`
  - Disparar webhook en: (1) pedido confirmado (post webhook Stripe), (2) simulación completada con email, (3) lead capturado en simulador
  - Payload: `{ event, data, timestamp }` en JSON; documentar estructura para el equipo de n8n
- **Exportación CSV en admin**
  - Página `/admin/exportar` con tres secciones: Leads/Simulaciones, Pedidos, Productos
  - API Routes: `GET /api/export?type=leads`, `?type=orders`, `?type=products`; autenticación admin obligatoria
  - Filtros en UI (fechas, producto, estado) pasados como query params; generación CSV en servidor con streaming para datasets grandes
  - Columnas según spec: leads (fecha, email, producto, variante, m², cotización, convertido); pedidos (# pedido, fecha, cliente, email, total, estado, # guía); productos (nombre, SKU, categoría, precio base, stock, estado)
- **Dashboard de métricas en admin**
  - `/admin`: cards con Total Simulaciones (hoy/semana/mes), Leads Capturados, Tasa de Conversión Simulador → Carrito, Pedidos (hoy/semana/mes), Ingresos Totales del mes
  - Cálculos desde InstantDB: `COUNT(simulations)`, `COUNT(simulations WHERE email)`, conversión, `COUNT(orders)`, `SUM(orders.total)`; indicador de tendencia cuando haya datos comparables
- **Revisión de performance (Lighthouse)**
  - Ejecutar Lighthouse en modo producción (storefront home, catálogo, detalle producto, simulador) y corregir problemas críticos
  - Objetivos MVP: LCP < 3s en 4G, CLS bajo, sin bloqueos de main thread graves; priorizar imágenes (next/image, sizes, WebP), code splitting y lazy loading de simulador/PDF
- **Revisión de seguridad**
  - Headers en `next.config.ts`: HSTS, X-Frame-Options (SAMEORIGIN), X-Content-Type-Options (nosniff), Referrer-Policy, Permissions-Policy (camera=self, etc.)
  - Verificar que API keys y secrets solo se usen server-side; validación Zod y verificación de origin en API routes sensibles
- **Aviso de privacidad y términos**
  - Página `/politica-privacidad`: aviso de privacidad conforme a LFPDPPP (identidad del responsable, datos recabados, finalidad, derechos ARCO, contacto); SSG
  - Página `/terminos`: términos y condiciones de uso y compra; SSG
  - Enlaces en footer del storefront; consentimiento explícito al registrarse y al capturar email en simulador (checkbox)
- **Testing final en producción**
  - Smoke test: navegación storefront, simulador end-to-end, checkout de prueba con Stripe test, descarga de cotización PDF, login/registro y área de cuenta
  - Verificar envío de eventos a Meta/Google (herramientas del navegador o Tag Assistant) y recepción en n8n
- **DNS y dominio custom**
  - En Vercel: añadir dominio custom en proyecto; configurar registros DNS (A/CNAME según indicaciones de Vercel)
  - Asegurar que `NEXT_PUBLIC_BASE_URL` refleje la URL de producción para enlaces absolutos y OG tags

---

## 18. VARIABLES DE ENTORNO

```bash
# .env.example

# ── InstantDB ──
NEXT_PUBLIC_INSTANT_APP_ID=          # App ID de InstantDB
INSTANT_ADMIN_TOKEN=                  # Token admin de InstantDB (server-only)

# ── Stripe ──
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=  # Clave pública de Stripe
STRIPE_SECRET_KEY=                    # Clave secreta de Stripe (server-only)
STRIPE_WEBHOOK_SECRET=                # Secret del webhook de Stripe

# ── Nano Banana (IA) ──
NANO_BANANA_API_URL=                  # URL base del API
NANO_BANANA_API_KEY=                  # API key (server-only)

# ── Vercel Blob ──
BLOB_READ_WRITE_TOKEN=               # Token de Vercel Blob

# ── Tracking ──
NEXT_PUBLIC_META_PIXEL_ID=           # ID del Pixel de Meta
NEXT_PUBLIC_GOOGLE_TAG_ID=           # ID de Google Tag (G-XXXXXXX)

# ── n8n ──
N8N_WEBHOOK_URL=                      # URL del webhook de n8n

# ── App ──
NEXT_PUBLIC_BASE_URL=                 # URL base de la app (https://...)
```

---

## 19. CRITERIOS DE ACEPTACIÓN

### 19.1 Storefront

- La home se carga en < 3s (LCP) en conexión 4G
- El catálogo muestra productos con filtros funcionales
- El detalle de producto muestra galería, variantes, calculadora y CTA al simulador
- El modo oscuro funciona correctamente en todas las páginas
- La experiencia mobile es completa y usable (no es versión reducida)

### 19.2 Simulador IA

- El flujo completo funciona: selección → upload → medidas → resultado
- La imagen se comprime en el cliente antes del envío
- El timeout de 15s se maneja con mensaje amigable
- La cotización se calcula correctamente (precio × m² × desperdicio − descuento + IVA)
- El límite freemium (3 + 5) funciona correctamente
- Todas las interacciones se registran en la base de datos

### 19.3 Checkout

- El carrito persiste en localStorage para visitantes
- El carrito se sincroniza con InstantDB para usuarios autenticados
- El checkout en 3 pasos es funcional y validado
- Stripe procesa pagos en MXN correctamente
- El webhook actualiza el estado del pedido
- Se puede generar cotización PDF sin pagar

### 19.4 Admin

- CRUD de productos funciona completamente
- La tabla de leads/simulaciones muestra todos los datos con filtros
- Los pedidos se pueden gestionar (cambiar estado, agregar guía, notas)
- La exportación CSV funciona para las 3 entidades
- El dashboard muestra métricas correctas

### 19.5 Tracking

- Meta Pixel dispara todos los eventos definidos
- Google Tag dispara todos los eventos definidos
- n8n recibe webhooks en eventos clave

---

*— Arquitecto de Software / Desarrollador Full-Stack*
*Generado a partir del BRD v1.1 — 17 de febrero de 2026*