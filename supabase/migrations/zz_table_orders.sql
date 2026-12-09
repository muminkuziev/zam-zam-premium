-- QR table ordering: 12 dining tables with secret tokens, a server-side price list,
-- orders placed only through place_order() (anon), read/updated only by admins.

create table public.dining_tables (
  no int primary key check (no between 1 and 999),
  token text not null unique default translate(encode(extensions.gen_random_bytes(12), 'base64'), '+/', '-_'),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);
insert into public.dining_tables(no) select generate_series(1, 12);

-- Prices the server trusts (guests' prices are ignored). Seeded from the sample menu
-- (site/menu-demo/data.js); replace with the real menu later.
create table public.order_catalog (
  key text primary key,
  name text not null,
  price_pln numeric(10,2) not null check (price_pln >= 0),
  unit text,
  is_available boolean not null default true,
  updated_at timestamptz not null default now()
);
insert into public.order_catalog(key, name, price_pln, unit) values
('toy-oshi','To‘y oshi',46,''),
('samarqand-oshi','Samarqand oshi',48,''),
('xiva-oshi','Bayram oshi',52,''),
('choyxona-oshi','Choyxona oshi',89,''),
('lagmon','Qovurma lag‘mon',42,''),
('qoy-shashlik','Qo‘y go‘shti shashlik',19,'1 six'),
('mol-shashlik','Mol go‘shti shashlik',18,'1 six'),
('tovuq-shashlik','Tovuq shashlik',15,'1 six'),
('qozon-kabob','Qozon kabob',49,''),
('tandir-somsa','Tandir somsa',14,'1 dona'),
('uchburchak-somsa','Go‘shtli somsa',12,'1 dona'),
('kok-somsa','Ko‘k somsa',11,'1 dona'),
('manti','Manti',38,'5 dona'),
('qaymoqli-manti','Qaymoqli manti',40,'1 porsiya'),
('issiq-salat','Issiq sabzavot salati',26,''),
('achchiq-chuchuk','Achchiq-chuchuk',18,''),
('bahor-salati','Bahor salati',19,''),
('patir','Patir non',12,'1 dona'),
('tandir-non','Tandir non',8,'1 dona'),
('kok-choy','Ko‘k choy',12,'choynak'),
('mevali-choy','Mevali choy',19,'choynak'),
('kompot','Uy kompoti',10,'stakan'),
('limonad','Uy limonadi',22,'1 l');

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  table_no int not null references public.dining_tables(no),
  items jsonb not null check (jsonb_typeof(items) = 'array'),
  total_pln numeric(10,2) not null,
  note text check (char_length(note) <= 300),
  status text not null default 'new' check (status in ('new','preparing','served','cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index orders_created_idx on public.orders(created_at desc);
create index orders_table_idx on public.orders(table_no, created_at desc);

alter table public.dining_tables enable row level security;
alter table public.order_catalog enable row level security;
alter table public.orders enable row level security;

create policy "admins manage tables" on public.dining_tables for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "public reads catalog" on public.order_catalog for select to anon, authenticated using (true);
create policy "admins manage catalog" on public.order_catalog for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admins read orders" on public.orders for select to authenticated using (public.is_admin());
create policy "admins update orders" on public.orders for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admins delete orders" on public.orders for delete to authenticated using (public.is_admin());

create or replace function public.orders_touch() returns trigger language plpgsql set search_path = public as $$
begin new.updated_at := now(); return new; end $$;
create trigger orders_touch before update on public.orders for each row execute function public.orders_touch();

-- Guest: which table does this QR token belong to? (null if unknown/inactive)
create or replace function public.table_by_token(p_token text) returns int
language sql stable security definer set search_path = public as $$
  select no from dining_tables where token = p_token and is_active;
$$;

-- Guest: place an order. p_items = [{"key":"toy-oshi","qty":2}, ...]
create or replace function public.place_order(p_token text, p_items jsonb, p_note text default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_table int; v_lines jsonb; v_total numeric; v_bad int; v_recent int; v_id uuid; v_n int;
begin
  select no into v_table from dining_tables where token = p_token and is_active;
  if v_table is null then raise exception 'invalid_table'; end if;
  if p_items is null or jsonb_typeof(p_items) <> 'array' then raise exception 'invalid_items'; end if;
  v_n := jsonb_array_length(p_items);
  if v_n = 0 or v_n > 40 then raise exception 'invalid_items'; end if;
  if char_length(coalesce(p_note, '')) > 300 then raise exception 'note_too_long'; end if;

  select count(*) into v_recent from orders where table_no = v_table and created_at > now() - interval '10 minutes';
  if v_recent >= 6 then raise exception 'too_many_requests'; end if;

  with req as (
    select e->>'key' as key,
           case when (e->>'qty') ~ '^\d{1,2}$' then (e->>'qty')::int else 0 end as qty
    from jsonb_array_elements(p_items) e
  ), agg as (select key, sum(qty) qty from req group by key)
  select count(*) filter (where c.key is null or not c.is_available or a.qty < 1 or a.qty > 30),
         jsonb_agg(jsonb_build_object('key', a.key, 'name', c.name, 'unit', c.unit, 'price', c.price_pln, 'qty', a.qty) order by c.name)
           filter (where c.key is not null),
         sum(c.price_pln * a.qty)
    into v_bad, v_lines, v_total
  from agg a left join order_catalog c on c.key = a.key;
  if v_bad > 0 then raise exception 'invalid_items'; end if;

  insert into orders(table_no, items, total_pln, note)
  values (v_table, v_lines, v_total, nullif(trim(p_note), ''))
  returning id into v_id;
  return jsonb_build_object('id', v_id, 'table', v_table, 'total', v_total);
end $$;

-- Guest: status of an order they placed from this table.
create or replace function public.order_status(p_id uuid, p_token text) returns text
language sql stable security definer set search_path = public as $$
  select o.status from orders o join dining_tables t on t.no = o.table_no
  where o.id = p_id and t.token = p_token;
$$;

revoke all on function public.place_order(text, jsonb, text) from public;
revoke all on function public.table_by_token(text) from public;
revoke all on function public.order_status(uuid, text) from public;
grant execute on function public.place_order(text, jsonb, text) to anon, authenticated;
grant execute on function public.table_by_token(text) to anon, authenticated;
grant execute on function public.order_status(uuid, text) to anon, authenticated;
revoke execute on function public.orders_touch() from public, anon, authenticated;

alter publication supabase_realtime add table public.orders;
update public.order_catalog set unit = null where unit = '';
