import type { Metadata } from "next";
import Link from "next/link";
import { AutoSubmit } from "@/components/auto-submit";
import { Empty, Options, PageHead, Pager, UnitBadge } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { getBuildings } from "@/lib/data";
import { intParam } from "@/lib/form";
import { fmtDate, num, today } from "@/lib/format";
import { AC_TYPES, UNIT_STATUS } from "@/lib/labels";
import { filterUnits } from "@/lib/queries";
import { createClient } from "@/lib/supabase/server";
import type { Unit } from "@/lib/types";

export const metadata: Metadata = { title: "ทะเบียนแอร์" };
const SIZE = 50;

export default async function Page({ searchParams }: PageProps<"/units">) {
  const me = await requireUser();
  const sp = (await searchParams) as Record<string, string | undefined>;
  const page = intParam(sp.page) ?? 1;
  const supabase = await createClient();
  const buildings = await getBuildings();
  const { data, count, error } = await filterUnits(supabase.from("unit_overview").select("*", { count: "exact" }), sp)
    .order("building_id").order("floor").order("room_no", { nullsFirst: false }).order("id").range((page - 1) * SIZE, page * SIZE - 1);
  if (error) throw error;
  const units = (data ?? []) as Unit[];
  const qs = new URLSearchParams(Object.entries(sp).filter(([k, v]) => v && k !== "page") as [string, string][]);
  return (
    <>
      <PageHead title="ทะเบียนแอร์">
        <a className="btn" href={`/export/units?${qs}`}>ส่งออก Excel</a>
        <Link className="btn" href={`/units/labels?${qs}`}>พิมพ์ QR</Link>
        {me.role === "admin" && <Link className="btn btn-primary" href="/units/new">เพิ่มเครื่อง</Link>}
      </PageHead>
      <AutoSubmit className="mb-4 grid grid-cols-2 gap-2 md:grid-cols-[2fr_1.5fr_1fr_1fr_1fr_auto]">
        <input className="input col-span-2 md:col-span-1" name="q" defaultValue={sp.q} placeholder="ค้นหารหัส เลขครุภัณฑ์ ห้อง ยี่ห้อ Serial" aria-label="ค้นหา" />
        <select className="input" name="building" defaultValue={sp.building ?? ""} aria-label="อาคาร"><option value="">ทุกอาคาร</option>{buildings.map((b) => <option key={b.id} value={b.id}>{b.code} {b.name}</option>)}</select>
        <select className="input" name="floor" defaultValue={sp.floor ?? ""} aria-label="ชั้น"><option value="">ทุกชั้น</option>{[1, 2, 3, 4, 5, 6, 7, 8, 9].map((f) => <option key={f} value={f}>ชั้น {f}</option>)}</select>
        <select className="input" name="type" defaultValue={sp.type ?? ""} aria-label="ชนิด"><option value="">ทุกชนิด</option><Options of={AC_TYPES} /></select>
        <select className="input" name="status" defaultValue={sp.status ?? ""} aria-label="สถานะ"><option value="">ทุกสถานะ</option><Options of={UNIT_STATUS} /></select>
        <button className="btn col-span-2 md:col-span-1">ค้นหา</button>
      </AutoSubmit>
      <div className="card">
        {units.length === 0 ? <Empty>ไม่พบเครื่องตามเงื่อนไขนี้</Empty> : (
          <>
            <ul className="divide-y divide-line md:hidden">
              {units.map((u) => (
                <li key={u.id}><Link href={`/units/${u.id}`} className="flex items-start justify-between gap-3 px-4 py-3">
                  <span className="min-w-0"><b className="font-semibold">{u.room_code ?? `${u.building_code} ชั้น ${u.floor}`}</b> {u.room_name}<span className="block text-sm text-sub">{u.code} {u.brand} {num(u.btu)} BTU</span></span>
                  <UnitBadge s={u.status} />
                </Link></li>))}
            </ul>
            <div className="hidden overflow-x-auto md:block"><table className="table">
              <thead><tr><th>รหัส</th><th>ที่ตั้ง</th><th>ยี่ห้อ / ชนิด</th><th className="!text-right">BTU</th><th>เลขครุภัณฑ์</th><th>สถานะ</th><th>ล้างครั้งถัดไป</th></tr></thead>
              <tbody>{units.map((u) => (
                <tr key={u.id} className="hover:bg-paper">
                  <td><Link className="link font-medium" href={`/units/${u.id}`}>{u.code}</Link></td>
                  <td><span className="font-medium">{u.room_code ?? `${u.building_code} ชั้น ${u.floor}`}</span><span className="block text-sm text-sub">{u.room_name ?? u.building_name}</span></td>
                  <td>{u.brand} {u.model}<span className="block text-sm text-sub">{AC_TYPES[u.ac_type]}{u.is_inverter && " Inverter"}</span></td>
                  <td className="num">{num(u.btu)}</td>
                  <td className="break-all text-sm">{u.asset_no ?? <span className="text-sub">ยังไม่มี</span>}</td>
                  <td><UnitBadge s={u.status} /></td>
                  <td className={u.next_clean_on && u.next_clean_on < today() ? "font-medium text-bad" : ""}>{fmtDate(u.next_clean_on)}</td>
                </tr>))}</tbody>
            </table></div>
          </>
        )}
        <Pager page={page} size={SIZE} total={count ?? 0} params={sp} />
      </div>
    </>
  );
}
