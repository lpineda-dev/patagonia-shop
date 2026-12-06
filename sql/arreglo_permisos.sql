alter table categorias disable row level security;
alter table productos disable row level security;
alter table clientes disable row level security;
alter table pedidos disable row level security;
alter table detalle_pedido disable row level security;

grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on all tables in schema public to anon, authenticated;
grant usage, select on all sequences in schema public to anon, authenticated;

select (select count(*) from categorias) as categorias, (select count(*) from productos) as productos;
