"use server";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { dbError, numv, str } from "@/lib/form";
import { createClient } from "@/lib/supabase/server";
import type { FormState } from "@/lib/types";

export async function addMaintenance(_: FormState, f: FormData): Promise<FormState> {
  await requireUser("admin", "technician");
  const ids = f.getAll("unit").map(Number).filter((n) => Number.isInteger(n) && n > 0);
  if (!ids.length) return { error: "กรุณาเลือกเครื่องอย่างน้อย 1 เครื่อง" };
  const supabase = await createClient();
  try {
    const row = { kind: str(f, "kind"), done_on: str(f, "done_on"), cost: numv(f, "cost") ?? 0, performed_by: str(f, "performed_by"), note: str(f, "note") };
    const { error } = await supabase.from("maintenances").insert(ids.map((unit_id) => ({ ...row, unit_id })));
    if (error) return { error: dbError(error) };
  } catch (e) {
    return { error: dbError(e as Error) };
  }
  revalidatePath("/", "layout");
  return { ok: `บันทึกแล้ว ${ids.length} เครื่อง` };
}

export async function deleteMaintenance(id: number, _: FormState, _f: FormData): Promise<FormState> {
  await requireUser("admin");
  const supabase = await createClient();
  const { error } = await supabase.from("maintenances").delete().eq("id", id);
  if (error) return { error: dbError(error) };
  revalidatePath("/", "layout");
  return null;
}
