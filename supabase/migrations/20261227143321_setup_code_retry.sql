-- ไม่ลบรหัสตอนตรวจ เพื่อให้ลองใหม่ได้ถ้าสร้างบัญชีไม่สำเร็จ รหัสใช้ไม่ได้อีกทันทีที่มีผู้ดูแลคนแรก
create or replace function private.use_setup_code(p_code text) returns boolean language sql stable security definer set search_path = ''
as $$
  select not exists (select 1 from public.profiles where role = 'admin')
    and exists (select 1 from private.setup_code where code_hash = encode(extensions.digest(p_code, 'sha256'), 'hex'))
$$;
