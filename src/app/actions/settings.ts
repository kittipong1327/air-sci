"use server";
import { revalidatePath } from "next/cache";
import { callAdmin } from "@/lib/admin-api";
import { requireUser } from "@/lib/auth";
import { dbError, numv, str } from "@/lib/form";
import { siteUrl } from "@/lib/site";
import { createClient } from "@/lib/supabase/server";
import type { FormState } from "@/lib/types";

export async function createUser(_: FormState, f: FormData): Promise<FormState> {
  await requireUser("admin");
  const err = await callAdmin({ action: "create", email: str(f, "email"), password: String(f.get("password") ?? ""), full_name: str(f, "full_name"), role: str(f, "role") });
  if (err) return { error: err };
  revalidatePath("/settings");
  return { ok: "เพิ่มผู้ใช้แล้ว แจ้งอีเมลและรหัสผ่านให้ผู้ใช้ได้เลย" };
}

export async function updateUser(id: string, _: FormState, f: FormData): Promise<FormState> {
  await requireUser("admin");
  const err = await callAdmin({ action: "update", id, full_name: str(f, "full_name"), role: str(f, "role"), active: f.get("active") === "on", password: String(f.get("password") ?? "") || undefined });
  if (err) return { error: err };
  revalidatePath("/settings");
  return { ok: "บันทึกแล้ว" };
}

export async function saveTelegram(_: FormState, f: FormData): Promise<FormState> {
  await requireUser("admin");
  const supabase = await createClient();
  try {
    const { error } = await supabase.rpc("save_telegram", {
      p_token: str(f, "token"), p_chat_id: str(f, "chat_id"), p_thread_id: numv(f, "thread_id"),
      p_enabled: f.get("enabled") === "on", p_notify_done: f.get("notify_done") === "on", p_site_url: await siteUrl(),
    });
    if (error) return { error: dbError(error) };
  } catch (e) {
    return { error: dbError(e as Error) };
  }
  revalidatePath("/settings");
  return { ok: "บันทึกการตั้งค่าแล้ว" };
}

export async function testTelegram(_: FormState, _f: FormData): Promise<FormState> {
  await requireUser("admin");
  const supabase = await createClient();
  const { error } = await supabase.rpc("telegram_test");
  if (error) return { error: dbError(error) };
  for (let i = 0; i < 12; i++) {
    await new Promise((r) => setTimeout(r, 1000));
    const { data } = await supabase.rpc("telegram_status");
    if (!data?.answered) continue;
    if (data.ok) return { ok: "ส่งข้อความทดสอบสำเร็จ ตรวจดูในกลุ่ม Telegram ได้เลย" };
    const e = String(data.error ?? "");
    if (e.includes("Unauthorized") || e.includes("Not Found")) return { error: "Bot Token ไม่ถูกต้อง" };
    if (e.includes("chat not found")) return { error: "ไม่พบกลุ่มนี้ ตรวจ Chat ID และตรวจว่าบอทอยู่ในกลุ่มแล้ว" };
    if (e.includes("kicked") || e.includes("not a member")) return { error: "บอทไม่ได้อยู่ในกลุ่มนี้" };
    return { error: `Telegram ตอบกลับว่า: ${e}` };
  }
  return { error: "Telegram ยังไม่ตอบกลับ กรุณาลองอีกครั้ง" };
}
