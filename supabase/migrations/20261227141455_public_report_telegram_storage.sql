create extension if not exists pg_net with schema extensions;

-- ---------- Telegram (ส่งข้อความอย่างเดียว ไม่ตั้ง webhook และไม่เรียก getUpdates เพราะใช้บอทร่วมกับระบบเดิม) ----------
create function private.telegram_send(p_text text) returns bigint language plpgsql security definer set search_path = ''
as $$
declare s public.app_settings; v_token text; v_id bigint;
begin
  select * into s from public.app_settings;
  select decrypted_secret into v_token from vault.decrypted_secrets where name = 'telegram_bot_token';
  if v_token is null or s.telegram_chat_id is null then return null; end if;
  select net.http_post(
    url := 'https://api.telegram.org/bot' || v_token || '/sendMessage',
    body := jsonb_strip_nulls(jsonb_build_object('chat_id', s.telegram_chat_id, 'message_thread_id', s.telegram_thread_id,
      'text', p_text, 'parse_mode', 'HTML', 'link_preview_options', jsonb_build_object('is_disabled', true))),
    timeout_milliseconds := 10000) into v_id;
  update public.app_settings set last_request_id = v_id;
  return v_id;
end $$;

create function private.esc(t text) returns text language sql immutable set search_path = ''
as $$ select replace(replace(replace(coalesce(t, '-'), '&', '&amp;'), '<', '&lt;'), '>', '&gt;') $$;

create function private.symptom_th(s text) returns text language sql immutable set search_path = ''
as $$ select case s when 'not_cold' then 'ไม่เย็น' when 'water_leak' then 'น้ำหยด/น้ำรั่ว' when 'noise' then 'เสียงดังผิดปกติ'
  when 'no_power' then 'เปิดไม่ติด' when 'smell' then 'มีกลิ่นเหม็น' when 'remote' then 'รีโมต/แผงควบคุมเสีย'
  when 'trip' then 'ตัดบ่อย/เบรกเกอร์ทริป' when 'ice' then 'มีน้ำแข็งเกาะ' when 'gas_leak' then 'น้ำยารั่ว' else 'อื่น ๆ' end $$;

create function private.repair_notify() returns trigger language plpgsql security definer set search_path = ''
as $$
declare s public.app_settings; u record; v_text text;
begin
  select * into s from public.app_settings;
  if not s.telegram_enabled then return null; end if;
  select x.code, x.brand, x.btu, x.floor, x.room_no, x.room_name, b.code as bcode, b.name as bname into u
    from public.ac_units x join public.buildings b on b.id = x.building_id where x.id = new.unit_id;
  if tg_op = 'INSERT' and new.status = 'new' then
    v_text := case when new.urgent then '🔴 <b>แจ้งซ่อมแอร์ (ด่วน)</b> ' else '🔧 <b>แจ้งซ่อมแอร์</b> ' end || new.code
      || E'\nเครื่อง: ' || u.code || ' ' || private.esc(u.brand) || ' ' || to_char(u.btu, 'FM9,999,999') || ' BTU'
      || E'\nสถานที่: ' || private.esc(u.bname) || ' ชั้น ' || u.floor
      || coalesce(' ห้อง ' || u.bcode || '-' || u.room_no, '') || coalesce(' ' || private.esc(u.room_name), '')
      || E'\nอาการ: ' || private.symptom_th(new.symptom) || coalesce(' - ' || private.esc(left(new.symptom_detail, 500)), '')
      || E'\nผู้แจ้ง: ' || private.esc(new.reporter_name) || coalesce(' โทร ' || private.esc(new.reporter_contact), '');
  elsif tg_op = 'UPDATE' and s.telegram_notify_done and new.status = 'done' and old.status <> 'done' then
    v_text := '✅ <b>ซ่อมแอร์เสร็จแล้ว</b> ' || new.code || E'\nเครื่อง: ' || u.code || coalesce(' ห้อง ' || u.bcode || '-' || u.room_no, '')
      || E'\nวิธีแก้: ' || private.esc(left(new.solution, 500)) || E'\nค่าใช้จ่าย: ' || to_char(new.total_cost, 'FM999,999,990.00') || ' บาท';
  else
    return null;
  end if;
  if s.site_url is not null then v_text := v_text || E'\n' || s.site_url || '/repairs/' || new.id; end if;
  perform private.telegram_send(v_text);
  return null;
exception when others then
  raise warning 'telegram notify failed: %', sqlerrm; -- การแจ้งเตือนล้มเหลวต้องไม่ทำให้แจ้งซ่อมไม่สำเร็จ
  return null;
