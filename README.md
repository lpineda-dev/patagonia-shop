# Patagonia Shop
Sitio estático (HTML + CSS + JS + Bootstrap). No requiere build.

## Desplegar en Vercel
1. Sube esta carpeta a un repositorio de GitHub (los archivos deben quedar en la raíz del repo).
2. En vercel.com: Add New > Project > importa el repositorio.
3. Framework Preset: **Other**. Build Command y Output Directory: vacíos. Deploy.
(Alternativa: `npx vercel --prod` desde esta carpeta.)

## Pendientes
- Reemplazar placeholders `.img-ph` por imágenes en /img
- Definir medios de pago (sección #pagos)
- Conectar productos a la BD (js/productos.js)
