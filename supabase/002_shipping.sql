-- MadeWhereFamous — automated courier delivery (Shiprocket)
alter table public.shops add column if not exists address_line text;
alter table public.shops add column if not exists city text;
alter table public.shops add column if not exists state text default 'Andhra Pradesh';
alter table public.shops add column if not exists pincode text;
alter table public.shops add column if not exists email text;
alter table public.shops add column if not exists shiprocket_pickup text;   -- pickup name registered in Shiprocket

alter table public.famous_foods add column if not exists weight_grams integer not null default 500;

alter table public.settings add column if not exists box_length_cm integer not null default 20;
alter table public.settings add column if not exists box_breadth_cm integer not null default 15;
alter table public.settings add column if not exists box_height_cm integer not null default 10;
alter table public.settings add column if not exists auto_ship boolean not null default true;

-- One shipment per shop in an order
create table if not exists public.shipments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  shop_id uuid not null references public.shops(id),
  sr_order_id text,
  sr_shipment_id text,
  awb text,
  courier text,
  status text not null default 'pending',   -- pending | booked | picked_up | in_transit | out_for_delivery | delivered | failed | cancelled
  last_update text,
  error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (order_id, shop_id)
);
create index if not exists shipments_awb on public.shipments(awb);
alter table public.shipments enable row level security;
drop policy if exists "shipments read" on public.shipments;
create policy "shipments read" on public.shipments for select using (
  public.is_admin() or exists (select 1 from public.orders o where o.id = order_id and o.customer_id = auth.uid()));

-- Razorpay Route: split each payment so the shop's share goes straight to the shop
alter table public.shops add column if not exists razorpay_account_id text;   -- linked account id, e.g. acc_XXXXXXXX
alter table public.order_items add column if not exists shop_price integer;     -- what the shop gets per unit (snapshot)

create table if not exists public.transfers (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  shop_id uuid not null references public.shops(id),
  amount integer not null,               -- rupees
  status text not null default 'scheduled', -- scheduled | processed | failed | manual (shop has no linked account: pay yourself)
  razorpay_transfer_id text,
  error text,
  created_at timestamptz not null default now(),
  unique (order_id, shop_id)
);
alter table public.transfers enable row level security;
drop policy if exists "transfers admin" on public.transfers;
create policy "transfers admin" on public.transfers for select using (public.is_admin());