end $$;
create trigger repair_notify after insert or update of status on public.repairs
  for each row execute function private.repair_notify();

create function private.save_telegram(p_token text, p_chat_id text, p_thread_id bigint, p_enabled boolean, p_notify_done boolean, p_site_url text)
returns void language plpgsql security definer set search_path = ''
as $$
declare v_id uuid;
begin
  if private.my_role() is distinct from 'admin' then raise exception 'เฉพาะผู้ดูแลระบบ' using errcode = '42501'; end if;
  if nullif(trim(p_token), '') is not null then
    if trim(p_token) !~ '^[0-9]+:[A-Za-z0-9_-]{20,}$' then raise exception 'รูปแบบ Bot Token ไม่ถูกต้อง'; end if;
    select id into v_id from vault.secrets where name = 'telegram_bot_token';
    if v_id is null then perform vault.create_secret(trim(p_token), 'telegram_bot_token');
    else perform vault.update_secret(v_id, trim(p_token)); end if;
  end if;
  update public.app_settings set telegram_chat_id = nullif(trim(p_chat_id), ''), telegram_thread_id = p_thread_id,
    telegram_enabled = p_enabled, telegram_notify_done = p_notify_done, site_url = nullif(rtrim(trim(p_site_url), '/'), '');
end $$;

create function private.telegram_test() returns bigint language plpgsql security definer set search_path = ''
as $$
declare v_id bigint;
begin
  if private.my_role() is distinct from 'admin' then raise exception 'เฉพาะผู้ดูแลระบบ' using errcode = '42501'; end if;
  v_id := private.telegram_send('✅ ทดสอบการแจ้งเตือนจากระบบฐานข้อมูลเครื่องปรับอากาศ');
  if v_id is null then raise exception 'ยังไม่ได้ตั้งค่า Bot Token หรือ Chat ID'; end if;
  return v_id;
end $$;

-- ผลการส่งครั้งล่าสุด
create function private.telegram_status() returns jsonb language plpgsql stable security definer set search_path = ''
as $$
declare r record; v_has boolean; v_last bigint;
begin
  if private.my_role() is distinct from 'admin' then raise exception 'เฉพาะผู้ดูแลระบบ' using errcode = '42501'; end if;
  select exists (select 1 from vault.secrets where name = 'telegram_bot_token') into v_has;
  select last_request_id into v_last from public.app_settings;
  select status_code, left(content, 300) as content, error_msg, created into r from net._http_response where id = v_last;
  return jsonb_build_object('has_token', v_has, 'last_id', v_last, 'answered', r.created is not null, 'ok', r.status_code = 200,
    'error', case when r.status_code = 200 then null else coalesce(r.error_msg, r.content) end, 'at', r.created);
end $$;

-- ---------- หน้าแจ้งซ่อมสาธารณะผ่าน QR ----------
create function private.unit_by_token(p_token text) returns jsonb language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object('id', u.id, 'code', u.code, 'brand', u.brand, 'btu', u.btu, 'ac_type', u.ac_type, 'status', u.status,
    'floor', u.floor, 'room_name', u.room_name, 'building', b.name,
    'room_code', case when u.room_no is not null then b.code || '-' || u.room_no end,
    'open', (select jsonb_build_object('code', r.code, 'status', r.status, 'symptom', r.symptom, 'reported_on', r.reported_on)
      from public.repairs r where r.unit_id = u.id and r.status not in ('done','cancelled') order by r.id desc limit 1))
  from public.ac_units u join public.buildings b on b.id = u.building_id
  where u.qr_token = p_token and u.status <> 'disposed'
$$;

create function private.can_upload_report(p_token text) returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.ac_units where qr_token = p_token and status <> 'disposed')
    and (select count(*) from storage.objects where bucket_id = 'aircon' and name like 'reports/' || p_token || '/%'
         and created_at > now() - interval '1 hour') < 12
$$;

