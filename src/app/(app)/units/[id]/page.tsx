import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { deleteMaintenance } from "@/app/actions/maintenance";
import { deleteUnit } from "@/app/actions/units";
import { Attachments } from "@/components/attachments";
import { ActionForm } from "@/components/form";
import { MaintenanceForm } from "@/components/maintenance-form";
import { Badge, Empty, Facts, PageHead, RepairBadge, Section, UnitBadge } from "@/components/ui";
import { canWork, requireUser } from "@/lib/auth";
import { getAttachments } from "@/lib/data";
import { intParam } from "@/lib/form";
import { baht, fmtDate, num, place, today } from "@/lib/format";
import { AC_TYPES, MAINT_KINDS, SYMPTOMS } from "@/lib/labels";
import { createClient } from "@/lib/supabase/server";
import type { Repair, Unit } from "@/lib/types";

export const metadata: Metadata = { title: "ข้อมูลเครื่อง" };

const until = (d: string | null) => (d ? <>{fmtDate(d)} {d < today() ? <Badge>หมดแล้ว</Badge> : <Badge tone="good">ยังอยู่ในประกัน</Badge>}</> : null);

export default async function Page({ params }: PageProps<"/units/[id]">) {
  const me = await requireUser();
  const id = intParam((await params).id);
  if (!id) notFound();
  const supabase = await createClient();
  const [{ data }, { data: reps }, { data: mts }, files] = await Promise.all([
    supabase.from("unit_overview").select("*").eq("id", id).maybeSingle(),
    supabase.from("repairs").select("*").eq("unit_id", id).order("reported_on", { ascending: false }).order("id", { ascending: false }),
    supabase.from("maintenances").select("*").eq("unit_id", id).order("done_on", { ascending: false }),
    getAttachments({ unit_id: id }),
  ]);
  if (!data) notFound();
  const u = data as Unit;
  const repairs = (reps ?? []) as Repair[];
  const { data: shared } = u.asset_no
    ? await supabase.from("ac_units").select("id, code").eq("asset_no", u.asset_no).neq("id", id)
    : { data: null };
  const work = canWork(me.role);
  return (
    <>
      <PageHead title={<>{u.code} <UnitBadge s={u.status} /></>} sub={place(u)}>
        {work && <Link className="btn btn-primary" href={`/repairs/new?unit=${id}`}>บันทึกงานซ่อม</Link>}
        <Link className="btn" href={`/units/labels?id=${id}`}>พิมพ์ QR</Link>
        {me.role === "admin" && <><Link className="btn" href={`/units/${id}/edit`}>แก้ไข</Link><Link className="btn" href={`/units/new?copy=${id}`}>คัดลอกเป็นเครื่องใหม่</Link></>}
      </PageHead>
      {u.should_replace && <p className="mb-4 rounded-md bg-[#fff3d6] px-4 py-3 text-warn">ควรพิจารณาเปลี่ยนแทนซ่อม: อายุ {num(u.age_years)} ปี ซ่อม {u.repairs_12m} ครั้งใน 12 เดือน ค่าซ่อมสะสม {baht(u.repair_cost)}</p>}
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[1.6fr_1fr]">
        <div className="min-w-0 space-y-4">
          <Section title="ประวัติการซ่อม" action={<span className="text-sm text-sub">{u.repairs_total} ครั้ง รวม {baht(u.repair_cost)}</span>}>
            {repairs.length ? (
              <ul className="-my-2 divide-y divide-line">{repairs.map((r) => (
                <li key={r.id} className="py-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span><Link className="link font-medium" href={`/repairs/${r.id}`}>{r.code}</Link> {SYMPTOMS[r.symptom]}</span><RepairBadge s={r.status} />
                  </div>
                  <div className="flex justify-between gap-3 text-sm text-sub"><span>{fmtDate(r.reported_on)} (ปีงบ {r.fiscal_year}){r.solution && ` ${r.solution}`}</span><span className="whitespace-nowrap tabular-nums">{baht(r.total_cost)}</span></div>
                </li>))}</ul>
            ) : <Empty>ยังไม่เคยซ่อม</Empty>}
          </Section>
          <Section title="ข้อมูลเครื่อง">
            <Facts rows={[
              ["หมายเลขครุภัณฑ์", u.asset_no ? <>{u.asset_no}{!!shared?.length && <span className="block text-sm text-warn">ใช้เลขร่วมกับ {shared.map((s) => <Link key={s.id} className="link mr-1" href={`/units/${s.id}`}>{s.code}</Link>)}</span>}</> : "ยังไม่ได้รับเลข"],
              ["ยี่ห้อ / รุ่น", `${u.brand} ${u.model ?? ""}`], ["ชนิด", AC_TYPES[u.ac_type] + (u.is_inverter ? " Inverter" : "")], ["ขนาด", `${num(u.btu)} BTU/ชม.`],
              ["ระบบไฟฟ้า", `${u.phase} เฟส ${u.voltage} V${u.breaker_amp ? ` เบรกเกอร์ ${num(u.breaker_amp)} A` : ""}`], ["น้ำยา", u.refrigerant],
              ["SEER / ฉลาก", [u.seer && num(u.seer), u.energy_label && `เบอร์ ${u.energy_label}`].filter(Boolean).join(" / ")],
              ["Serial คอยล์เย็น", u.serial_indoor], ["Serial คอยล์ร้อน", u.serial_outdoor],
              ["ตำแหน่งในห้อง", u.position_note], ["ตำแหน่งคอยล์ร้อน", u.outdoor_location],
              ["วันที่ติดตั้ง", u.installed_on && `${fmtDate(u.installed_on)}${u.age_years ? ` (${u.age_years} ปี)` : ""}`], ["ราคา", u.price == null ? null : baht(u.price)],
              ["ผู้ขาย", u.vendor], ["แหล่งงบประมาณ", u.fund_source], ["ประกันตัวเครื่องถึง", until(u.warranty_until)], ["ประกันคอมเพรสเซอร์ถึง", until(u.compressor_warranty_until)], ["หมายเหตุ", u.note],
            ]} />
          </Section>
        </div>
        <div className="min-w-0 space-y-4">
          <Section title="รูปเครื่อง"><Attachments list={files} unitId={id} editable={work} kinds={["unit", "nameplate", "other"]} /></Section>
          <Section title="การล้างและตรวจเช็ก">
            <p>ล้างครั้งถัดไป <b className={`font-semibold ${u.next_clean_on && u.next_clean_on < today() ? "text-bad" : ""}`}>{u.next_clean_on ? fmtDate(u.next_clean_on) : "ยังคำนวณไม่ได้"}</b></p>
            <p className="mb-3 text-sm text-sub">{u.next_clean_on ? `คิดจากรอบทุก ${u.cleaning_interval_months} เดือน` : "ใส่วันที่ติดตั้ง หรือบันทึกการล้างครั้งแรก"}</p>
            <ul className="divide-y divide-line">{(mts ?? []).map((m) => (
              <li key={m.id} className="py-2">
                <div className="flex justify-between gap-2"><span>{fmtDate(m.done_on)} {MAINT_KINDS[m.kind]}</span><span className="tabular-nums">{baht(m.cost)}</span></div>
                <div className="text-sm text-sub">{[m.performed_by, m.note].filter(Boolean).join(" ")}</div>
                {me.role === "admin" && <ActionForm action={deleteMaintenance.bind(null, m.id)} submit="ลบ" tone="danger" confirm="ลบรายการนี้?" className="mt-1" />}
              </li>))}</ul>
            {work && <details className="mt-3 border-t border-line pt-3"><summary className="link cursor-pointer">บันทึกการล้างเครื่องนี้</summary><MaintenanceForm unitId={id} /></details>}
          </Section>
          {me.role === "admin" && repairs.length === 0 && !mts?.length && (
            <Section title="ลบเครื่องนี้"><p className="mb-3 text-sm text-sub">ใช้เมื่อเพิ่มผิดเท่านั้น ถ้าเลิกใช้งานให้เปลี่ยนสถานะเป็นจำหน่ายแล้ว</p>
              <ActionForm action={deleteUnit.bind(null, id)} submit="ลบถาวร" tone="danger" confirm="ลบแล้วกู้คืนไม่ได้ ยืนยันไหม" /></Section>
          )}
        </div>
      </div>
    </>
  );
}
