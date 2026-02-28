# Cómo obtener el token de Vercel Blob (lenguaje sencillo)

Tu tienda usa **Vercel Blob** para guardar las fotos de los productos que subes en el panel de administración. Para que funcione, necesitas crear un "almacén" en Vercel y copiar una clave (token) a tu proyecto. Solo se hace **una vez**.

---

## Qué necesitas

- Una cuenta en **Vercel** (es gratis). Si no tienes: [vercel.com](https://vercel.com) → Sign Up.
- Un proyecto en Vercel vinculado a esta carpeta (opcional para desarrollo; si solo quieres probar en tu computadora, puedes crear el almacén igual).

---

## Paso 1: Entrar a Vercel

1. Abre tu navegador y ve a **[vercel.com](https://vercel.com)**.
2. Inicia sesión (o regístrate si es la primera vez).

---

## Paso 2: Ir a la sección de Storage (Blob)

1. En Vercel, en el menú de la izquierda o arriba, busca **Storage** (o **Store** / **Blob**).
2. O entra directo a: **[vercel.com/dashboard/stores](https://vercel.com/dashboard/stores)** (o la ruta que te muestre "Create Database" / "Create Store").
3. En la sección de **Blob** (almacenamiento de archivos), haz clic en **Create Database** o **Create Store** (el nombre puede variar).

---

## Paso 3: Crear el almacén Blob

1. Elige **Blob** como tipo de almacén.
2. Ponle un nombre, por ejemplo: `paneles-mx-blob`.
3. Elige la región que prefieras (por ejemplo la más cercana a ti).
4. Haz clic en **Create** (o Crear).

---

## Paso 4: Copiar el token

1. Cuando se cree el almacén, Vercel te mostrará una **clave** o **token** (un texto largo que empieza con `vercel_blob_rw_...`).
2. Haz clic en **Copy** (o selecciona todo el texto y cópialo con Ctrl+C o Cmd+C).  
   **Importante:** no compartas este token con nadie; es como una contraseña de escritura para tu almacén.

---

## Paso 5: Pegar el token en tu proyecto

1. Abre tu proyecto **paneles-mx** en Cursor.
2. En el explorador de archivos (panel izquierdo), abre el archivo **`.env.local`** (está en la raíz del proyecto; si no lo ves, puede estar oculto).
3. Busca la línea que dice:  
   `BLOB_READ_WRITE_TOKEN=`
4. **Pega el token justo después del `=`**, sin espacios. Debe quedar así:  
   `BLOB_READ_WRITE_TOKEN=vercel_blob_rw_xxxxxxxxxxxx...`
5. Guarda el archivo (Ctrl+S o Cmd+S).

---

## Listo

La próxima vez que arranques la tienda (`npm run dev`) y subas una imagen en **Admin → Productos → Nuevo producto** (o editar), la foto se guardará en Vercel Blob y se mostrará en la tienda.

Si en Vercel no ves la opción Blob o el botón Create, puede que tu plan no la tenga; en ese caso revisa la [documentación de Vercel Blob](https://vercel.com/docs/storage/vercel-blob) o el plan de tu cuenta.
