-- ==========================================================
--  IkaePhones · Configuración de Supabase
--  Pega todo esto en Supabase → SQL Editor → Run
-- ==========================================================

-- Tabla de celulares
create table if not exists productos (
  id          bigint generated always as identity primary key,
  nombre      text not null,
  detalle     text,
  estado      text check (estado in ('nuevo','seminuevo')),
  precio_usd  numeric not null default 0,
  stock       integer not null default 0,
  imagen_url  text,
  visible     boolean not null default true,
  orden       integer not null default 0,
  creado      timestamptz not null default now()
);

-- Ajustes (tipo de cambio)
create table if not exists ajustes (
  id           int primary key default 1,
  modo         text not null default 'auto' check (modo in ('auto','manual')),
  tipo_cambio  numeric,
  actualizado  timestamptz default now()
);
insert into ajustes (id, modo, tipo_cambio) values (1, 'auto', 12.00)
on conflict (id) do nothing;

-- Seguridad: cualquiera puede VER, solo usuarios con sesión pueden CAMBIAR
alter table productos enable row level security;
alter table ajustes  enable row level security;

drop policy if exists "ver productos" on productos;
drop policy if exists "editar productos" on productos;
drop policy if exists "ver ajustes" on ajustes;
drop policy if exists "editar ajustes" on ajustes;

create policy "ver productos"   on productos for select using (true);
create policy "editar productos" on productos for all to authenticated using (true) with check (true);
create policy "ver ajustes"     on ajustes  for select using (true);
create policy "editar ajustes"  on ajustes  for all to authenticated using (true) with check (true);

-- Carpeta pública para las fotos
insert into storage.buckets (id, name, public) values ('productos', 'productos', true)
on conflict (id) do nothing;

drop policy if exists "ver fotos" on storage.objects;
drop policy if exists "subir fotos" on storage.objects;
drop policy if exists "cambiar fotos" on storage.objects;
drop policy if exists "borrar fotos" on storage.objects;

create policy "ver fotos"     on storage.objects for select using (bucket_id = 'productos');
create policy "subir fotos"   on storage.objects for insert to authenticated with check (bucket_id = 'productos');
create policy "cambiar fotos" on storage.objects for update to authenticated using (bucket_id = 'productos');
create policy "borrar fotos"  on storage.objects for delete to authenticated using (bucket_id = 'productos');

-- Modelos iniciales: del iPhone 18 Pro Max al iPhone 13
-- (después cambias estado, stock y fotos desde el panel /admin)
insert into productos (nombre, orden, stock)
select 'iPhone ' || n || v.suf, (18 - n) * 3 + v.o, 1
from generate_series(13, 18) as n,
     (values (' Pro Max', 1), (' Pro', 2), ('', 3)) as v(suf, o)
where not (n = 18 and v.suf = '')  -- el iPhone 18 normal no existe
  and not exists (select 1 from productos);

-- ==========================================================
--  Seguridad extra: solo los ADMINISTRADORES pueden editar
--  (el primer usuario que crees queda como administrador)
-- ==========================================================
create table if not exists public.administradores (
  user_id uuid primary key references auth.users(id) on delete cascade,
  creado timestamptz not null default now()
);
alter table public.administradores enable row level security;
create policy "ver mi registro" on public.administradores for select to authenticated using (user_id = (select auth.uid()));

create or replace function public.es_admin() returns boolean
language sql stable security invoker set search_path = '' as $$
  select exists (select 1 from public.administradores where user_id = (select auth.uid()));
$$;

drop policy "editar productos" on public.productos;
drop policy "editar ajustes" on public.ajustes;
create policy "admin inserta productos" on public.productos for insert to authenticated with check ((select public.es_admin()));
create policy "admin cambia productos"  on public.productos for update to authenticated using ((select public.es_admin())) with check ((select public.es_admin()));
create policy "admin borra productos"   on public.productos for delete to authenticated using ((select public.es_admin()));
create policy "admin inserta ajustes"   on public.ajustes for insert to authenticated with check ((select public.es_admin()));
create policy "admin cambia ajustes"    on public.ajustes for update to authenticated using ((select public.es_admin())) with check ((select public.es_admin()));

drop policy "subir fotos" on storage.objects;
drop policy "cambiar fotos" on storage.objects;
drop policy "borrar fotos" on storage.objects;
create policy "admin sube fotos"   on storage.objects for insert to authenticated with check (bucket_id = 'productos' and (select public.es_admin()));
create policy "admin cambia fotos" on storage.objects for update to authenticated using (bucket_id = 'productos' and (select public.es_admin()));
create policy "admin borra fotos"  on storage.objects for delete to authenticated using (bucket_id = 'productos' and (select public.es_admin()));

create or replace function public.primer_admin() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.administradores) then
    insert into public.administradores (user_id) values (new.id);
  end if;
  return new;
end;
$$;
revoke execute on function public.primer_admin() from public, anon, authenticated;
create trigger primer_admin after insert on auth.users
for each row execute function public.primer_admin();
