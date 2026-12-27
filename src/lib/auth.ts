import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "./supabase/server";
import type { Role } from "./types";

export const getProfile = cache(async () => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) return null;
  const { data: p } = await supabase
    .from("profiles")
    .select("id, email, full_name, role, active")
    .eq("id", data.claims.sub)
    .eq("active", true)
    .maybeSingle();
  return p as { id: string; email: string; full_name: string; role: Role } | null;
});

/** ใช้ในทุกหน้าและทุก action ที่ต้องเข้าสู่ระบบ สิทธิ์จริงถูกบังคับซ้ำด้วย RLS ในฐานข้อมูล */
export async function requireUser(...roles: Role[]) {
  const p = await getProfile();
  if (!p) redirect("/login?error=inactive");
  if (roles.length && !roles.includes(p.role)) redirect("/?denied=1");
  return p;
}

export const canWork = (r: Role) => r === "admin" || r === "technician";
