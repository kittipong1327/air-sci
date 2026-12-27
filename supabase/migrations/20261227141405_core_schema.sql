-- AIR-SCI: ฐานข้อมูลเครื่องปรับอากาศ คณะวิทยาศาสตร์และเทคโนโลยี
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to anon, authenticated, service_role;
alter default privileges in schema private revoke execute on functions from public;
alter default privileges in schema public revoke execute on functions from public, anon, authenticated;
alter default privileges in schema public revoke all on tables from anon, authenticated;

create function public.today_th() returns date language sql stable set search_path = ''
as $$ select (now() at time zone 'Asia/Bangkok')::date $$;

-- ปีงบประมาณ พ.ศ. (1 ต.ค. - 30 ก.ย.)
create function public.thai_fiscal_year(d date) returns integer language sql immutable set search_path = ''
as $$ select (extract(year from d)::int + 543 + case when extract(month from d) >= 10 then 1 else 0 end) $$;

create table public.buildings (
  id smallint generated always as identity primary key,
  code text not null unique check (code ~ '^ST[0-9]+$'),
  name text not null,
  floors smallint[] not null
);
insert into public.buildings (code, name, floors) values
  ('ST1', 'อาคารคณะวิทยาศาสตร์', '{1,2,3,4,5,6,7,8,9}'),
  ('ST2', 'อาคารสถาบันวิจัยเคมี', '{1,2,3,4}'),
  ('ST3', 'อาคารโรงงานต้นแบบ', '{1,2,3,4}'),
  ('ST4', 'อาคารโรงเก็บสาร', '{1}'),
  ('ST5', 'อาคารสื่อสารมวลชน ชั้น 7', '{7}');

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  full_name text not null,
  role text not null check (role in ('admin', 'technician', 'viewer')),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create function private.my_role() returns text language sql stable security definer set search_path = ''
as $$ select role from public.profiles where id = (select auth.uid()) and active $$;

