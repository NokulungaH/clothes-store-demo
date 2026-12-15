-- =============================================================
-- Clothes store prototype: database setup for Supabase
--
-- How to run: Supabase dashboard -> SQL Editor -> New query ->
-- paste this whole file -> Run. Safe to run again.
--
-- Before running: create your staff login first
-- (Authentication -> Users -> Add user -> Create new user,
--  tick "Auto Confirm User"), then change the email in the
-- LAST STEP at the bottom of this file.
--
-- Product names, colours and sizes live in the website code
-- (js/data.js). The database keeps prices, show/hide, stock,
-- orders and model applications.
-- =============================================================


-- ---------- Staff: who may use the admin ----------
create table if not exists public.staff (
  user_id uuid primary key references auth.users(id) on delete cascade
);
alter table public.staff enable row level security;   -- no policies: never readable from the website

create or replace function public.is_staff()
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (select 1 from public.staff where user_id = auth.uid());
$$;


-- ---------- Products: price and show/hide ----------
create table if not exists public.products (
  id     text primary key,
  price  numeric(10,2) check (price is null or price >= 0),   -- null = "Price TBC"
  hidden boolean not null default false
);

insert into public.products (id) values
  ('tee-essential-black'), ('tee-essential-white'), ('tee-oversized-sand'), ('tee-graphic-orange'),
  ('ts-classic-black'), ('ts-classic-grey'), ('ts-tapered-olive'), ('ts-fleece-navy'),
  ('cap-dad-black'), ('cap-snapback-lime'), ('cap-trucker-stone'), ('cap-dad-orange')
on conflict do nothing;


-- ---------- Stock per size (sample starting stock: 10) ----------
create table if not exists public.stock (
  product_id text not null references public.products(id) on delete cascade,
  size       text not null,
  qty        integer not null default 10 check (qty >= 0),
  primary key (product_id, size)
);

insert into public.stock (product_id, size)
select p.id, s.size
from public.products p
join (values
  ('tee', 'XS'), ('tee', 'S'), ('tee', 'M'), ('tee', 'L'), ('tee', 'XL'), ('tee', 'XXL'),
  ('ts', 'S'), ('ts', 'M'), ('ts', 'L'), ('ts', 'XL'), ('ts', 'XXL'),
  ('cap', 'One size')
) as s(prefix, size) on p.id like s.prefix || '-%'
on conflict do nothing;


-- ---------- Orders ----------
create sequence if not exists public.order_ref_seq start 1001;

create table if not exists public.orders (
  ref            text primary key default ('A' || nextval('public.order_ref_seq')),
  created_at     timestamptz not null default now(),
  user_id        uuid references auth.users(id) on delete set null,   -- null for guest checkout
  status         text not null default 'New',
  mode           text not null check (mode in ('pickup', 'delivery')),
  pay            text not null check (pay in ('online', 'counter-card', 'counter-cash', 'card', 'eft', 'qr')),
  paid           boolean not null default false,   -- no payment gateway yet: staff mark orders paid
  customer_name  text not null,
  customer_phone text not null,
  customer_email text not null,
  branch         text,
  address        text,
  lines          jsonb not null,                    -- [{id, size, qty, price}]
  total          numeric(10,2),                     -- null while any price is TBC
  sample         boolean not null default false
);
create index if not exists orders_user_idx on public.orders (user_id);
create index if not exists orders_created_idx on public.orders (created_at desc);


-- ---------- Model applications ----------
create sequence if not exists public.app_ref_seq start 1001;

create table if not exists public.applications (
  ref        text primary key default ('M' || nextval('public.app_ref_seq')),
  created_at timestamptz not null default now(),
  status     text not null default 'New'
             check (status in ('New', 'Shortlisted', 'Booked for shoot', 'Not this time')),
  name       text not null check (length(trim(name)) between 1 and 120),
  age        integer not null check (age between 16 and 99),
  guardian   boolean not null default false,
  email      text not null check (length(email) between 3 and 200),
  phone      text not null check (length(phone) between 1 and 40),
  height     integer check (height between 100 and 230),
  size       text check (length(size) <= 10),
  social     text check (length(social) <= 120),
  about      text check (length(about) <= 2000),
  photos     integer not null default 0 check (photos between 0 and 10),
  check (age >= 18 or guardian)
);


