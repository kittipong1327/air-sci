import type { Metadata } from "next";
import Link from "next/link";
import { Badge, Empty, PageHead, RepairBadge, Section } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { daysFromToday, fmtDate, fmtDateTime, today } from "@/lib/format";
import { OPEN_REPAIR, SYMPTOMS } from "@/lib/labels";
import { createClient } from "@/lib/supabase/server";
import type { Repair, Unit } from "@/lib/types";

export const metadata: Metadata = { title: "แจ้งเตือน" };
const spot = (u: { room_code: string | null; building_code: string; floor: number }) => u.room_code ?? `${u.building_code} ชั้น ${u.floor}`;

export default async function Page() {
  await requireUser();
  const supabase = await createClient();
  const units = () => supabase.from("unit_overview").select("*", { count: "exact" }).not("status", "in", "(disposed,pending_disposal)");
  const [fresh, stale, clean, warranty] = await Promise.all([
    supabase.from("repair_overview").select("*").eq("status", "new").order("urgent", { ascending: false }).order("id", { ascending: false }).limit(50),
    supabase.from("repair_overview").select("*").in("status", OPEN_REPAIR).neq("status", "new").lt("reported_on", daysFromToday(-14)).order("reported_on").limit(50),
    units().lt("next_clean_on", today()).order("next_clean_on").limit(10),
    units().gte("warranty_until", today()).lte("warranty_until", daysFromToday(60)).order("warranty_until").limit(20),
  ]);
  const err = fresh.error ?? stale.error ?? clean.error ?? warranty.error;
  if (err) throw err;
  return (
    <>
      <PageHead title="แจ้งเตือน" />
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
        <Section title="แจ้งซ่อมใหม่ที่ยังไม่มีผู้รับ">
          {fresh.data!.length ? <ul className="-my-2 divide-y divide-line">{(fresh.data as Repair[]).map((r) => (
            <li key={r.id} className="py-3"><Link className="link font-medium" href={`/repairs/${r.id}`}>{spot(r)} {SYMPTOMS[r.symptom]}</Link> {r.urgent && <Badge tone="bad">ด่วน</Badge>}<span className="block text-sm text-sub">{r.code} แจ้งโดย {r.reporter_name} {fmtDateTime(r.created_at)}</span></li>))}</ul> : <Empty>ไม่มีงานใหม่</Empty>}
        </Section>
        <Section title="งานค้างเกิน 14 วัน">
          {stale.data!.length ? <ul className="-my-2 divide-y divide-line">{(stale.data as Repair[]).map((r) => (
            <li key={r.id} className="flex items-start justify-between gap-2 py-3"><span><Link className="link font-medium" href={`/repairs/${r.id}`}>{spot(r)} {SYMPTOMS[r.symptom]}</Link><span className="block text-sm text-sub">{r.code} แจ้งเมื่อ {fmtDate(r.reported_on)}</span></span><RepairBadge s={r.status} /></li>))}</ul> : <Empty>ไม่มีงานค้างนาน</Empty>}
        </Section>
        <Section title="เลยกำหนดล้าง" action={<Link className="link text-sm" href="/maintenance">ดูทั้งหมด {clean.count} เครื่อง</Link>}>
          {clean.data!.length ? <ul className="-my-2 divide-y divide-line">{(clean.data as Unit[]).map((u) => (
            <li key={u.id} className="flex items-start justify-between gap-2 py-2.5"><Link className="link" href={`/units/${u.id}`}>{spot(u)} {u.code}</Link><span className="text-bad">{fmtDate(u.next_clean_on)}</span></li>))}</ul> : <Empty>ไม่มีเครื่องที่เลยกำหนด</Empty>}
        </Section>
        <Section title="ประกันจะหมดใน 60 วัน">
          {warranty.data!.length ? <ul className="-my-2 divide-y divide-line">{(warranty.data as Unit[]).map((u) => (
            <li key={u.id} className="flex items-start justify-between gap-2 py-2.5"><Link className="link" href={`/units/${u.id}`}>{spot(u)} {u.code} {u.brand}</Link><span>{fmtDate(u.warranty_until)}</span></li>))}</ul> : <Empty>ไม่มีเครื่องที่ประกันใกล้หมด</Empty>}
        </Section>
      </div>
    </>
  );
}
