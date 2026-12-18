create table categories(id uuid primary key default gen_random_uuid(), name text not null, slug text unique not null, image_url text, is_active boolean default true, created_at timestamptz default now());
create table products(id uuid primary key default gen_random_uuid(), category_id uuid not null references categories, name text not null, slug text unique not null, description text, price numeric not null check(price>0), image_url text, is_available boolean default true, is_featured boolean default false, created_at timestamptz default now(), updated_at timestamptz default now());
create table customers(id uuid primary key default gen_random_uuid(), name text not null, phone text unique not null, created_at timestamptz default now());
create sequence order_seq start 10001;
create table orders(id uuid primary key default gen_random_uuid(), order_number text unique not null default 'TR-'||nextval('order_seq'), customer_id uuid references customers, customer_name text, customer_phone text, wa_phone text not null, delivery_type text, delivery_address text, notes text, subtotal numeric, delivery_fee numeric, total numeric, payment_status text default 'demo_paid', order_status text default 'confirmed' check(order_status in('pending','confirmed','preparing','ready','completed','cancelled')), created_at timestamptz default now(), updated_at timestamptz default now());
create table order_items(id uuid primary key default gen_random_uuid(), order_id uuid not null references orders on delete cascade, product_id uuid references products, product_name text, quantity int check(quantity>0), unit_price numeric, subtotal numeric);
create table sessions(token_hash text primary key, wa_phone text not null, expires_at timestamptz not null, used_at timestamptz);
create table chat_state(wa_phone text primary key, state text);
create table processed_messages(sid text primary key, created_at timestamptz default now());
create table support_requests(id bigint generated always as identity primary key, wa_phone text, message text, status text default 'open', created_at timestamptz default now());

do $$ declare t text; begin
  foreach t in array array['categories','products','customers','orders','order_items','sessions','chat_state','processed_messages','support_requests'] loop
    execute format('alter table %I enable row level security', t);
  end loop; end $$;
create policy read_categories on categories for select using (is_active);
create policy read_products on products for select using (is_available);

create function create_order(p_hash text, p_name text, p_contact text, p_type text, p_address text, p_notes text, p_items jsonb)
returns orders language plpgsql security definer set search_path=public as $$
declare s sessions; o orders; c uuid; sub numeric; n int; fee numeric;
begin
  select * into s from sessions where token_hash=p_hash and used_at is null and expires_at>now() for update;
  if not found then raise exception 'Your ordering link has expired. Reply 1 on WhatsApp for a new one.'; end if;
  if length(trim(coalesce(p_name,'')))<2 or coalesce(p_contact,'') !~ '^\+?[0-9]{9,15}$'
     or p_type not in('delivery','pickup') or (p_type='delivery' and length(trim(coalesce(p_address,'')))<3)
    then raise exception 'Check your name, number and address.'; end if;
  if jsonb_array_length(p_items) not between 1 and 20 then raise exception 'Your cart is not valid.'; end if;
  select count(*), sum(p.price*(i->>'qty')::int) into n, sub from jsonb_array_elements(p_items) i
    join products p on p.slug=i->>'slug' and p.is_available where (i->>'qty')::int between 1 and 20;
  if n<>jsonb_array_length(p_items) then raise exception 'A dish in your cart is unavailable.'; end if;
  fee := case when p_type='delivery' then 3000 else 0 end;
  insert into customers(name,phone) values(p_name,s.wa_phone) on conflict(phone) do update set name=excluded.name returning id into c;
  insert into orders(customer_id,customer_name,customer_phone,wa_phone,delivery_type,delivery_address,notes,subtotal,delivery_fee,total)
    values(c,p_name,p_contact,s.wa_phone,p_type,p_address,left(p_notes,300),sub,fee,sub+fee) returning * into o;
  insert into order_items(order_id,product_id,product_name,quantity,unit_price,subtotal)
    select o.id,p.id,p.name,(i->>'qty')::int,p.price,p.price*(i->>'qty')::int from jsonb_array_elements(p_items) i join products p on p.slug=i->>'slug';
  update sessions set used_at=now() where token_hash=p_hash;
  return o;
end $$;
revoke all on function create_order from public, anon, authenticated;
grant execute on function create_order to service_role;
