create table admins(user_id uuid primary key references auth.users on delete cascade);
alter table admins enable row level security;
create function is_admin() returns boolean language sql stable security definer set search_path=public as
$$ select exists(select 1 from admins where user_id=auth.uid()) $$;

do $$ declare t text; begin
  foreach t in array array['categories','products','customers','orders','order_items','support_requests'] loop
    execute format('create policy admin_read on %I for select to authenticated using (is_admin())', t);
  end loop; end $$;
create policy admin_update on orders for update to authenticated using (is_admin()) with check (is_admin());
create policy admin_update on products for update to authenticated using (is_admin()) with check (is_admin());
create policy admin_update on support_requests for update to authenticated using (is_admin()) with check (is_admin());
revoke update on orders, products, support_requests from anon, authenticated;
grant update(order_status) on orders to authenticated;
grant update(is_available, price) on products to authenticated;
grant update(status) on support_requests to authenticated;

create function track_order(p_number text, p_phone text) returns json language sql stable security definer set search_path=public as $$
  select json_build_object('order_number',o.order_number,'date',o.created_at::date,'total',o.total,'status',o.order_status,
    'items',(select json_agg(i.quantity||' × '||i.product_name) from order_items i where i.order_id=o.id))
  from orders o where o.order_number=upper(trim(p_number)) and o.customer_phone=trim(p_phone) $$;

-- at most 5 ordering links per WhatsApp number per hour (links live 30 minutes)
create function limit_sessions() returns trigger language plpgsql set search_path=public as $$
begin
  if (select count(*) from sessions where wa_phone=new.wa_phone and expires_at > now() - interval '30 minutes') >= 5
  then raise exception 'rate limit'; end if;
  return new;
end $$;
create trigger sessions_limit before insert on sessions for each row execute function limit_sessions();
