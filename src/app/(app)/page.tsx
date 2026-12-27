import Link from "next/link";
import { AutoSubmit } from "@/components/auto-submit";
import { Bars, Columns, StatusStack, TableView } from "@/components/charts";
import { Empty, PageHead, Section } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { getBuildings } from "@/lib/data";
import { baht, fiscalYear, fiscalYears, num } from "@/lib/format";
import { intParam } from "@/lib/form";
import { SYMPTOMS } from "@/lib/labels";
import { createClient } from "@/lib/supabase/server";
import type { Stats } from "@/lib/types";

const MONTHS = ["", "ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."];

const Tile = ({ label, value, note, href }: { label: string; value: string; note?: string; href: string }) => (
  <Link href={href} className="card block p-4 last:col-span-2 hover:border-accent lg:last:col-span-1">
    <span className="block text-sm text-sub">{label}</span>
    <span className="block text-2xl font-semibold">{value}</span>
    {note && <span className="block text-sm text-sub">{note}</span>}
  </Link>
);

export default async function Page({ searchParams }: PageProps<"/">) {
  await requireUser();
  const sp = await searchParams;
  const fy = intParam(sp.fy) ?? fiscalYear();
  const building = intParam(sp.building);
  const supabase = await createClient();
  const [buildings, { data, error }] = await Promise.all([getBuildings(), supabase.rpc("dashboard_stats", { p_fy: fy, p_building: building })]);
  if (error) throw error;
  const s = data as Stats;
  const b = building ? `&building=${building}` : "";
  const diff = s.cost_fy - s.cost_prev_fy;
  return (
    <>
      <PageHead title="แดชบอร์ด" sub={`ปีงบประมาณ ${fy} (1 ต.ค. ${fy - 1} ถึง 30 ก.ย. ${fy})`}>
        <AutoSubmit className="flex flex-wrap gap-2">
          <select name="fy" defaultValue={fy} className="input !w-auto" aria-label="ปีงบประมาณ">{fiscalYears().map((y) => <option key={y} value={y}>ปีงบ {y}</option>)}</select>
          <select name="building" defaultValue={building ?? ""} className="input !w-auto" aria-label="อาคาร">
            <option value="">ทุกอาคาร</option>{buildings.map((x) => <option key={x.id} value={x.id}>{x.code} {x.name}</option>)}
          </select>
        </AutoSubmit>
      </PageHead>
      {sp.denied && <p role="alert" className="mb-4 rounded-md bg-[#fff3d6] px-3 py-2 text-warn">บัญชีของคุณไม่มีสิทธิ์เปิดหน้านั้น</p>}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <Tile label="แอร์ทั้งหมด" value={`${num(s.units_total)} เครื่อง`} href={`/units?x=1${b}`} />
        <Tile label="งานซ่อมค้าง" value={`${num(s.open_repairs)} งาน`} href={`/repairs?status=open${b}`} />
        <Tile label="ซ่อมในปีงบนี้" value={`${num(s.repairs_fy)} ครั้ง`} note={s.avg_days == null ? undefined : `ใช้เวลาเฉลี่ย ${num(s.avg_days)} วัน`} href={`/repairs?fy=${fy}${b}`} />
        <Tile label="ค่าซ่อมในปีงบนี้" value={baht(s.cost_fy)} note={s.cost_prev_fy ? `${diff >= 0 ? "มากกว่า" : "น้อยกว่า"}ปีก่อน ${baht(Math.abs(diff))}` : undefined} href={`/repairs?fy=${fy}${b}`} />
        <Tile label="เลยกำหนดล้าง" value={`${num(s.clean_overdue)} เครื่อง`} href={`/maintenance?x=1${b}`} />
      </div>
      {s.units_total === 0 && <div className="card mt-4 p-5">ยังไม่มีข้อมูลเครื่องปรับอากาศ เริ่มจาก<Link className="link" href="/units/new">เพิ่มเครื่องแรก</Link> แล้วกราฟจะแสดงตามข้อมูลจริง</div>}
      <div className="mt-4 grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
        <Section title="ค่าซ่อมย้อนหลัง 5 ปีงบประมาณ (บาท)">
          <Columns unit="บาท" data={s.by_year.map((y) => ({ label: String(y.fy), full: `ปีงบ ${y.fy}`, value: Number(y.cost), extra: `ซ่อม ${y.repairs} ครั้ง` }))} />
          <TableView head={["ปีงบ", "ครั้ง", "บาท"]} rows={s.by_year.map((y) => [String(y.fy), y.repairs, Number(y.cost)])} />
        </Section>
        <Section title={`ค่าซ่อมรายเดือน ปีงบ ${fy} (บาท)`}>
          <Columns unit="บาท" data={s.by_month.map((m) => ({ label: MONTHS[m.month], full: MONTHS[m.month], value: Number(m.cost), extra: `ซ่อม ${m.repairs} ครั้ง` }))} />
          <TableView head={["เดือน", "ครั้ง", "บาท"]} rows={s.by_month.map((m) => [MONTHS[m.month], m.repairs, Number(m.cost)])} />
        </Section>
        <Section title="จำนวนเครื่องตามอาคารและสถานะ">
          <StatusStack data={s.by_building} />
          <TableView head={["อาคาร", "ปกติ", "รอซ่อม", "ชำรุด", "รอจำหน่าย"]} rows={s.by_building.map((x) => [x.name, x.normal, x.pending_repair, x.broken, x.pending_disposal])} />
        </Section>
        <Section title={`ค่าซ่อมตามอาคาร ปีงบ ${fy} (บาท)`}>
          <Bars unit="บาท" data={s.by_building.map((x) => ({ label: x.name, value: Number(x.cost), extra: `ซ่อม ${x.repairs} ครั้ง` }))} />
          <TableView head={["อาคาร", "ครั้ง", "บาท"]} rows={s.by_building.map((x) => [x.name, x.repairs, Number(x.cost)])} />
        </Section>
        <Section title={`อาการที่พบบ่อย ปีงบ ${fy} (ครั้ง)`}>
          {s.by_symptom.length ? <Bars unit="ครั้ง" data={s.by_symptom.map((x) => ({ label: SYMPTOMS[x.symptom], value: x.repairs }))} /> : <Empty>ยังไม่มีงานซ่อมในปีงบนี้</Empty>}
        </Section>
        <Section title={`เครื่องที่ซ่อมซ้ำ ปีงบ ${fy}`}>
          {s.repeat_units.length ? (
            <ul className="divide-y divide-line">{s.repeat_units.map((u) => (
              <li key={u.id} className="flex justify-between gap-3 py-2">
                <span><Link className="link font-medium" href={`/units/${u.id}`}>{u.code}</Link> {u.brand}<span className="block text-sm text-sub">{u.room_code ?? u.building_name}</span></span>
                <span className="text-right tabular-nums">{u.repairs} ครั้ง<span className="block text-sm text-sub">{baht(u.cost)}</span></span>
              </li>))}</ul>
          ) : <Empty>ไม่มีเครื่องที่ซ่อมเกิน 1 ครั้ง</Empty>}
        </Section>
        <div className="min-w-0 lg:col-span-2">
          <Section title="เครื่องที่ควรพิจารณาเปลี่ยนแทนซ่อม">
            <p className="mb-2 text-sm text-sub">อายุครบ 10 ปี หรือซ่อมตั้งแต่ 3 ครั้งใน 12 เดือน หรือค่าซ่อมสะสมถึงครึ่งหนึ่งของราคาซื้อ</p>
            {s.replace_units.length ? (
              <div className="overflow-x-auto"><table className="table">
                <thead><tr><th>เครื่อง</th><th>ที่ตั้ง</th><th className="!text-right">อายุ (ปี)</th><th className="!text-right">ซ่อมใน 12 เดือน</th><th className="!text-right">ค่าซ่อมสะสม</th><th className="!text-right">ราคาซื้อ</th></tr></thead>
                <tbody>{s.replace_units.map((u) => (
                  <tr key={u.id}><td><Link className="link" href={`/units/${u.id}`}>{u.code}</Link> {u.brand}</td><td>{u.room_code ?? u.building_name}</td>
                    <td className="num">{num(u.age_years)}</td><td className="num">{u.repairs_12m}</td><td className="num">{num(u.repair_cost)}</td><td className="num">{num(u.price)}</td></tr>))}</tbody>
              </table></div>
            ) : <Empty>ยังไม่มีเครื่องที่เข้าเกณฑ์</Empty>}
          </Section>
        </div>
      </div>
    </>
  );
}
