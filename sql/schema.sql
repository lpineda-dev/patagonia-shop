-- PATAGONIA SHOP · Base de datos (Supabase / PostgreSQL) — versión con pago simulado
-- INSTALACIÓN NUEVA: pegar y ejecutar completo en SQL Editor > New query > Run
-- (si ya habías ejecutado una versión anterior, usa migracion.sql en su lugar)

create table categorias (
  id serial primary key,
  nombre text not null unique
);
create table productos (
  id serial primary key,
  categoria_id int not null references categorias(id),
  nombre text not null,
  descripcion text,
  precio numeric(10,2) not null check (precio > 0),
  stock int not null default 0 check (stock >= 0),
  etiqueta text,
  imagen_url text,
  activo boolean not null default true
);
create table clientes (
  id serial primary key,
  nombre text not null,
  apellidos text not null,
  dni char(8) not null unique,
  email text not null,
  telefono char(9) not null,
  direccion text not null,
  ciudad text not null
);

-- Contador para el número de pedido (PAT000001, PAT000002, ...)
create sequence pedidos_numero_seq;

create table pedidos (
  id serial primary key,
  numero_pedido text not null unique
    default ('PAT' || lpad(nextval('pedidos_numero_seq')::text, 6, '0')),
  cliente_id int not null references clientes(id),
  total numeric(10,2) not null,
  metodo_pago text not null check (metodo_pago in ('tarjeta','yape','plin','contraentrega')),
  referencia_pago text,                       -- ej: "Visa débito ****1111" o "YAPE-4F7K2A" (nunca el número completo)
  estado text not null default 'pendiente',   -- pendiente (contraentrega) → pagado → enviado → entregado / cancelado
  creado_en timestamptz not null default now()
);
create table detalle_pedido (
  id serial primary key,
  pedido_id int not null references pedidos(id) on delete cascade,
  producto_id int not null references productos(id),
  cantidad int not null check (cantidad > 0),
  precio_unit numeric(10,2) not null
);

-- Seguridad desactivada a propósito (RLS apagado) para simplificar el proyecto académico.

-- Bucket público para las fotos + permiso para subirlas
insert into storage.buckets (id, name, public) values ('productos', 'productos', true)
on conflict (id) do nothing;
create policy "fotos productos" on storage.objects for all to anon
  using (bucket_id = 'productos') with check (bucket_id = 'productos');

-- Datos iniciales (los 8 productos; las fotos se suben desde admin.html)
insert into categorias (nombre) values ('Casacas'),('Pantalones'),('Térmica'),('Accesorios');
insert into productos (categoria_id, nombre, precio, stock, etiqueta) values
 (1,'Casaca impermeable Cumbre',289,20,'Nuevo'),(1,'Casaca softshell Ruta',219,15,null),
 (2,'Pantalón de trekking Paso',169,25,null),(2,'Pantalón de escalada Roca',179,18,'Más vendido'),
 (3,'Polera térmica Base',99,30,null),(3,'Polo con filtro UV Sol',69,0,null),
 (4,'Gorro de lana Nevado',45,50,null),(4,'Guantes de agarre Grip',59,35,'Nuevo');
