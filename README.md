# Patagonia Shop
HTML + CSS + JS + Bootstrap, Supabase (base de datos e imágenes), Vercel (hosting). Pago simulado.

## Configurar
1. Supabase: ejecutar `sql/schema.sql` (o `sql/migracion.sql` si ya tenías una versión anterior). Copiar URL y anon key en `js/config.js`.
2. Admin (`/admin`): usuario `admin`, clave `patagonia2026` (se cambia en `js/admin.js`).
3. Imágenes fijas de la landing: `img/inicio.jpg` e `img/nosotros.jpeg`.

## Desplegar
Cada `git push` a GitHub despliega solo en Vercel. No hay variables de entorno ni carpeta `api/`.

## Commit
Pull Pull