# DOCUMENTO DE REQUERIMIENTOS DE NEGOCIO (BRD)

## Plataforma E-Commerce Premium de Materiales de Diseño de Interiores

**Versión:** 1.1 (MVP)  
**Fecha:** 17 de febrero de 2026  
**Clasificación:** Confidencial  
**Autor:** CTO / Head of Product Design  
**Destinatario:** Arquitecto de Software / Desarrollador Full-Stack  
**Timeline de entrega:** ASAP, todo se hace mediante vibe coding

---

## 1. RESUMEN EJECUTIVO

Se requiere el diseño, arquitectura y desarrollo de una plataforma de comercio electrónico de gama alta para la venta de materiales de diseño de interiores premium (lambrín acústico, duela, SPC). La plataforma debe proyectar una experiencia digital de lujo y su diferenciador estratégico es un **Simulador de Espacios asistido por Inteligencia Artificial** que permita al usuario visualizar productos aplicados en fotografías reales de sus espacios, con cotización automática basada en metros cuadrados.

**Este documento describe el alcance del MVP (Producto Mínimo Viable)**, diseñado para ser entregado **ASAP**. El enfoque es: construir lo esencial con calidad premium, lanzar, y luego iterar. Las funcionalidades diferidas se documentan en la sección de Roadmap (sección 9).

El proyecto comprende dos productos digitales interconectados:

1. **Storefront (Cliente):** Tienda en línea pública.
2. **Command Center (Admin):** Panel de administración operativo.

---

## 2. OBJETIVOS ESTRATÉGICOS DE NEGOCIO


| ID  | Objetivo                                                                            | KPI de Éxito                                              |
| --- | ----------------------------------------------------------------------------------- | --------------------------------------------------------- |
| O1  | Posicionar la marca como referente digital en interiorismo premium                  | NPS > 70, Bounce Rate < 25%                               |
| O2  | Convertir el simulador IA en el principal canal de generación de leads cualificados | > 40% de visitantes interactúan con el simulador          |
| O3  | Reducir la fricción del proceso de cotización manual                                | Tiempo de cotización < 60 segundos (vs. 24-48 hrs actual) |
| O4  | Capturar data de intención de compra incluso sin conversión                         | 100% de interacciones con simulador registradas           |
| O5  | Alcanzar un AOV (Average Order Value) superior a $5,000 MXN                         | Medición mensual                                          |


---

## 3. ALCANCE FUNCIONAL — STOREFRONT (CLIENTE)

### 3.1 Estética y Principios de Diseño

- **Filosofía visual:** Minimalismo de alta gama. Espacios en blanco generosos, tipografía serif/sans-serif premium (ej. Inter, Playfair Display), paleta cromática neutral con acentos cálidos.
- **Micro-interacciones:** Transiciones suaves (ease-in-out, spring physics), hover states elegantes, scroll reveals con timing cinematográfico.
- **Fotografía:** Soporte para imágenes en alta resolución con carga progresiva (blur-up / LQIP). Formatos WebP obligatorios con fallback.
- **Responsive-first:** Diseño mobile-first. La experiencia en dispositivo móvil NO es una versión reducida; es la experiencia principal.
- Modo claro y modo oscuro.

### 3.2 Rendimiento — Presupuesto de Performance


| Métrica                        | Objetivo            | Herramienta de Validación |
| ------------------------------ | ------------------- | ------------------------- |
| Largest Contentful Paint (LCP) | < 2.5s              | Lighthouse / Web Vitals   |
| First Input Delay (FID)        | < 100ms             | Chrome UX Report          |
| Cumulative Layout Shift (CLS)  | < 0.1               | Lighthouse                |
| Time to Interactive (TTI)      | < 3.0s              | WebPageTest               |
| Score de Lighthouse (Mobile)   | > 85 en Performance | Lighthouse CI             |


> **Nota MVP:** Los objetivos de rendimiento se relajan respecto a la versión ideal para permitir la entrega en 1 día. Se optimizarán progresivamente post-lanzamiento.

### 3.3 Catálogo de Productos

