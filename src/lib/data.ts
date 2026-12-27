import "server-only";
import { cache } from "react";
import { createClient } from "./supabase/server";
import type { Attachment, Building } from "./types";

export const getBuildings = cache(async () => {
  const supabase = await createClient();
  const { data, error } = await supabase.from("buildings").select("*").order("id");
  if (error) throw error;
  return data as Building[];
});

/** ตัดอักขระที่มีความหมายพิเศษในตัวกรองของ PostgREST */
export const searchTerm = (q: string) => q.replace(/["\\%*]/g, "").trim().slice(0, 80);

export async function getAttachments(filter: { unit_id?: number; repair_id?: number }) {
  const supabase = await createClient();
  let q = supabase.from("attachments").select("id, kind, path, file_name, repair_id").order("id");
  if (filter.repair_id) q = q.eq("repair_id", filter.repair_id);
  else q = q.eq("unit_id", filter.unit_id!).is("repair_id", null);
  const { data } = await q;
  const list = (data ?? []) as Attachment[];
  if (!list.length) return [];
  const { data: signed } = await supabase.storage.from("aircon").createSignedUrls(list.map((a) => a.path), 3600);
  return list.map((a) => ({ ...a, url: signed?.find((s) => s.path === a.path)?.signedUrl ?? null }));
}
