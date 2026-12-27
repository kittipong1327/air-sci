"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { dbError, files, numv, str } from "@/lib/form";
import { createClient } from "@/lib/supabase/server";
import type { FormState } from "@/lib/types";

function read(f: FormData) {
  return {
    status: str(f, "status") ?? "new", urgent: f.get("urgent") === "on",
    reported_on: str(f, "reported_on"), started_on: str(f, "started_on"), completed_on: str(f, "completed_on"),
    reporter_name: str(f, "reporter_name"), reporter_contact: str(f, "reporter_contact"),
    symptom: str(f, "symptom"), symptom_detail: str(f, "symptom_detail"), cause: str(f, "cause"), solution: str(f, "solution"),
    parts: str(f, "parts"), parts_cost: numv(f, "parts_cost") ?? 0, labor_cost: numv(f, "labor_cost") ?? 0,
    technician: str(f, "technician"), company: str(f, "company"), repair_warranty_until: str(f, "repair_warranty_until"),
    approval_status: str(f, "approval_status") ?? "none", approval_doc_no: str(f, "approval_doc_no"),
  };
}

export async function createRepair(unitId: number, _: FormState, f: FormData): Promise<FormState> {
  await requireUser("admin", "technician");
  const supabase = await createClient();
  let id: number;
  try {
    const { data, error } = await supabase.from("repairs").insert({ ...read(f), unit_id: unitId }).select("id").single();
    if (error) return { error: dbError(error) };
    id = data.id;
    const photos = files(f, "photo");
    if (photos.length) await supabase.from("attachments").insert(photos.map((x) => ({ ...x, unit_id: unitId, repair_id: id, kind: "before" })));
  } catch (e) {
    return { error: dbError(e as Error) };
  }
  revalidatePath("/", "layout");
  redirect(`/repairs/${id}`);
}

export async function updateRepair(id: number, _: FormState, f: FormData): Promise<FormState> {
  await requireUser("admin", "technician");
  const supabase = await createClient();
  try {
    const { data, error } = await supabase.from("repairs").update(read(f)).eq("id", id).select("id");
    if (error) return { error: dbError(error) };
    if (!data.length) return { error: "ไม่พบงานซ่อมนี้" };
  } catch (e) {
    return { error: dbError(e as Error) };
  }
  revalidatePath("/", "layout");
  return { ok: "บันทึกแล้ว" };
}

export async function acceptRepair(id: number, _: FormState, _f: FormData): Promise<FormState> {
  const me = await requireUser("admin", "technician");
  const supabase = await createClient();
  const { data, error } = await supabase.from("repairs").update({ status: "accepted", technician: me.full_name }).eq("id", id).eq("status", "new").select("id");
  if (error) return { error: dbError(error) };
  if (!data.length) return { error: "งานนี้มีผู้รับแล้ว กรุณาโหลดหน้าใหม่" };
  revalidatePath("/", "layout");
  return null;
}

export async function deleteRepair(id: number, _: FormState, _f: FormData): Promise<FormState> {
  await requireUser("admin");
  const supabase = await createClient();
  // ปิดงานก่อนลบ เพื่อให้สถานะของเครื่องกลับเป็นปกติ
  await supabase.from("repairs").update({ status: "cancelled" }).eq("id", id);
  const { data: att } = await supabase.from("attachments").select("path").eq("repair_id", id);
  const { error } = await supabase.from("repairs").delete().eq("id", id);
  if (error) return { error: dbError(error) };
  if (att?.length) await supabase.storage.from("aircon").remove(att.map((a) => a.path));
  revalidatePath("/", "layout");
  redirect("/repairs");
}
