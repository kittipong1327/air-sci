import "server-only";
import { searchTerm } from "./data";
import { intParam } from "./form";
import { OPEN_REPAIR } from "./labels";

type Params = Record<string, string | undefined>;
// ตัวกรองใช้ร่วมกันระหว่างหน้ารายการกับไฟล์ Excel เพื่อให้ข้อมูลตรงกันเสมอ
/* eslint-disable @typescript-eslint/no-explicit-any */
const like = (cols: string[], q: string) => cols.map((c) => `${c}.ilike."%${q}%"`).join(",");

export function filterUnits<T extends { eq: any; or: any }>(query: T, p: Params): T {
  let q: any = query;
  const term = searchTerm(p.q ?? "");
  if (term) q = q.or(like(["code", "asset_no", "brand", "model", "room_code", "room_name", "serial_indoor", "serial_outdoor"], term));
  if (intParam(p.building)) q = q.eq("building_id", intParam(p.building));
  if (intParam(p.floor)) q = q.eq("floor", intParam(p.floor));
  if (p.type) q = q.eq("ac_type", p.type);
  if (p.status) q = q.eq("status", p.status);
  if (intParam(p.id)) q = q.eq("id", intParam(p.id));
  return q;
}

export function filterRepairs<T extends { eq: any; or: any; in: any }>(query: T, p: Params): T {
  let q: any = query;
  const term = searchTerm(p.q ?? "");
  if (term) q = q.or(like(["code", "unit_code", "asset_no", "brand", "room_code", "room_name", "reporter_name", "technician", "company", "approval_doc_no"], term));
  if (intParam(p.building)) q = q.eq("building_id", intParam(p.building));
  if (intParam(p.fy)) q = q.eq("fiscal_year", intParam(p.fy));
  if (p.symptom) q = q.eq("symptom", p.symptom);
  if (p.status === "open") q = q.in("status", OPEN_REPAIR);
  else if (p.status) q = q.eq("status", p.status);
  return q;
}
