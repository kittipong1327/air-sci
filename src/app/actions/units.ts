"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { dbError, files, numv, str } from "@/lib/form";
import { createClient } from "@/lib/supabase/server";
import type { FormState } from "@/lib/types";

function read(f: FormData) {
  return {
    asset_no: str(f, "asset_no"), building_id: numv(f, "building_id"), floor: numv(f, "floor"), room_no: str(f, "room_no"), room_name: str(f, "room_name"),
    position_note: str(f, "position_note"), outdoor_location: str(f, "outdoor_location"),
    brand: str(f, "brand"), model: str(f, "model"), ac_type: str(f, "ac_type"), btu: numv(f, "btu"),
    phase: numv(f, "phase"), voltage: numv(f, "voltage"), breaker_amp: numv(f, "breaker_amp"),
    refrigerant: str(f, "refrigerant"), is_inverter: f.get("is_inverter") === "on", seer: numv(f, "seer"), energy_label: numv(f, "energy_label"),
    serial_indoor: str(f, "serial_indoor"), serial_outdoor: str(f, "serial_outdoor"),
    installed_on: str(f, "installed_on"), price: numv(f, "price"), vendor: str(f, "vendor"), fund_source: str(f, "fund_source"),
    warranty_until: str(f, "warranty_until"), compressor_warranty_until: str(f, "compressor_warranty_until"),
    cleaning_interval_months: numv(f, "cleaning_interval_months") ?? 6, status: str(f, "status") ?? "normal", note: str(f, "note"),
  };
}

export async function saveUnit(id: number | null, _: FormState, f: FormData): Promise<FormState> {
  await requireUser("admin");
  const supabase = await createClient();
  let target = id;
  try {
    const row = read(f);
    if (id) {
      const { data, error } = await supabase.from("ac_units").update(row).eq("id", id).select("id");
      if (error) return { error: dbError(error) };
      if (!data.length) return { error: "ไม่พบเครื่องนี้" };
    } else {
      const { data, error } = await supabase.from("ac_units").insert(row).select("id").single();
      if (error) return { error: dbError(error) };
      target = data.id;
      const photos = [...files(f, "photo").map((x) => ({ ...x, kind: "unit" })), ...files(f, "plate").map((x) => ({ ...x, kind: "nameplate" }))];
      if (photos.length) await supabase.from("attachments").insert(photos.map((x) => ({ ...x, unit_id: target })));
    }
  } catch (e) {
    return { error: dbError(e as Error) };
  }
  revalidatePath("/units");
  redirect(`/units/${target}`);
}

export async function deleteUnit(id: number, _: FormState, _f: FormData): Promise<FormState> {
  await requireUser("admin");
  const supabase = await createClient();
  const { data: att } = await supabase.from("attachments").select("path").eq("unit_id", id);
  const { data, error } = await supabase.from("ac_units").delete().eq("id", id).select("id");
  if (error) return { error: dbError(error) };
  if (!data.length) return { error: "ไม่พบเครื่องนี้" };
  if (att?.length) await supabase.storage.from("aircon").remove(att.map((a) => a.path));
  revalidatePath("/units");
  redirect("/units");
}
