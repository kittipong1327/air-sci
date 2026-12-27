import "server-only";
import { FunctionsHttpError } from "@supabase/supabase-js";
import { createClient } from "./supabase/server";

/** จัดการบัญชีผู้ใช้ผ่าน Edge Function คืนค่าข้อความผิดพลาด หรือ null เมื่อสำเร็จ */
export async function callAdmin(body: Record<string, unknown>): Promise<string | null> {
  const supabase = await createClient();
  const { error } = await supabase.functions.invoke("admin-users", { body });
  if (!error) return null;
  if (error instanceof FunctionsHttpError) {
    const b = await error.context.json().catch(() => null);
    if (b?.error) return String(b.error);
  }
  console.error(error);
  return "ระบบจัดการผู้ใช้ไม่ตอบสนอง กรุณาลองอีกครั้ง";
}
