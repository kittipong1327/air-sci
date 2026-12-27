import type { Metadata } from "next";
import Link from "next/link";
import { AutoSubmit } from "@/components/auto-submit";
import { Badge, Empty, Options, PageHead, Pager, RepairBadge } from "@/components/ui";
import { canWork, requireUser } from "@/lib/auth";
import { getBuildings } from "@/lib/data";
import { intParam } from "@/lib/form";
import { fiscalYears, fmtDate, num } from "@/lib/format";
import { REPAIR_STATUS, SYMPTOMS } from "@/lib/labels";
import { filterRepairs } from "@/lib/queries";
import { createClient } from "@/lib/supabase/server";
import type { Repair } from "@/lib/types";

export const metadata: Metadata = { title: "งานซ่อม" };
const SIZE = 50;

export default async function Page({ searchParams }: PageProps<"/repairs">) {
  const me = await requireUser();
  const sp = (await searchParams) as Record<string, string | undefined>;
  const page = intParam(sp.page) ?? 1;
  const supabase = await createClient();
  const buildings = await getBuildings();
  const { data, count, error } = await filterRepairs(supabase.from("repair_overview").select("*", { count: "exact" }), sp)
    .order("reported_on", { ascending: false }).order("id", { ascending: false }).range((page - 1) * SIZE, page * SIZE - 1);
  if (error) throw error;
  const rows = (data ?? []) as Repair[];
  const qs = new URLSearchParams(Object.entries(sp).filter(([k, v]) => v && k !== "page") as [string, string][]);
  return (
    <>
      <PageHead title="งานซ่อม">
        <a className="btn" href={`/export/repairs?${qs}`}>ส่งออก Excel</a>
        {canWork(me.role) && <Link className="btn btn-primary" href="/repairs/new">บันทึกงานซ่อม</Link>}
      </PageHead>
      <AutoSubmit className="mb-4 grid grid-cols-2 gap-2 md:grid-cols-[2fr_1fr_1fr_1.5fr_1fr_auto]">
        <input className="input col-span-2 md:col-span-1" name="q" defaultValue={sp.q} placeholder="ค้นหาเลขงาน รหัสเครื่อง ห้อง ช่าง ผู้แจ้ง" aria-label="ค้นหา" />
        <select className="input" name="status" defaultValue={sp.status ?? ""} aria-label="สถานะ"><option value="">ทุกสถานะ</option><option value="open">งานค้างทั้งหมด</option><Options of={REPAIR_STATUS} /></select>
        <select className="input" name="fy" defaultValue={sp.fy ?? ""} aria-label="ปีงบประมาณ"><option value="">ทุกปีงบ</option>{fiscalYears().map((y) => <option key={y} value={y}>ปีงบ {y}</option>)}</select>
        <select className="input" name="building" defaultValue={sp.building ?? ""} aria-label="อาคาร"><option value="">ทุกอาคาร</option>{buildings.map((b) => <option key={b.id} value={b.id}>{b.code} {b.name}</option>)}</select>
        <select className="input" name="symptom" defaultValue={sp.symptom ?? ""} aria-label="อาการ"><option value="">ทุกอาการ</option><Options of={SYMPTOMS} /></select>
        <button className="btn col-span-2 md:col-span-1">ค้นหา</button>
      </AutoSubmit>
      <div className="card">
        {rows.length === 0 ? <Empty>ไม่พบงานซ่อมตามเงื่อนไขนี้</Empty> : (
          <ul className="divide-y divide-line">{rows.map((r) => (
            <li key={r.id}><Link href={`/repairs/${r.id}`} className="grid gap-x-4 gap-y-1 px-4 py-3 hover:bg-paper md:grid-cols-[7rem_1.2fr_1.5fr_7rem_8rem] md:items-center">
              <span className="flex items-center justify-between gap-2 md:block"><span className="font-medium text-accent">{r.code}</span><span className="md:hidden"><RepairBadge s={r.status} /></span><span className="hidden text-sm text-sub md:block">{fmtDate(r.reported_on)}</span></span>
              <span><span className="font-medium">{r.room_code ?? `${r.building_code} ชั้น ${r.floor}`}</span> {r.room_name}<span className="block text-sm text-sub">{r.unit_code} {r.brand}</span></span>
              <span>{SYMPTOMS[r.symptom]} {r.urgent && <Badge tone="bad">ด่วน</Badge>}<span className="block text-sm text-sub">{r.technician || r.company || `แจ้งโดย ${r.reporter_name}`}<span className="md:hidden"> {fmtDate(r.reported_on)}</span></span></span>
              <span className="tabular-nums md:text-right">{num(r.total_cost)} <span className="md:hidden">บาท</span></span>
              <span className="hidden md:block"><RepairBadge s={r.status} /></span>
            </Link></li>))}</ul>
        )}
        <Pager page={page} size={SIZE} total={count ?? 0} params={sp} />
      </div>
    </>
  );
}