- **~200 SKUs** organizados por categorías: Lambrín Acústico, Duela, SPC.
- Cada producto requiere:
  - Galería de imágenes (2-3 imágenes por producto, con zoom).
  - Ficha técnica expandible (material, dimensiones, coeficiente acústico, resistencia, certificaciones).
  - Tabla de precios por m² con descuentos por volumen.
  - Selector de variantes (color, textura, acabado) con preview en tiempo real.
  - Indicador de disponibilidad en inventario.
  - CTA hacia el Simulador IA: "Visualízalo en tu espacio".

### 3.4 Simulador IA — THE KILLER FEATURE

Este es el activo digital más valioso del proyecto. Su ejecución debe ser impecable.

**Flujo del usuario:**

1. El usuario selecciona un producto (o accede directamente al simulador).
2. Sube una fotografía de su espacio (pared, piso, habitación completa).
3. Ingresa las medidas del área (largo × alto o largo × ancho, según aplique).
4. El sistema envía la imagen + producto seleccionado al **API de Nano Banana**.
5. La IA genera una visualización del producto aplicado en el espacio real del usuario.
6. Se presenta la imagen renderizada junto con una **cotización automática** calculada en base a:
  - Metros cuadrados ingresados.
  - Precio por m² del producto (incluyendo reglas de descuento por volumen).
  - Estimado de desperdicio por corte (factor configurable por el admin, típicamente 8-12%).
7. El usuario puede:
  - Agregar directamente al carrito.
  - Solicitar contacto con un asesor.

**Requisitos técnicos del simulador:**

- Estado de carga visualmente atractivo con feedback contextual ("Analizando tu espacio...", "Aplicando material...", "Generando cotización...").
- Timeout máximo de espera: **15 segundos**. Si se excede, ofrecer alternativa (notificación por correo cuando esté listo).
- Compresión inteligente de imágenes antes del envío (client-side) para reducir payload sin perder calidad perceptual.
- **Límite freemium (Lead Gen + protección de presupuesto):** Ofrecer **3 simulaciones gratuitas por sesión/cookie**. Si el usuario requiere más, solicitar su correo (captura de lead) para desbloquear **5 simulaciones adicionales**. Favorece la cualificación del tráfico y evita el drenaje del presupuesto de IA por usuarios sin intención de compra.
- Registro de CADA interacción (foto subida, medidas ingresadas, producto seleccionado, resultado generado) incluso si el usuario NO convierte a compra. **Esta data es oro para el negocio.**

### 3.5 Carrito y Checkout

- Carrito persistente (local storage + sincronización con servidor al autenticarse).
- Resumen visual con thumbnail del producto, cantidad en m², precio unitario, subtotal.
- Integración con pasarela de pago (Stripe). Soporte para:
  - Tarjeta de crédito/débito.
- Generación de cotización formal en PDF sin necesidad de pagar (captura de lead).
- Flujo de checkout en máximo 3 pasos.

### 3.6 Autenticación y Cuentas de Usuario

- Registro/Login con correo + contraseña, Google OAuth.
- Historial de pedidos y cotizaciones.
- Galería personal de simulaciones guardadas.

---

## 4. ALCANCE FUNCIONAL — COMMAND CENTER (PANEL DE ADMINISTRACIÓN)

**Premisa fundamental:** El panel de administración debe ser limpio, funcional y con buena experiencia de uso. Priorizamos la operatividad sobre funcionalidades avanzadas para el MVP.

### 4.1 Gestión de Inventario (Catálogo)

- **CRUD completo** para ~150 SKUs con las siguientes capacidades:
  - Carga unitaria de imágenes (drag & drop).
  - Editor de fichas técnicas con campos estructurados.
  - **Tablas de precios dinámicas:** precio base por m², reglas de descuento por volumen (ej. >50m² = -5%, >100m² = -10%).
  - Gestión de variantes (color, textura, acabado).
  - Control de stock con indicador de disponibilidad (en stock / stock bajo / agotado).
  - Estados de publicación: Borrador, Activo, Pausado.

### 4.2 Vista de Leads e Interacciones del Simulador

Este reemplaza al dashboard de BI completo en el MVP. Lo crítico es **no perder la data de intención de compra**.

- **Tabla de leads** con los datos capturados del simulador:
  - Correo del usuario (si proporcionó).
  - Producto simulado.
  - Foto subida (thumbnail).
  - Medidas ingresadas (m²).
  - Cotización generada.
  - Fecha/hora de la interacción.
  - Si convirtió a compra o no.
