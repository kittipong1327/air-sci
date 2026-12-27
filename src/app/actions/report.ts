"use server";
import { dbError, files, str } from "@/lib/form";
import { createClient } from "@/lib/supabase/server";
import type { FormState } from "@/lib/types";

/** แจ้งซ่อมจาก QR โดยไม่ต้องเข้าสู่ระบบ */
export async function submitReport(token: string, _: FormState, f: FormData): Promise<FormState> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("submit_repair", {
    p_token: token, p_name: str(f, "name"), p_contact: str(f, "contact"), p_symptom: str(f, "symptom"),
    p_detail: str(f, "detail"), p_urgent: f.get("urgent") === "on", p_photos: files(f, "photo").map((x) => x.path),
  });
  if (error) return { error: dbError(error) };
  return { ok: String(data) };
}
