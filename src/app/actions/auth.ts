"use server";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { str } from "@/lib/form";
import { createClient } from "@/lib/supabase/server";
import type { FormState } from "@/lib/types";
import { callAdmin } from "@/lib/admin-api";

export async function login(_: FormState, f: FormData): Promise<FormState> {
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email: str(f, "email") ?? "", password: String(f.get("password") ?? "") });
  if (error) return { error: error.status === 429 ? "ลองเข้าสู่ระบบถี่เกินไป กรุณารอสักครู่" : "อีเมลหรือรหัสผ่านไม่ถูกต้อง" };
  const next = str(f, "next") ?? "/";
  redirect(/^\/(?![/\\])/.test(next) ? next : "/");
}

export async function logout() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}

export async function setup(_: FormState, f: FormData): Promise<FormState> {
  const email = str(f, "email"), password = String(f.get("password") ?? "");
  const err = await callAdmin({ action: "setup", code: str(f, "code"), email, password, full_name: str(f, "full_name") });
  if (err) return { error: err };
  const supabase = await createClient();
  await supabase.auth.signInWithPassword({ email: email!, password });
  redirect("/");
}

export async function changePassword(_: FormState, f: FormData): Promise<FormState> {
  const me = await requireUser();
  const supabase = await createClient();
  const { error: wrong } = await supabase.auth.signInWithPassword({ email: me.email, password: String(f.get("current") ?? "") });
  if (wrong) return { error: "รหัสผ่านปัจจุบันไม่ถูกต้อง" };
  const password = String(f.get("password") ?? "");
  if (password.length < 8) return { error: "รหัสผ่านใหม่ต้องมีอย่างน้อย 8 ตัวอักษร" };
  const { error } = await supabase.auth.updateUser({ password });
  return error ? { error: "เปลี่ยนรหัสผ่านไม่สำเร็จ กรุณาใช้รหัสอื่นที่ต่างจากเดิม" } : { ok: "เปลี่ยนรหัสผ่านแล้ว" };
}
