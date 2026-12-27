# Coco Ricco — Carta virtual

Actualización del catálogo y panel administrativo. Se mantiene la versión de
la carta en producción (Carta/Delivery) de `src/App.tsx`, su diseño, imágenes,
productos iniciales, precios, personalización y WhatsApp actual.

## Instalación y publicación en Vercel

1. Conserva una copia del repositorio. Sube los archivos de este proyecto a tu
   repositorio GitHub (en la raíz, no dentro de una carpeta adicional).
   Vercel utiliza `npm run build`, Vite y la carpeta de salida `dist`.
2. En GitHub, crea un **fine-grained personal access token** limitado a tu
   repositorio de la carta. Dale el permiso de repositorio **Contents: Read and
   write**. No incluyas el token en el código y no lo compartas por chat.
3. En Vercel, abre el proyecto de la carta → Settings → Environment Variables.
   Añade las siguientes variables para Production:

   | Variable | Valor |
   | --- | --- |
   | ADMIN_PASSWORD | La nueva contraseña de administrador solicitada. |
   | GITHUB_CATALOG_REPO | Tu usuario y repositorio, por ejemplo `miusuario/carta_cocoricco`. |
   | GITHUB_CATALOG_TOKEN | El token privado de GitHub del paso anterior. |
   | GITHUB_CATALOG_BRANCH | La rama de almacenamiento (por defecto `main`). |

   La rama debe existir y permitir escrituras por ese token. Puedes utilizar
   una rama dedicada al catálogo si prefieres separar los cambios de contenido
   de los cambios de código.
4. Realiza un nuevo despliegue de Vercel después de configurar las variables.
5. Abre la carta, pulsa Admin e ingresa la contraseña configurada. Selecciona
   Agregar producto, carga una imagen JPG/PNG/WebP, elige una categoría o
   crea una nueva, completa el nombre, descripción opcional y precio.
   Pulsa Guardar producto.

Los productos nuevos comienzan disponibles y sin opciones adicionales de
toppings o rellenos, salvo los productos originales, que conservan sus opciones.
La categoría se crea conjuntamente con el producto. Precio y disponibilidad
también se guardan en el catálogo compartido desde el panel.

## Cómo se guarda

La función de Vercel `/api/catalog` valida la contraseña en servidor.
Los datos se guardan en `catalogo-datos.json` en GitHub; el archivo se crea al
guardar por primera vez. Las imágenes nuevas se comprimen a un tamaño adecuado
para la carta y se guardan dentro del catálogo. El token de GitHub permanece en
Vercel y no se expone al navegador. No es necesario editar manualmente el código
tras añadir un producto. Los clientes ven el catálogo compartido al abrir o
recargar la carta. Guardar en la rama principal puede producir un despliegue
automático de Vercel, pero el catálogo se lee desde el servidor.

El límite de esta primera implementación es de 3 MB para el catálogo completo;
las imágenes se optimizan y el sistema informa si se alcanza el límite. Si el
catálogo compartido no está disponible, se mantiene visible el catálogo anterior
del navegador o el original. No se comunica un guardado exitoso si GitHub falla.
La revisión del archivo impide sobrescribir cambios realizados por otro admin
desde una versión desactualizada. La primera publicación conserva los datos
locales anteriores si no existe todavía el archivo compartido.

No añadas `ADMIN_PASSWORD` o `GITHUB_CATALOG_TOKEN` al repositorio. Si cambias
la contraseña de Vercel, redespliega. Mantén la publicación en HTTPS.

## Prueba local

1. Instala Node.js y ejecuta `npm ci`.
2. Copia `.env.example` a `.env.local` y rellena `ADMIN_PASSWORD` con la
   contraseña nueva. No se necesita el token para pruebas locales.
3. Ejecuta `npm run dev`. La API usa un archivo local ignorado por Git.
4. Ejecuta `npm test` y `npm run build` para verificar.

El despliegue de producción debe contar con las variables privadas anteriores;
el ZIP no contiene credenciales ni publica por sí mismo en tu sitio actual.