-- ---------- Row level security ----------
alter table public.products     enable row level security;
alter table public.stock        enable row level security;
alter table public.orders       enable row level security;
alter table public.applications enable row level security;

drop policy if exists "Anyone can read products" on public.products;
create policy "Anyone can read products" on public.products
  for select to anon, authenticated using (true);
drop policy if exists "Staff edit products" on public.products;
create policy "Staff edit products" on public.products
  for update to authenticated using (public.is_staff()) with check (public.is_staff());

drop policy if exists "Anyone can read stock" on public.stock;
create policy "Anyone can read stock" on public.stock
  for select to anon, authenticated using (true);
drop policy if exists "Staff edit stock" on public.stock;
create policy "Staff edit stock" on public.stock
  for update to authenticated using (public.is_staff()) with check (public.is_staff());

-- Orders are created and changed only through the functions below.
drop policy if exists "Buyers see own orders, staff see all" on public.orders;
create policy "Buyers see own orders, staff see all" on public.orders
  for select to authenticated using (user_id = auth.uid() or public.is_staff());

drop policy if exists "Anyone can apply" on public.applications;
create policy "Anyone can apply" on public.applications
  for insert to anon, authenticated with check (status = 'New');
drop policy if exists "Staff read applications" on public.applications;
create policy "Staff read applications" on public.applications
  for select to authenticated using (public.is_staff());
drop policy if exists "Staff update applications" on public.applications;
create policy "Staff update applications" on public.applications
  for update to authenticated using (public.is_staff()) with check (public.is_staff());

grant usage on sequence public.app_ref_seq to anon, authenticated;


-- ---------- place_order: checks stock, takes it off, saves the order ----------
-- Prices come from the database, never from the browser.
create or replace function public.place_order(
  p_mode text, p_pay text,
  p_name text, p_phone text, p_email text,
  p_branch text, p_address text,
  p_items jsonb,                 -- [{id, size, qty}]
  p_sample boolean default false
) returns text
language plpgsql security definer set search_path = public
as $$
declare
  it      jsonb;
  v_qty   integer;
  v_have  integer;
  v_price numeric;
  v_total numeric := 0;
  v_tbc   boolean := false;
  v_lines jsonb := '[]'::jsonb;
  v_ref   text;
begin
  if p_sample and not public.is_staff() then
    raise exception 'Only staff can add sample orders';
  end if;
  if p_mode not in ('pickup', 'delivery') then raise exception 'Invalid delivery option'; end if;
  if (p_mode = 'pickup'   and p_pay not in ('online', 'counter-card', 'counter-cash'))
  or (p_mode = 'delivery' and p_pay not in ('card', 'eft', 'qr')) then
    raise exception 'Invalid payment option';
  end if;
  if coalesce(trim(p_name), '') = '' or coalesce(trim(p_phone), '') = ''
     or coalesce(p_email, '') !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$' then
    raise exception 'Missing contact details';
  end if;
  if p_mode = 'pickup'   and coalesce(trim(p_branch), '')  = '' then raise exception 'Choose a branch'; end if;
  if p_mode = 'delivery' and coalesce(trim(p_address), '') = '' then raise exception 'Enter a delivery address'; end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) not between 1 and 20 then
    raise exception 'Your cart is empty or too large';
  end if;

  for it in select value from jsonb_array_elements(p_items) loop
    v_qty := (it ->> 'qty')::integer;
    if v_qty is null or v_qty < 1 or v_qty > 10 then raise exception 'Invalid quantity'; end if;

    select s.qty, p.price into v_have, v_price
      from public.stock s join public.products p on p.id = s.product_id
     where s.product_id = it ->> 'id' and s.size = it ->> 'size' and not p.hidden
       for update of s;
    if not found then raise exception 'Item no longer available'; end if;
    if v_have < v_qty then
      raise exception 'OUT_OF_STOCK|%|%|%', it ->> 'id', it ->> 'size', v_have;
    end if;

    update public.stock set qty = qty - v_qty
     where product_id = it ->> 'id' and size = it ->> 'size';

    if v_price is null then v_tbc := true; else v_total := v_total + v_price * v_qty; end if;
    v_lines := v_lines || jsonb_build_object('id', it ->> 'id', 'size', it ->> 'size', 'qty', v_qty, 'price', v_price);
  end loop;

  insert into public.orders
    (user_id, mode, pay, customer_name, customer_phone, customer_email, branch, address, lines, total, sample)
  values (
    case when p_sample then null else auth.uid() end,
    p_mode, p_pay,
    left(trim(p_name), 120), left(trim(p_phone), 40), lower(left(trim(p_email), 200)),
    case when p_mode = 'pickup'   then left(trim(p_branch), 60)   end,
    case when p_mode = 'delivery' then left(trim(p_address), 300) end,
    v_lines,
    case when v_tbc then null else v_total end,
    p_sample
  )
  returning ref into v_ref;

  return v_ref;
