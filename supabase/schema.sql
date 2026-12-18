-- MadeWhereFamous — Phase 1 schema
-- Run this whole file once in Supabase: Dashboard → SQL Editor → New query → paste → Run.

create extension if not exists "pgcrypto";

-- ───────────── Profiles (one per auth user) ─────────────
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  phone text,
  email text,
  role text not null default 'customer' check (role in ('customer','shop','rider','admin')),
  created_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name, email, phone)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name'), new.email, new.phone)
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
for each row execute function public.handle_new_user();

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

-- ───────────── Towns & famous foods ─────────────
create table if not exists public.towns (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  district text,
  created_at timestamptz not null default now()
);

create table if not exists public.famous_foods (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,                 -- e.g. "Pootharekulu"
  town_id uuid not null references public.towns(id),
  description text,
  unit text not null default '1 box',  -- e.g. "Box of 10"
  customer_price integer not null check (customer_price >= 0),  -- rupees
  image_url text,
  in_carousel boolean not null default true,
  visible boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

-- ───────────── Shops ─────────────
create table if not exists public.shops (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  owner_name text,
  owner_id uuid references public.profiles(id),
  phone text,
  town_id uuid not null references public.towns(id),
  address text,
  lat double precision,
  lng double precision,
  story text,
  since_year integer,
  image_url text,
  upi_id text,
  rating numeric(2,1) not null default 0,
  status text not null default 'pending' check (status in ('pending','approved','rejected','paused')),
  created_at timestamptz not null default now()
);

-- What each shop sells and at what price (shop_price = what we pay the shop)
create table if not exists public.shop_products (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id) on delete cascade,
  food_id uuid not null references public.famous_foods(id) on delete cascade,
  shop_price integer not null check (shop_price >= 0),
  in_stock boolean not null default true,
  unique (shop_id, food_id)
);

-- ───────────── Addresses ─────────────
create table if not exists public.addresses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  label text default 'Home',
  lat double precision not null,
  lng double precision not null,
  map_address text,
  flat text not null,
  landmark text,
  receiver_name text,
  receiver_phone text not null,
  created_at timestamptz not null default now()
);

-- ───────────── Orders ─────────────
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_no text not null unique default ('MWF' || to_char(now(),'YYMMDD') || lpad((floor(random()*10000))::text,4,'0')),
  customer_id uuid references public.profiles(id),   -- null = guest checkout
  address jsonb not null,             -- snapshot of the address at order time
  items_total integer not null,
  delivery_fee integer not null,
  grand_total integer not null,
  payment_status text not null default 'pending' check (payment_status in ('pending','paid','failed','refunded')),
  razorpay_order_id text unique,
  razorpay_payment_id text,
  status text not null default 'awaiting_payment'
    check (status in ('awaiting_payment','placed','rider_assigned','reached_shop','picked_up','in_transit','out_for_delivery','delivered','cancelled')),
  assigned_shop_id uuid references public.shops(id),
  created_at timestamptz not null default now(),
  paid_at timestamptz
);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  food_id uuid not null references public.famous_foods(id),
  shop_id uuid references public.shops(id),   -- null = "any partner shop" (admin assigns)
  name text not null,
  unit_price integer not null,
  quantity integer not null check (quantity > 0)
);

-- Every status change with time (full timeline comes in Phase 4)
create table if not exists public.order_events (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  status text not null,
  place text,
  note text,
  created_at timestamptz not null default now()
);

create table if not exists public.settings (
  id integer primary key default 1 check (id = 1),
  delivery_fee integer not null default 40,
  free_delivery_above integer not null default 800,
  cities text[] not null default array['Hyderabad']
);
insert into public.settings (id) values (1) on conflict (id) do nothing;

-- ───────────── Row level security ─────────────
alter table public.profiles enable row level security;
alter table public.towns enable row level security;
alter table public.famous_foods enable row level security;
alter table public.shops enable row level security;
alter table public.shop_products enable row level security;
alter table public.addresses enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.order_events enable row level security;
alter table public.settings enable row level security;

-- profiles
drop policy if exists "own profile read" on public.profiles;
create policy "own profile read" on public.profiles for select using (id = auth.uid() or public.is_admin());
drop policy if exists "own profile update" on public.profiles;
create policy "own profile update" on public.profiles for update using (id = auth.uid())
  with check (id = auth.uid() and role = (select role from public.profiles p where p.id = auth.uid()));