- Filtros básicos: por fecha, producto, estado de conversión.
- Exportación a CSV con un clic.
- **Contador simple:** total de simulaciones, total de leads capturados, tasa de conversión simulador → carrito.

### 4.3 Gestión de Pedidos

- Vista de pedidos con filtros (estado, fecha, cliente, monto).
- Estados: Recibido → Confirmado → En preparación → Enviado → Entregado.
- Notas internas por pedido.
- Actualización manual del estado y número de guía de envío.

### 4.4 Exportación de Datos

- Exportación de tablas (leads, pedidos, productos) a `.csv` con un solo clic.
- Las exportaciones respetan los filtros activos al momento del export.

### 4.5 Tracking Publicitario

Para el MVP, la integración publicitaria se implementa directamente en el código (sin panel de configuración):

- **Meta Ads:** Pixel de Meta con eventos estándar (`PageView`, `ViewContent`, `AddToCart`, `InitiateCheckout`, `Purchase`) + evento custom `SimulatorUsed`.
- **Google Ads:** Google Tag (gtag.js) con los mismos eventos.
- Integración con n8n.

### 4.6 UX/UI del Panel Administrativo

- **Modo claro** y modo oscuro.
- **Skeleton loading states** en las vistas principales.
- **Navegación por sidebar** colapsable.
- **Responsive:** Funcional en tablet para consultas rápidas.
- **Acceso único:** Un rol de administrador. No hay roles diferenciados en el MVP.

---

## 5. PROPUESTA TÉCNICA SOLICITADA AL DESARROLLADOR

A continuación, se detallan los ejes técnicos. Priorizamos **decisiones pragmáticas y velocidad de implementación** sobre arquitectura aspiracional.

### 5.1 Tech Stack — Frontend

**Contexto:** El equipo tiene experiencia previa con Next.js 15 y React 19 (proyecto actual en repositorio). Priorizamos la continuidad tecnológica.

**Solicitud:**

- Framework de frontend recomendado y justificación (Next.js App Router, Remix, Astro, etc.).
- Estrategia de rendering: SSR, SSG, ISR o híbrido. ¿Qué páginas se renderizan de qué forma y por qué?
- Librería de componentes UI y/o sistema de diseño (ej. Tailwind + Radix, Shadcn/ui, Framer Motion para animaciones).
- Estrategia de gestión de estado (server state vs. client state).
- Estrategia de optimización de imágenes (CDN, formatos, lazy loading, blur placeholders).

### 5.2 Tech Stack — Backend y Base de Datos

**Solicitud:**

- Runtime y framework backend (Node.js con Next.js API routes, Express, Fastify, etc.).
- Base de datos principal: **InstantDB** — base de datos en tiempo real con modelo relacional. Justificar la estrategia de modelado de datos (esquema de entidades, relaciones, permisos) y cómo se garantiza la consistencia en precios, inventario y transacciones financieras dentro de InstantDB.
- Estrategia de sincronización en tiempo real: aprovechar las capacidades reactivas de InstantDB para actualización de inventario y estado de pedidos en vivo.
- Estrategia de API: REST, tRPC o uso directo del SDK de InstantDB desde el cliente. Justificar en función de los patrones de consumo de datos del frontend y el admin.
- Autenticación y autorización: solución propuesta (NextAuth/Auth.js, Clerk, o autenticación nativa de InstantDB).

### 5.3 Infraestructura de IA — Integración con Nano Banana

**Este es el componente más sensible de la arquitectura.** El simulador es el diferenciador del negocio y su rendimiento percibido determinará la adopción.

**Solicitud:**

- Arquitectura de integración con el API de Nano Banana: ¿síncrona o asíncrona? ¿Polling, webhooks o WebSockets para notificar al usuario?
- Estrategia de procesamiento de imágenes en el cliente antes del envío (compresión, resize, validación de formato/tamaño).
- Plan de contingencia: ¿qué sucede si el API de Nano Banana está caído o responde lento? Timeout handling y mensaje al usuario.
- Estrategia de almacenamiento de imágenes generadas (S3, Cloudflare R2, Vercel Blob, etc.).
- Estimación de costos por volumen de procesamiento (importante para el modelo de negocio).

### 5.4 Arquitectura del Admin Panel

Para el MVP, el admin panel se construye como parte de la misma aplicación Next.js (o framework elegido) bajo una ruta protegida (`/admin`). No se requiere evaluación de Headless CMS ni arquitectura separada.

