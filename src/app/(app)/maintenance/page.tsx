import type { Metadata } from "next";
import Link from "next/link";
import { AutoSubmit } from "@/components/auto-submit";
import { SelectAll } from "@/components/form";
import { MaintenanceForm } from "@/components/maintenance-form";
import { Empty, PageHead } from "@/components/ui";
import { canWork, requireUser } from "@/lib/auth";
import { getBuildings } from "@/lib/data";
import { intParam } from "@/lib/form";
import { daysFromToday, fiscalYear, fmtDate, num, today } from "@/lib/format";
import { filterUnits } from "@/lib/queries";
import { createClient } from "@/lib/supabase/server";
import type { Unit } from "@/lib/types";

export const metadata: Metadata = { title: "งานล้าง" };

export default async function Page({ searchParams }: PageProps<"/maintenance">) {
  const me = await requireUser();
  const sp = (await searchParams) as Record<string, string | undefined>;
  const show = sp.show ?? "due";
  const supabase = await createClient();
  const buildings = await getBuildings();
  const soon = daysFromToday(30);
  let q = filterUnits(supabase.from("unit_overview").select("*"), { building: sp.building, floor: sp.floor }).not("status", "in", "(disposed,pending_disposal)");
  if (show === "due") q = q.lte("next_clean_on", soon);
  if (show === "unknown") q = q.is("next_clean_on", null);
  const { data, error } = await q.order("next_clean_on", { nullsFirst: false }).order("building_id").order("floor").order("room_no").limit(300);
  if (error) throw error;
  const units = (data ?? []) as Unit[];
  const work = canWork(me.role);
  const fy = intParam(sp.fy) ?? fiscalYear();
  const table = (
    <div className="card overflow-x-auto">
      {units.length === 0 ? <Empty>{show === "due" ? "ไม่มีเครื่องที่ถึงกำหนดล้างใน 30 วันนี้" : "ไม่พบเครื่อง"}</Empty> : (
        <table className="table">
          <thead><tr>{work && <th><SelectAll name="unit" /></th>}<th>เครื่อง</th><th>ล้างล่าสุด</th><th>กำหนดถัดไป</th></tr></thead>
          <tbody>{units.map((u) => (
            <tr key={u.id}>
              {work && <td><input type="checkbox" name="unit" value={u.id} aria-label={`เลือก ${u.code}`} className="h-6 w-6 accent-accent" /></td>}
              <td><Link className="link font-medium" href={`/units/${u.id}`}>{u.room_code ?? `${u.building_code} ชั้น ${u.floor}`}</Link> {u.room_name}<span className="block text-sm text-sub">{u.code} {u.brand} {num(u.btu)} BTU</span></td>
              <td>{fmtDate(u.last_cleaned_on)}</td>
              <td className={u.next_clean_on && u.next_clean_on < today() ? "font-medium text-bad" : ""}>{fmtDate(u.next_clean_on)}{u.next_clean_on && u.next_clean_on < today() && <span className="block text-sm">เลยกำหนด</span>}</td>
            </tr>))}</tbody>
        </table>
      )}
    </div>
  );
  return (
    <>
      <PageHead title="งานล้างและบำรุงรักษา" sub={work ? "กรอกข้อมูลการล้าง เลือกเครื่องที่ล้างแล้ว แล้วบันทึกพร้อมกันได้หลายเครื่อง" : undefined}><a className="btn" href={`/export/maintenance?fy=${fy}`}>ส่งออก Excel ปีงบ {fy}</a></PageHead>
      <AutoSubmit className="mb-4 flex flex-wrap gap-2">
        <select className="input !w-auto" name="show" defaultValue={show} aria-label="แสดง"><option value="due">ถึงกำหนดใน 30 วัน</option><option value="unknown">ยังไม่มีกำหนดล้าง</option><option value="all">ทุกเครื่อง</option></select>
        <select className="input !w-auto" name="building" defaultValue={sp.building ?? ""} aria-label="อาคาร"><option value="">ทุกอาคาร</option>{buildings.map((b) => <option key={b.id} value={b.id}>{b.code} {b.name}</option>)}</select>
        <select className="input !w-auto" name="floor" defaultValue={sp.floor ?? ""} aria-label="ชั้น"><option value="">ทุกชั้น</option>{[1, 2, 3, 4, 5, 6, 7, 8, 9].map((f) => <option key={f} value={f}>ชั้น {f}</option>)}</select>
      </AutoSubmit>
      {work && units.length ? <MaintenanceForm>{table}</MaintenanceForm> : table}
    </>
  );
}