-- public catalogue
drop policy if exists "towns public" on public.towns;
create policy "towns public" on public.towns for select using (true);
drop policy if exists "foods public" on public.famous_foods;
create policy "foods public" on public.famous_foods for select using (visible or public.is_admin());
drop policy if exists "shops public" on public.shops;
create policy "shops public" on public.shops for select using (status = 'approved' or public.is_admin());
drop policy if exists "settings public" on public.settings;
create policy "settings public" on public.settings for select using (true);
-- shop prices are private: customers never see shop_price
drop policy if exists "shop products admin" on public.shop_products;
create policy "shop products admin" on public.shop_products for select using (public.is_admin());

-- admin writes on catalogue
drop policy if exists "admin towns" on public.towns;
create policy "admin towns" on public.towns for all using (public.is_admin()) with check (public.is_admin());
drop policy if exists "admin foods" on public.famous_foods;
create policy "admin foods" on public.famous_foods for all using (public.is_admin()) with check (public.is_admin());
drop policy if exists "admin shops" on public.shops;
create policy "admin shops" on public.shops for all using (public.is_admin()) with check (public.is_admin());
drop policy if exists "admin shop products" on public.shop_products;
create policy "admin shop products" on public.shop_products for all using (public.is_admin()) with check (public.is_admin());
drop policy if exists "admin settings" on public.settings;
create policy "admin settings" on public.settings for update using (public.is_admin());

-- addresses: own only
drop policy if exists "own addresses" on public.addresses;
create policy "own addresses" on public.addresses for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- orders: customers read their own; all writes go through the server (service role)
drop policy if exists "own orders" on public.orders;
create policy "own orders" on public.orders for select using (customer_id = auth.uid() or public.is_admin());
drop policy if exists "own order items" on public.order_items;
create policy "own order items" on public.order_items for select using (
  exists (select 1 from public.orders o where o.id = order_id and (o.customer_id = auth.uid() or public.is_admin())));
drop policy if exists "own order events" on public.order_events;
create policy "own order events" on public.order_events for select using (
  exists (select 1 from public.orders o where o.id = order_id and (o.customer_id = auth.uid() or public.is_admin())));
drop policy if exists "admin orders" on public.orders;
create policy "admin orders" on public.orders for update using (public.is_admin());
drop policy if exists "admin order events" on public.order_events;
create policy "admin order events" on public.order_events for insert with check (public.is_admin());

-- Public view: which foods each approved shop sells (without shop_price)
create or replace view public.shop_menu with (security_invoker = false) as
  select sp.shop_id, sp.food_id, sp.in_stock
  from public.shop_products sp
  join public.shops s on s.id = sp.shop_id and s.status = 'approved';
grant select on public.shop_menu to anon, authenticated;

-- ───────────── Starter data ─────────────
insert into public.towns (name, district) values
  ('Atreyapuram', 'Konaseema'),
  ('Tapeswaram', 'East Godavari'),
  ('Bandar', 'Krishna'),
  ('Kakinada', 'Kakinada')
on conflict (name) do nothing;

insert into public.famous_foods (slug, name, town_id, description, unit, customer_price, sort_order)
select v.slug, v.name, t.id, v.description, v.unit, v.price, v.sort
from (values
  ('atreyapuram-pootharekulu-sugar','Pootharekulu (Sugar & Ghee)','Atreyapuram','Paper-thin rice sheets layered with sugar and pure ghee.','Box of 10',410,1),
  ('atreyapuram-pootharekulu-jaggery','Pootharekulu (Jaggery)','Atreyapuram','The classic jaggery version, rich and earthy.','Box of 10',430,2),
  ('atreyapuram-pootharekulu-dryfruit','Pootharekulu (Dry Fruit)','Atreyapuram','Loaded with cashew, almond and pista.','Box of 10',560,3),
  ('tapeswaram-kaja','Madatha Kaja','Tapeswaram','Flaky, layered and soaked in sugar syrup.','500 g',380,4),
  ('bandar-laddu','Laddu','Bandar','Soft besan laddu from Machilipatnam.','500 g',360,5),
  ('kakinada-kaja','Kotaiah Kaja','Kakinada','The juicy, syrup-filled kaja Kakinada is famous for.','500 g',340,6)
) as v(slug,name,town,description,unit,price,sort)
join public.towns t on t.name = v.town
on conflict (slug) do nothing;

-- After you sign in once, make yourself admin (replace the email):
-- update public.profiles set role = 'admin' where email = 'subhodaya.r@gmail.com';
