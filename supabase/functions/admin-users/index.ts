// จัดการบัญชีผู้ใช้ เรียกได้เฉพาะผู้ดูแลระบบ ยกเว้น action "setup" ที่ใช้รหัสครั้งเดียว
// verify_jwt ปิดไว้เพราะฟังก์ชันตรวจสิทธิ์เองด้านล่าง
import { createClient } from "npm:@supabase/supabase-js@2.121.0";

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { persistSession: false, autoRefreshToken: false },
});
const ROLES = ["admin", "technician", "viewer"];
const reply = (status: number, error?: string) => Response.json(error ? { error } : { ok: true }, { status });

async function addUser(b: Record<string, unknown>, role: string) {
  const email = String(b.email ?? "").trim().toLowerCase();
  const full_name = String(b.full_name ?? "").trim().slice(0, 120);
  const password = String(b.password ?? "");
  if (!/^\S+@\S+\.\S+$/.test(email)) return reply(400, "อีเมลไม่ถูกต้อง");
  if (!full_name) return reply(400, "กรุณากรอกชื่อ-สกุล");
  if (password.length < 8) return reply(400, "รหัสผ่านต้องมีอย่างน้อย 8 ตัวอักษร");
  const { data, error } = await db.auth.admin.createUser({ email, password, email_confirm: true });
  if (error) return reply(400, error.code === "email_exists" ? "อีเมลนี้มีบัญชีอยู่แล้ว" : "สร้างบัญชีไม่สำเร็จ: " + error.message);
  const { error: e2 } = await db.from("profiles").insert({ id: data.user.id, email, full_name, role });
  if (e2) {
    await db.auth.admin.deleteUser(data.user.id);
    return reply(500, "สร้างบัญชีไม่สำเร็จ");
  }
  return reply(200);
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return reply(405, "ไม่รองรับ");
  const b = await req.json().catch(() => null);
  if (!b) return reply(400, "ข้อมูลไม่ถูกต้อง");

  if (b.action === "setup") {
    const password = String(b.password ?? "");
    if (password.length < 8 || !b.full_name || !/^\S+@\S+\.\S+$/.test(String(b.email ?? ""))) return reply(400, "กรุณากรอกข้อมูลให้ครบ รหัสผ่านอย่างน้อย 8 ตัวอักษร");
    const { data: ok } = await db.rpc("use_setup_code", { p_code: String(b.code ?? "").trim() });
    if (!ok) return reply(403, "รหัสตั้งค่าไม่ถูกต้องหรือถูกใช้ไปแล้ว");
    return addUser(b, "admin");
  }

  const token = (req.headers.get("Authorization") ?? "").replace(/^Bearer /, "");
  const { data: auth } = await db.auth.getUser(token);
  if (!auth?.user) return reply(401, "กรุณาเข้าสู่ระบบใหม่");
  const { data: me } = await db.from("profiles").select("role, active").eq("id", auth.user.id).maybeSingle();
  if (!me?.active || me.role !== "admin") return reply(403, "เฉพาะผู้ดูแลระบบ");

  if (b.action === "create") {
    if (!ROLES.includes(b.role)) return reply(400, "สิทธิ์ไม่ถูกต้อง");
    return addUser(b, b.role);
  }

  if (b.action === "update") {
    const id = String(b.id ?? "");
    const full_name = String(b.full_name ?? "").trim().slice(0, 120);
    if (!ROLES.includes(b.role) || !full_name || typeof b.active !== "boolean") return reply(400, "ข้อมูลไม่ครบ");
    if (id === auth.user.id && (b.role !== "admin" || !b.active)) return reply(400, "ลดสิทธิ์หรือปิดบัญชีของตัวเองไม่ได้");
    if (b.password !== undefined && String(b.password).length < 8) return reply(400, "รหัสผ่านต้องมีอย่างน้อย 8 ตัวอักษร");
    const { data: row } = await db.from("profiles").select("id").eq("id", id).maybeSingle();
    if (!row) return reply(404, "ไม่พบผู้ใช้นี้");
    const { error } = await db.auth.admin.updateUserById(id, {
      ban_duration: b.active ? "none" : "876000h",
      ...(b.password !== undefined ? { password: String(b.password) } : {}),
    });
    if (error) return reply(400, "บันทึกไม่สำเร็จ: " + error.message);
    const { error: e2 } = await db.from("profiles").update({ full_name, role: b.role, active: b.active }).eq("id", id);
    return e2 ? reply(500, "บันทึกไม่สำเร็จ") : reply(200);
  }
  return reply(400, "ไม่รู้จักคำสั่งนี้");
});
