# Guía para conectar tu tienda con InstantDB (lenguaje sencillo)

Esta guía te dice **qué hacer paso a paso** para que tu tienda pueda guardar categorías y productos en la nube. No necesitas saber programar.

---

## ¿Qué vamos a hacer?

Tu tienda usa un servicio llamado **InstantDB** para guardar los productos, categorías, etc. Ese servicio ya tiene tu "cuenta" (tu App ID). Falta hacer dos cosas **una sola vez**:

1. **Identificarte** en InstantDB (como cuando inicias sesión en una página).
2. **Enviar la "plantilla"** de cómo están organizados los datos (categorías, productos, etc.) para que InstantDB la tenga.

Cuando eso esté hecho, podrás crear categorías y productos desde el panel de administración de tu tienda y se guardarán en la nube.

---

## Paso 1: Abrir la terminal

- En Cursor, en la parte de abajo hay una zona donde se escriben comandos (se llama **terminal**).
- Si no la ves, en el menú superior busca **Terminal** → **Nueva terminal** (o **Open Terminal**).
- Verás una línea con texto y un cursor parpadeando. Ahí es donde vas a escribir los comandos.

---

## Paso 2: Ir a la carpeta del proyecto

Escribe exactamente esto y luego pulsa **Enter** en el teclado:

```text
cd /Users/crucor/Desktop/paneles-mx
```

**Qué hace:** Le dice al ordenador que trabaje dentro de la carpeta de tu proyecto (paneles-mx). No se abrirá ninguna ventana; solo cambiará la "ubicación" en la que trabaja la terminal.

---

## Paso 3: Iniciar sesión en InstantDB

Escribe esto y pulsa **Enter**:

```text
npm run instant:login
```

**Qué puede pasar:**

- Puede tardar unos segundos la primera vez (está descargando una herramienta).
- Después **se abrirá una ventana o pestaña de tu navegador** (Chrome, Safari, etc.). **No se abre nada dentro de Cursor**; es tu navegador normal.
- En esa página te pedirán que **inicies sesión o te registres** en InstantDB. Hazlo como en cualquier web.
- Cuando termines de iniciar sesión en el navegador, vuelve a Cursor y mira la terminal: si todo fue bien, verás un mensaje indicando que ya estás conectado.

Solo necesitas hacer este paso **una vez** (o si cambias de cuenta de InstantDB).

---

## Paso 4: Enviar la "plantilla" de datos a InstantDB

Cuando el paso 3 haya terminado bien, escribe esto y pulsa **Enter**:

```text
npm run instant:push
```

**Qué hace:** Envía a InstantDB la "plantilla" de cómo está organizada tu información (categorías, productos, variantes, etc.). Así InstantDB sabe qué tablas y permisos usar. No tienes que tocar nada más; el programa lo hace solo.

Si todo va bien, verás mensajes en la terminal diciendo que el schema y los permisos se han actualizado.

---

## Paso 5: Arrancar la tienda y usar el panel de administración

1. En la misma terminal, escribe y pulsa **Enter**:

   ```text
   npm run dev
   ```

2. Espera hasta que aparezca algo como "Ready" o una dirección tipo `localhost:3000`.

3. Abre tu navegador y ve a: **http://localhost:3000**

4. Para crear categorías y productos:
   - Entra a **http://localhost:3000/admin**
   - En el **Dashboard** verás un botón tipo **"Crear categorías de ejemplo"**. Haz clic para crear las tres categorías (Lambrín, Duela, SPC).
   - Luego ve a **Productos** → **Nuevo producto** y rellena los datos de un producto. Esas categorías y productos quedarán guardados en InstantDB.

---

## Resumen en una frase

**Terminal:** `cd /Users/crucor/Desktop/paneles-mx` → `npm run instant:login` (inicias sesión en el navegador) → `npm run instant:push` → `npm run dev`; luego en el navegador entras a **localhost:3000/admin** y creas categorías y productos.

Si en algún paso la terminal muestra un mensaje en rojo o "error", copia ese mensaje y compártelo para poder decirte qué hacer.
