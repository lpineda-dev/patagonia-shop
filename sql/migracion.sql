drop table if exists pagos;

create sequence if not exists pedidos_numero_seq;
alter table pedidos add column if not exists numero_pedido text unique
  default ('PAT' || lpad(nextval('pedidos_numero_seq')::text, 6, '0'));
alter table pedidos add column if not exists metodo_pago text
  check (metodo_pago in ('tarjeta','yape','plin','contraentrega'));
alter table pedidos add column if not exists referencia_pago text;
alter table pedidos alter column estado set default 'pendiente';
