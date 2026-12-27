"use server";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { dbError, files, str } from "@/lib/form";
import { createClient } from "@/lib/supabase/server";
import type { FormState } from "@/lib/types";

export async function addAttachments(unitId: number, repairId: number | null, _: FormState, f: FormData): Promise<FormState> {
  await requireUser("admin", "technician");
  const list = files(f, "file");
  if (!list.length) return { error: "กรุณาเลือกรูปหรือไฟล์ก่อน" };
  const supabase = await createClient();
  const { error } = await supabase.from("attachments").insert(list.map((x) => ({ ...x, unit_id: unitId, repair_id: repairId, kind: str(f, "kind") })));
  if (error) return { error: dbError(error) };
  revalidatePath(repairId ? `/repairs/${repairId}` : `/units/${unitId}`);
  return { ok: "บันทึกไฟล์แล้ว" };
}

export async function deleteAttachment(id: number, _: FormState, _f: FormData): Promise<FormState> {
  await requireUser("admin", "technician");
  const supabase = await createClient();
  const { data, error } = await supabase.from("attachments").delete().eq("id", id).select("path, unit_id, repair_id").maybeSingle();
  if (error || !data) return { error: error ? dbError(error) : "ไม่พบไฟล์นี้" };
  await supabase.storage.from("aircon").remove([data.path]);
  revalidatePath(data.repair_id ? `/repairs/${data.repair_id}` : `/units/${data.unit_id}`);
  return null;
}
