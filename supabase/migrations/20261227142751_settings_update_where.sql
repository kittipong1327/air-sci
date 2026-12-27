-- Data API บังคับให้ UPDATE ทุกคำสั่งมี WHERE
create or replace function private.telegram_send(p_text text) returns bigint language plpgsql security definer set search_path = ''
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
  update public.app_settings set last_request_id = v_id where id;
  return v_id;
end $$;

create or replace function private.save_telegram(p_token text, p_chat_id text, p_thread_id bigint, p_enabled boolean, p_notify_done boolean, p_site_url text)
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
    telegram_enabled = p_enabled, telegram_notify_done = p_notify_done, site_url = nullif(rtrim(trim(p_site_url), '/'), '') where id;
end $$;
