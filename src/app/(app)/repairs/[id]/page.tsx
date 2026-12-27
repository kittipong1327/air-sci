import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { acceptRepair, deleteRepair } from "@/app/actions/repairs";
import { Attachments } from "@/components/attachments";
import { ActionForm } from "@/components/form";
import { RepairForm } from "@/components/repair-form";
import { Badge, Facts, PageHead, RepairBadge, Section } from "@/components/ui";
import { canWork, requireUser } from "@/lib/auth";
import { getAttachments } from "@/lib/data";
import { intParam } from "@/lib/form";
import { baht, fmtDate, fmtDateTime, num, place, today } from "@/lib/format";
import { APPROVAL, REPAIR_STATUS, SYMPTOMS } from "@/lib/labels";
import { createClient } from "@/lib/supabase/server";
import type { Repair } from "@/lib/types";

export const metadata: Metadata = { title: "งานซ่อม" };

export default async function Page({ params }: PageProps<"/repairs/[id]">) {
  const me = await requireUser();
  const id = intParam((await params).id);
  if (!id) notFound();
  const supabase = await createClient();
  const [{ data }, { data: events }, files] = await Promise.all([
    supabase.from("repair_overview").select("*").eq("id", id).maybeSingle(),
    supabase.from("repair_events").select("id, status, created_at, profiles(full_name)").eq("repair_id", id).order("id"),
    getAttachments({ repair_id: id }),
  ]);
  if (!data) notFound();
  const r = data as Repair;
  const { data: unit } = await supabase.from("ac_units").select("warranty_until, compressor_warranty_until").eq("id", r.unit_id).maybeSingle();
  const inWarranty = [unit?.warranty_until, unit?.compressor_warranty_until].some((d) => d && d >= r.reported_on);
  const work = canWork(me.role);
  return (
    <>
      <PageHead title={<>{r.code} <RepairBadge s={r.status} /> {r.urgent && <Badge tone="bad">ด่วน</Badge>}</>} sub={place(r)}>
        <Link className="btn" href={`/units/${r.unit_id}`}>ดูเครื่อง {r.unit_code}</Link>
        {work && r.status === "new" && <ActionForm action={acceptRepair.bind(null, id)} submit="รับงานนี้" />}
      </PageHead>
      {inWarranty && r.status !== "done" && <p className="mb-4 rounded-md bg-[#fff3d6] px-4 py-3 text-warn">เครื่องนี้ยังอยู่ในประกัน (ตัวเครื่องถึง {fmtDate(unit?.warranty_until)}, คอมเพรสเซอร์ถึง {fmtDate(unit?.compressor_warranty_until)}) ติดต่อผู้ขายก่อนเสียค่าซ่อม</p>}
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[1.6fr_1fr]">
        <Section title={work ? "บันทึกการซ่อม" : "รายละเอียดการซ่อม"} action={<span className="text-sm text-sub">ปีงบ {r.fiscal_year}</span>}>
          {work ? <RepairForm key={r.status} repair={r} unitId={r.unit_id} me={me.full_name} today={today()} /> : (
            <Facts rows={[["เครื่อง", `${r.unit_code} ${r.brand} ${num(r.btu)} BTU`], ["อาการ", SYMPTOMS[r.symptom]], ["รายละเอียด", r.symptom_detail], ["ผู้แจ้ง", r.reporter_name], ["วันที่แจ้ง", fmtDate(r.reported_on)], ["วันที่เริ่ม", fmtDate(r.started_on)], ["วันที่เสร็จ", fmtDate(r.completed_on)],
              ["สาเหตุ", r.cause], ["วิธีแก้ไข", r.solution], ["อะไหล่", r.parts], ["ค่าอะไหล่", baht(r.parts_cost)], ["ค่าแรง", baht(r.labor_cost)], ["รวม", baht(r.total_cost)], ["ช่าง", r.technician], ["บริษัท", r.company], ["ประกันงานซ่อมถึง", fmtDate(r.repair_warranty_until)], ["การอนุมัติ", APPROVAL[r.approval_status]], ["เลขที่เอกสาร", r.approval_doc_no]]} />
          )}
        </Section>
        <div className="min-w-0 space-y-4">
          <Section title="รูปและเอกสาร"><Attachments list={files} unitId={r.unit_id} repairId={id} editable={work} kinds={["before", "after", "quote", "other"]} /></Section>
          <Section title="ลำดับสถานะ">
            <ol className="space-y-2">{(events ?? []).map((e) => {
              const who = e.profiles as unknown as { full_name: string } | null;
              return <li key={e.id}>{REPAIR_STATUS[e.status]}<span className="block text-sm text-sub">{fmtDateTime(e.created_at)} {who?.full_name ?? (r.source === "qr" && e.status === "new" ? "แจ้งผ่าน QR" : "")}</span></li>;
            })}</ol>
          </Section>
          {me.role === "admin" && <Section title="ลบงานซ่อม"><p className="mb-3 text-sm text-sub">ใช้เมื่อบันทึกผิดหรือเป็นการแจ้งเล่น</p><ActionForm action={deleteRepair.bind(null, id)} submit="ลบถาวร" tone="danger" confirm="ลบแล้วกู้คืนไม่ได้ ยืนยันไหม" /></Section>}
        </div>
      </div>
    </>
  );
}