create function private.submit_repair(p_token text, p_name text, p_contact text, p_symptom text, p_detail text, p_urgent boolean, p_photos text[])
returns text language plpgsql security definer set search_path = ''
as $$
declare v_unit bigint; v_id bigint; v_code text; v_path text;
begin
  select id into v_unit from public.ac_units where qr_token = p_token and status <> 'disposed' for update;
  if v_unit is null then raise exception 'ไม่พบเครื่องปรับอากาศนี้'; end if;
  if length(trim(coalesce(p_name, ''))) not between 1 and 100 or length(coalesce(p_contact, '')) > 100 or length(coalesce(p_detail, '')) > 1000 then
    raise exception 'ข้อมูลไม่ครบหรือยาวเกินกำหนด'; end if;
  if (select count(*) from public.repairs where unit_id = v_unit and source = 'qr' and created_at > now() - interval '1 hour') >= 3
    or (select count(*) from public.repairs where source = 'qr' and created_at > now() - interval '1 hour') >= 60 then
    raise exception 'มีการแจ้งซ่อมจำนวนมากในช่วงนี้ กรุณาลองใหม่ภายหลังหรือติดต่อผู้ดูแล'; end if;
  insert into public.repairs (unit_id, source, reporter_name, reporter_contact, symptom, symptom_detail, urgent)
  values (v_unit, 'qr', trim(p_name), nullif(trim(p_contact), ''), p_symptom, nullif(trim(p_detail), ''), coalesce(p_urgent, false))
  returning id, code into v_id, v_code;
  foreach v_path in array coalesce(p_photos[1:3], '{}') loop
    if v_path like 'reports/' || p_token || '/%' and exists (select 1 from storage.objects where bucket_id = 'aircon' and name = v_path) then
      insert into public.attachments (unit_id, repair_id, kind, path) values (v_unit, v_id, 'report', v_path) on conflict do nothing;
    end if;
  end loop;
  return v_code;
end $$;

-- รหัสตั้งค่าผู้ดูแลคนแรก ใช้ได้ครั้งเดียว
create function private.use_setup_code(p_code text) returns boolean language plpgsql security definer set search_path = ''
as $$ begin
  if exists (select 1 from public.profiles where role = 'admin') then return false; end if;
  delete from private.setup_code where code_hash = encode(extensions.digest(p_code, 'sha256'), 'hex');
  return found;
end $$;

-- ---------- API wrappers ----------
create function public.save_telegram(p_token text, p_chat_id text, p_thread_id bigint, p_enabled boolean, p_notify_done boolean, p_site_url text)
returns void language sql security invoker set search_path = '' as $$ select private.save_telegram(p_token, p_chat_id, p_thread_id, p_enabled, p_notify_done, p_site_url) $$;
create function public.telegram_test() returns bigint language sql security invoker set search_path = '' as $$ select private.telegram_test() $$;
create function public.telegram_status() returns jsonb language sql stable security invoker set search_path = '' as $$ select private.telegram_status() $$;
create function public.unit_by_token(p_token text) returns jsonb language sql stable security invoker set search_path = '' as $$ select private.unit_by_token(p_token) $$;
create function public.submit_repair(p_token text, p_name text, p_contact text, p_symptom text, p_detail text, p_urgent boolean, p_photos text[])
returns text language sql security invoker set search_path = '' as $$ select private.submit_repair(p_token, p_name, p_contact, p_symptom, p_detail, p_urgent, p_photos) $$;
create function public.use_setup_code(p_code text) returns boolean language sql security invoker set search_path = '' as $$ select private.use_setup_code(p_code) $$;

revoke execute on all functions in schema private from public;
revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on function public.today_th(), public.thai_fiscal_year(date) to anon, authenticated, service_role;
grant execute on function private.my_role() to anon, authenticated;
grant execute on function public.dashboard_stats(integer, smallint) to authenticated;
grant execute on function private.save_telegram(text, text, bigint, boolean, boolean, text), public.save_telegram(text, text, bigint, boolean, boolean, text),
  private.telegram_test(), public.telegram_test(), private.telegram_status(), public.telegram_status() to authenticated;
grant execute on function private.unit_by_token(text), public.unit_by_token(text), private.can_upload_report(text),
  private.submit_repair(text, text, text, text, text, boolean, text[]), public.submit_repair(text, text, text, text, text, boolean, text[]) to anon, authenticated;
grant execute on function private.use_setup_code(text), public.use_setup_code(text) to service_role;

-- ---------- Storage ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('aircon', 'aircon', false, 10485760, '{image/jpeg,image/png,image/webp,application/pdf}');

create policy aircon_read on storage.objects for select to authenticated
  using (bucket_id = 'aircon' and (select private.my_role()) is not null);
create policy aircon_staff_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'aircon' and (select private.my_role()) in ('admin','technician'));
create policy aircon_staff_delete on storage.objects for delete to authenticated
  using (bucket_id = 'aircon' and (select private.my_role()) in ('admin','technician'));
create policy aircon_report_insert on storage.objects for insert to anon, authenticated
  with check (bucket_id = 'aircon' and (storage.foldername(name))[1] = 'reports' and private.can_upload_report((storage.foldername(name))[2])
    and lower(storage.extension(name)) in ('jpg','jpeg','png','webp'));