create table public.ac_units (
  id bigint generated always as identity primary key,
  code text not null generated always as ('AC-' || case when id < 10000 then lpad(id::text, 4, '0') else id::text end) stored unique,
  qr_token text not null unique default substr(replace(gen_random_uuid()::text, '-', ''), 1, 12),
  asset_no text check (asset_no <> ''),
  building_id smallint not null references public.buildings (id),
  floor smallint not null,
  room_no text check (room_no ~ '^[0-9]{3}$'),
  room_name text,
  position_note text,
  outdoor_location text,
  brand text not null check (brand <> ''),
  model text,
  ac_type text not null check (ac_type in ('wall','ceiling','cassette','floor','ducted','vrf','window','portable','other')),
  btu integer not null check (btu between 1000 and 2000000),
  phase smallint not null default 1 check (phase in (1, 3)),
  voltage smallint not null default 220 check (voltage between 100 and 480),
  breaker_amp numeric(6,1) check (breaker_amp > 0),
  refrigerant text,
  is_inverter boolean not null default false,
  seer numeric(5,2) check (seer > 0),
  energy_label smallint check (energy_label between 1 and 5),
  serial_indoor text,
  serial_outdoor text,
  installed_on date,
  price numeric(12,2) check (price >= 0),
  vendor text,
  fund_source text,
  warranty_until date,
  compressor_warranty_until date,
  cleaning_interval_months smallint not null default 6 check (cleaning_interval_months between 1 and 60),
  status text not null default 'normal' check (status in ('normal','pending_repair','broken','pending_disposal','disposed')),
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.ac_units (building_id, floor, room_no);
create index on public.ac_units (asset_no) where asset_no is not null;
create index on public.ac_units (status);

create table public.repairs (
  id bigint generated always as identity primary key,
  code text not null generated always as ('RP-' || case when id < 100000 then lpad(id::text, 5, '0') else id::text end) stored unique,
  unit_id bigint not null references public.ac_units (id) on delete restrict,
  source text not null default 'staff' check (source in ('qr', 'staff')),
  status text not null default 'new' check (status in ('new','accepted','in_progress','waiting_parts','waiting_approval','done','cancelled')),
  urgent boolean not null default false,
  reported_on date not null default public.today_th(),
  started_on date,
  completed_on date,
  reporter_name text not null check (reporter_name <> ''),
  reporter_contact text,
  symptom text not null check (symptom in ('not_cold','water_leak','noise','no_power','smell','remote','trip','ice','gas_leak','other')),
  symptom_detail text,
  cause text,
  solution text,
  parts text,
  parts_cost numeric(12,2) not null default 0 check (parts_cost >= 0),
  labor_cost numeric(12,2) not null default 0 check (labor_cost >= 0),
  total_cost numeric(13,2) not null generated always as (parts_cost + labor_cost) stored,
  technician text,
  company text,
  repair_warranty_until date,
  approval_status text not null default 'none' check (approval_status in ('none','pending','approved','rejected')),
  approval_doc_no text,
  fiscal_year integer not null generated always as (public.thai_fiscal_year(coalesce(completed_on, reported_on))) stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (completed_on is null or completed_on >= reported_on),
  check (started_on is null or started_on >= reported_on)
);
create index on public.repairs (unit_id);
create index on public.repairs (fiscal_year);
create index on public.repairs (status);
create index on public.repairs (created_at desc);

create table public.repair_events (
  id bigint generated always as identity primary key,
  repair_id bigint not null references public.repairs (id) on delete cascade,
  status text not null,
  actor uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);
create index on public.repair_events (repair_id);
create index on public.repair_events (actor);

create table public.maintenances (
  id bigint generated always as identity primary key,
  unit_id bigint not null references public.ac_units (id) on delete restrict,
  kind text not null check (kind in ('clean', 'deep_clean', 'inspect')),
  done_on date not null default public.today_th(),
  next_due_on date,
  cost numeric(12,2) not null default 0 check (cost >= 0),
  performed_by text,
  note text,
  fiscal_year integer not null generated always as (public.thai_fiscal_year(done_on)) stored,
  created_at timestamptz not null default now(),
  check (next_due_on is null or next_due_on > done_on)
);
create index on public.maintenances (unit_id, done_on desc);
create index on public.maintenances (fiscal_year);

create table public.attachments (
  id bigint generated always as identity primary key,
  unit_id bigint not null references public.ac_units (id) on delete cascade,
  repair_id bigint references public.repairs (id) on delete cascade,
  kind text not null check (kind in ('unit','nameplate','report','before','after','quote','other')),
  path text not null unique,
  file_name text,
  created_at timestamptz not null default now()
);
create index on public.attachments (unit_id);
create index on public.attachments (repair_id);

create table public.app_settings (
  id boolean primary key default true check (id),
  telegram_enabled boolean not null default false,
  telegram_chat_id text,
  telegram_thread_id bigint,
  telegram_notify_done boolean not null default true,
  site_url text,
  last_request_id bigint
);
insert into public.app_settings default values;

create table private.setup_code (code_hash text primary key);

-- ---------- triggers ----------
create function private.touch() returns trigger language plpgsql set search_path = ''
as $$ begin new.updated_at := now(); return new; end $$;
create trigger touch before update on public.ac_units for each row execute function private.touch();
create trigger touch before update on public.repairs for each row execute function private.touch();

create function private.unit_check() returns trigger language plpgsql set search_path = ''
as $$ begin
  if not exists (select 1 from public.buildings b where b.id = new.building_id and new.floor = any (b.floors)) then
    raise exception 'ไม่มีชั้น % ในอาคารนี้', new.floor using errcode = '23514';
  end if;
  return new;
end $$;
create trigger unit_check before insert or update of building_id, floor on public.ac_units
  for each row execute function private.unit_check();

create function private.repair_dates() returns trigger language plpgsql set search_path = ''
as $$ begin
  if new.status = 'done' then
    new.completed_on := coalesce(new.completed_on, greatest(public.today_th(), new.reported_on));
  else
    new.completed_on := null;
  end if;
  if new.status in ('in_progress', 'waiting_parts') then
    new.started_on := coalesce(new.started_on, greatest(public.today_th(), new.reported_on));
  end if;
  return new;
end $$;
create trigger repair_dates before insert or update on public.repairs
  for each row execute function private.repair_dates();

-- บันทึกประวัติสถานะ และปรับสถานะเครื่องตามงานซ่อม
create function private.repair_after() returns trigger language plpgsql security definer set search_path = ''
as $$
declare v_open boolean;
begin
  if tg_op = 'INSERT' or new.status is distinct from old.status then
    insert into public.repair_events (repair_id, status, actor)
    values (new.id, new.status, (select id from public.profiles where id = (select auth.uid())));
    select exists (select 1 from public.repairs where unit_id = new.unit_id and status not in ('done','cancelled')) into v_open;
    if v_open then
      update public.ac_units set status = 'pending_repair' where id = new.unit_id and status = 'normal';
    else
      update public.ac_units set status = 'normal' where id = new.unit_id and status = 'pending_repair';
    end if;
  end if;
  return null;
end $$;
create trigger repair_after after insert or update on public.repairs
  for each row execute function private.repair_after();

-- ---------- RLS ----------
alter table public.buildings enable row level security;
alter table public.profiles enable row level security;
alter table public.ac_units enable row level security;
alter table public.repairs enable row level security;
alter table public.repair_events enable row level security;
alter table public.maintenances enable row level security;
alter table public.attachments enable row level security;
alter table public.app_settings enable row level security;
alter table private.setup_code enable row level security;

revoke all on all tables in schema public from anon, authenticated;
grant select on public.buildings, public.profiles, public.ac_units, public.repairs, public.repair_events,
  public.maintenances, public.attachments, public.app_settings to authenticated;
grant insert, update, delete on public.ac_units, public.repairs, public.maintenances, public.attachments to authenticated;
grant all on all tables in schema public to service_role;
grant execute on function public.today_th(), public.thai_fiscal_year(date) to anon, authenticated, service_role;
grant execute on function private.my_role() to anon, authenticated;

create policy read_staff on public.buildings for select to authenticated using ((select private.my_role()) is not null);
create policy read_staff on public.profiles for select to authenticated using ((select private.my_role()) is not null);
create policy read_staff on public.ac_units for select to authenticated using ((select private.my_role()) is not null);
create policy read_staff on public.repairs for select to authenticated using ((select private.my_role()) is not null);
create policy read_staff on public.repair_events for select to authenticated using ((select private.my_role()) is not null);
create policy read_staff on public.maintenances for select to authenticated using ((select private.my_role()) is not null);
create policy read_staff on public.attachments for select to authenticated using ((select private.my_role()) is not null);
create policy read_admin on public.app_settings for select to authenticated using ((select private.my_role()) = 'admin');

create policy admin_insert on public.ac_units for insert to authenticated with check ((select private.my_role()) = 'admin');
create policy admin_update on public.ac_units for update to authenticated
  using ((select private.my_role()) = 'admin') with check ((select private.my_role()) = 'admin');
create policy admin_delete on public.ac_units for delete to authenticated using ((select private.my_role()) = 'admin');

create policy work_insert on public.repairs for insert to authenticated with check ((select private.my_role()) in ('admin','technician'));
create policy work_update on public.repairs for update to authenticated
  using ((select private.my_role()) in ('admin','technician')) with check ((select private.my_role()) in ('admin','technician'));
create policy admin_delete on public.repairs for delete to authenticated using ((select private.my_role()) = 'admin');

create policy work_insert on public.maintenances for insert to authenticated with check ((select private.my_role()) in ('admin','technician'));
create policy work_update on public.maintenances for update to authenticated
  using ((select private.my_role()) in ('admin','technician')) with check ((select private.my_role()) in ('admin','technician'));
create policy admin_delete on public.maintenances for delete to authenticated using ((select private.my_role()) = 'admin');

create policy work_insert on public.attachments for insert to authenticated with check ((select private.my_role()) in ('admin','technician'));
create policy work_delete on public.attachments for delete to authenticated using ((select private.my_role()) in ('admin','technician'));

-- ---------- views ----------
create view public.unit_overview with (security_invoker = true) as
select u.*, b.code as building_code, b.name as building_name,
  case when u.room_no is not null then b.code || '-' || u.room_no end as room_code,
  m.last_cleaned_on,
  case when u.status in ('disposed','pending_disposal') then null
       else coalesce(m.next_due_on, (coalesce(m.last_cleaned_on, u.installed_on) + make_interval(months => u.cleaning_interval_months))::date) end as next_clean_on,
  coalesce(r.open_repairs, 0) as open_repairs,
  coalesce(r.repairs_total, 0) as repairs_total,
  coalesce(r.repairs_12m, 0) as repairs_12m,
  coalesce(r.repair_cost, 0) as repair_cost,
  extract(year from age(public.today_th(), u.installed_on))::int as age_years,
  u.status in ('normal','pending_repair','broken') and (
    coalesce(r.repairs_12m, 0) >= 3
    or coalesce(u.installed_on <= public.today_th() - interval '10 years', false)
    or coalesce(u.price > 0 and r.repair_cost >= u.price * 0.5, false)
  ) as should_replace
from public.ac_units u
join public.buildings b on b.id = u.building_id
left join lateral (
  select done_on as last_cleaned_on, next_due_on from public.maintenances
  where unit_id = u.id and kind in ('clean','deep_clean') order by done_on desc, id desc limit 1
) m on true
left join lateral (
  select count(*) filter (where status <> 'done')::int as open_repairs,
    count(*)::int as repairs_total,
    count(*) filter (where reported_on > public.today_th() - interval '1 year')::int as repairs_12m,
    sum(total_cost) as repair_cost
  from public.repairs where unit_id = u.id and status <> 'cancelled'
) r on true;
grant select on public.unit_overview to authenticated, service_role;

create view public.repair_overview with (security_invoker = true) as
select r.*, u.code as unit_code, u.asset_no, u.brand, u.model, u.btu, u.floor, u.room_no, u.room_name, u.building_id,
  b.code as building_code, b.name as building_name,
  case when u.room_no is not null then b.code || '-' || u.room_no end as room_code
from public.repairs r join public.ac_units u on u.id = r.unit_id join public.buildings b on b.id = u.building_id;
grant select on public.repair_overview to authenticated, service_role;

-- ---------- dashboard ----------
create function public.dashboard_stats(p_fy integer, p_building smallint default null) returns jsonb
language sql stable security invoker set search_path = ''
as $$
with u as (select * from public.unit_overview where p_building is null or building_id = p_building),
r as (select * from public.repair_overview where status <> 'cancelled' and (p_building is null or building_id = p_building)),
rf as (select * from r where fiscal_year = p_fy)
select jsonb_build_object(
  'units_total', (select count(*) from u where status <> 'disposed'),
  'open_repairs', (select count(*) from r where status <> 'done'),
  'repairs_fy', (select count(*) from rf),
  'cost_fy', (select coalesce(sum(total_cost), 0) from rf),
  'cost_prev_fy', (select coalesce(sum(total_cost), 0) from r where fiscal_year = p_fy - 1),
  'clean_overdue', (select count(*) from u where next_clean_on < public.today_th()),
  'avg_days', (select round(avg(completed_on - reported_on), 1) from rf where status = 'done'),
  'by_building', (select coalesce(jsonb_agg(x order by x.code), '[]') from (
      select b.code, b.name,
        (select count(*) from u where u.building_id = b.id and u.status = 'normal') as normal,
        (select count(*) from u where u.building_id = b.id and u.status = 'pending_repair') as pending_repair,
        (select count(*) from u where u.building_id = b.id and u.status = 'broken') as broken,
        (select count(*) from u where u.building_id = b.id and u.status = 'pending_disposal') as pending_disposal,
        (select count(*) from rf where rf.building_id = b.id) as repairs,
        (select coalesce(sum(total_cost), 0) from rf where rf.building_id = b.id) as cost
      from public.buildings b where p_building is null or b.id = p_building) x),
  'by_year', (select jsonb_agg(x order by x.fy) from (
      select y as fy, count(r.id) as repairs, coalesce(sum(r.total_cost), 0) as cost
      from generate_series(p_fy - 4, p_fy) y left join r on r.fiscal_year = y group by y) x),
  'by_month', (select jsonb_agg(x order by x.i) from (
      select i, (extract(month from make_date(2000, 10, 1) + make_interval(months => i)))::int as month,
        count(rf.id) as repairs, coalesce(sum(rf.total_cost), 0) as cost
      from generate_series(0, 11) i
      left join rf on (extract(month from coalesce(rf.completed_on, rf.reported_on))::int + 2) % 12 = i
      group by i) x),
  'by_symptom', (select coalesce(jsonb_agg(x order by x.repairs desc, x.symptom), '[]') from (
      select symptom, count(*) as repairs from rf group by symptom) x),
  'repeat_units', (select coalesce(jsonb_agg(x), '[]') from (
      select rf.unit_id as id, rf.unit_code as code, rf.brand, rf.room_code, rf.building_name, count(*) as repairs, sum(rf.total_cost) as cost
      from rf group by 1,2,3,4,5 having count(*) >= 2 order by count(*) desc, sum(rf.total_cost) desc limit 8) x),
  'replace_units', (select coalesce(jsonb_agg(x), '[]') from (
      select id, code, brand, room_code, building_name, age_years, repairs_12m, repair_cost, price
      from u where should_replace order by repair_cost desc, age_years desc nulls last limit 8) x)
) $$;
grant execute on function public.dashboard_stats(integer, smallint) to authenticated;