**Criterios para el MVP:**

1. **Velocidad de entrega:** Máxima prioridad. Componentes reutilizables, formularios estandarizados.
2. **Seguridad:** Los datos de clientes y transacciones deben estar protegidos. HTTPS, validación de inputs, sesiones seguras.
3. **Mantenibilidad:** Código limpio que permita escalar el admin en fases posteriores sin reescritura completa.

### 5.5 Seguridad

**Medidas para el MVP:**

- **Datos de clientes:** Encriptación en tránsito (HTTPS obligatorio). Cumplimiento básico con la Ley Federal de Protección de Datos Personales (LFPDPPP - México).
- **Transacciones financieras:** Delegar completamente en Stripe. Nunca almacenar datos de tarjetas.
- **Acceso al admin:** Autenticación con sesiones seguras y expiración.
- **API Security:** Validación de inputs, protección básica contra inyección y XSS.
- **Imágenes de usuarios:** Almacenamiento seguro en servicio de nube (bucket privado). Acceso solo mediante URLs firmadas con expiración.
- **Infraestructura:** HTTPS obligatorio, headers de seguridad básicos (HSTS, X-Frame-Options).

---

## 6. ENTREGABLES ESPERADOS


| #   | Entregable                                    | Formato                          |
| --- | --------------------------------------------- | -------------------------------- |
| 1   | Storefront funcional desplegado               | URL en producción                |
| 2   | Panel de administración operativo             | Ruta /admin protegida            |
| 3   | Simulador IA integrado y funcionando          | Dentro del Storefront            |
| 4   | Checkout con Stripe operativo                 | Pagos en pesos mexicanos         |
| 5   | Esquema de base de datos en InstantDB         | Schema funcional                 |
| 6   | Tracking de Meta Pixel + gtag.js implementado | Eventos disparando en producción |


---

## 7. CRITERIOS DE EVALUACIÓN


| Criterio                             | Peso | Descripción                                                               |
| ------------------------------------ | ---- | ------------------------------------------------------------------------- |
| Funcionalidad del simulador IA       | 30%  | ¿Funciona de forma fluida, rápida y genera cotizaciones correctas?        |
| Calidad de la experiencia de usuario | 25%  | ¿El storefront se siente premium y es fácil de usar en mobile y desktop?  |
| Estabilidad y entrega completa       | 25%  | ¿Todo funciona en producción sin errores críticos dentro del timeline?    |
| Operatividad del admin               | 10%  | ¿El equipo puede gestionar productos, ver leads y pedidos sin fricciones? |
| Seguridad básica                     | 10%  | ¿Los pagos, datos de clientes e imágenes están protegidos correctamente?  |


---

## 8. RESTRICCIONES Y SUPUESTOS

**Restricciones:**

- Presupuesto de infraestructura mensual objetivo: < $90 USD para MVP, escalable según tracción.
- El catálogo inicial es de ~150 SKUs, pero la arquitectura debe soportar hasta 300 sin rediseño.
- El mercado objetivo es México; la pasarela de pago debe soportar pesos mexicanos.
- El API de Nano Banana es un servicio externo; no tenemos control sobre su SLA.

**Supuestos:**

- El desarrollador tendrá acceso a la documentación y credenciales de sandbox del API de Nano Banana.
- El equipo de diseño proporcionará assets fotográficos de producto en alta resolución.
- Se cuenta con dominio y cuentas de servicios cloud ya configuradas.

---

## 9. GLOSARIO


| Término | Definición                                                            |
| ------- | --------------------------------------------------------------------- |
| SKU     | Stock Keeping Unit — identificador único por variante de producto     |
| SPC     | Stone Polymer Composite — tipo de piso vinílico premium               |
| Lambrín | Panel decorativo/acústico para paredes                                |
| AOV     | Average Order Value — valor promedio por pedido                       |
| LCP     | Largest Contentful Paint — métrica de velocidad de carga              |
| CAPI    | Conversions API — tracking server-side de plataformas publicitarias   |
| RBAC    | Role-Based Access Control — control de acceso basado en roles         |
| ERD     | Entity Relationship Diagram — diagrama de relaciones de base de datos |
| MVP     | Minimum Viable Product — versión mínima viable del producto           |


---

*— CTO & Head of Product Design*