end;
$$;


-- ---------- Staff: change order status (cancelling puts stock back) ----------
create or replace function public.set_order_status(p_ref text, p_status text)
returns void
language plpgsql security definer set search_path = public
as $$
declare
  o      public.orders;
  it     jsonb;
  v_have integer;
begin
  if not public.is_staff() then raise exception 'Staff only'; end if;

  select * into o from public.orders where ref = p_ref for update;
  if not found then raise exception 'Order not found'; end if;

  if not ((o.mode = 'pickup'   and p_status in ('New', 'Being packed', 'Ready to collect', 'Collected', 'Cancelled'))
       or (o.mode = 'delivery' and p_status in ('New', 'Being packed', 'Shipped', 'Delivered', 'Cancelled'))) then
    raise exception 'Invalid status';
  end if;

  if o.status <> 'Cancelled' and p_status = 'Cancelled' then
    for it in select value from jsonb_array_elements(o.lines) loop
      update public.stock set qty = qty + (it ->> 'qty')::integer
       where product_id = it ->> 'id' and size = it ->> 'size';
    end loop;
  elsif o.status = 'Cancelled' and p_status <> 'Cancelled' then
    for it in select value from jsonb_array_elements(o.lines) loop
      select qty into v_have from public.stock
       where product_id = it ->> 'id' and size = it ->> 'size' for update;
      if v_have is null or v_have < (it ->> 'qty')::integer then
        raise exception 'OUT_OF_STOCK|%|%|%', it ->> 'id', it ->> 'size', coalesce(v_have, 0);
      end if;
      update public.stock set qty = qty - (it ->> 'qty')::integer
       where product_id = it ->> 'id' and size = it ->> 'size';
    end loop;
  end if;

  update public.orders set status = p_status where ref = p_ref;
end;
$$;


-- ---------- Staff: mark a counter order as paid ----------
create or replace function public.mark_paid(p_ref text)
returns void
language plpgsql security definer set search_path = public
as $$
begin
  if not public.is_staff() then raise exception 'Staff only'; end if;
  update public.orders set paid = true where ref = p_ref;
end;
$$;


-- ---------- Staff: reset demo data (remove before going live) ----------
create or replace function public.reset_demo()
returns void
language plpgsql security definer set search_path = public
as $$
begin
  if not public.is_staff() then raise exception 'Staff only'; end if;
  delete from public.orders where true;
  delete from public.applications where true;
  update public.stock set qty = 10 where true;
  update public.products set price = null, hidden = false where true;
end;
$$;


-- ---------- Who may call which function ----------
revoke all on function public.place_order(text, text, text, text, text, text, text, jsonb, boolean) from public;
grant execute on function public.place_order(text, text, text, text, text, text, text, jsonb, boolean) to anon, authenticated;

revoke all on function public.set_order_status(text, text) from public, anon;
revoke all on function public.mark_paid(text)               from public, anon;
revoke all on function public.reset_demo()                  from public, anon;
grant execute on function public.set_order_status(text, text) to authenticated;
grant execute on function public.mark_paid(text)               to authenticated;
grant execute on function public.reset_demo()                  to authenticated;


-- =============================================================
-- LAST STEP: make your staff login an admin.
-- Create the user first (Authentication -> Users -> Add user,
-- tick "Auto Confirm User"), then put that email below.
-- =============================================================
insert into public.staff (user_id)
select id from auth.users where lower(email) = lower('staff@example.com')   -- <- change this email
on conflict do nothing;

select case
  when exists (select 1 from public.staff)
  then 'Done: staff login is set up.'
  else 'Tables created, but no staff yet: create the user, change the email above, and run again.'
end as result;
