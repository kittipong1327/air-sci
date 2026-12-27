import ExcelJS from "exceljs";
import type { NextRequest } from "next/server";
import { getProfile } from "@/lib/auth";
import { intParam } from "@/lib/form";
import { fmtDate, today } from "@/lib/format";
import { AC_TYPES, APPROVAL, MAINT_KINDS, REPAIR_STATUS, SYMPTOMS, UNIT_STATUS } from "@/lib/labels";
import { filterRepairs, filterUnits } from "@/lib/queries";
import { createClient } from "@/lib/supabase/server";
import type { Repair, Unit } from "@/lib/types";

type Cell = string | number | Date | null;
type Col<T> = [head: string, width: number, get: (r: T) => Cell, kind?: "money" | "int" | "date"];

const date = (s: string | null) => (s ? new Date(s + "T00:00:00Z") : null);

const UNITS: Col<Unit>[] = [
  ["รหัสเครื่อง", 12, (u) => u.code], ["หมายเลขครุภัณฑ์", 30, (u) => u.asset_no], ["อาคาร", 26, (u) => u.building_name], ["ชั้น", 7, (u) => u.floor, "int"],
  ["รหัสห้อง", 12, (u) => u.room_code], ["ชื่อห้อง", 24, (u) => u.room_name], ["ตำแหน่งในห้อง", 20, (u) => u.position_note], ["ตำแหน่งคอยล์ร้อน", 20, (u) => u.outdoor_location],
  ["ยี่ห้อ", 18, (u) => u.brand], ["รุ่น", 18, (u) => u.model], ["ชนิด", 18, (u) => AC_TYPES[u.ac_type]], ["BTU", 11, (u) => u.btu, "int"], ["Inverter", 10, (u) => (u.is_inverter ? "ใช่" : "ไม่ใช่")],
  ["เฟส", 7, (u) => u.phase, "int"], ["แรงดัน (V)", 11, (u) => u.voltage, "int"], ["เบรกเกอร์ (A)", 13, (u) => u.breaker_amp], ["น้ำยา", 10, (u) => u.refrigerant], ["SEER", 8, (u) => u.seer], ["ฉลากเบอร์", 11, (u) => u.energy_label, "int"],
  ["Serial คอยล์เย็น", 20, (u) => u.serial_indoor], ["Serial คอยล์ร้อน", 20, (u) => u.serial_outdoor], ["วันที่ติดตั้ง", 14, (u) => date(u.installed_on), "date"], ["ราคา (บาท)", 14, (u) => u.price, "money"],
  ["ผู้ขาย", 22, (u) => u.vendor], ["แหล่งงบ", 20, (u) => u.fund_source], ["ประกันตัวเครื่องถึง", 18, (u) => date(u.warranty_until), "date"], ["ประกันคอมเพรสเซอร์ถึง", 21, (u) => date(u.compressor_warranty_until), "date"],
  ["สถานะ", 14, (u) => UNIT_STATUS[u.status]], ["ล้างล่าสุด", 14, (u) => date(u.last_cleaned_on), "date"], ["ล้างครั้งถัดไป", 14, (u) => date(u.next_clean_on), "date"],
  ["จำนวนครั้งที่ซ่อม", 16, (u) => u.repairs_total, "int"], ["ค่าซ่อมสะสม (บาท)", 18, (u) => u.repair_cost, "money"], ["ควรพิจารณาเปลี่ยน", 18, (u) => (u.should_replace ? "ใช่" : "")], ["หมายเหตุ", 30, (u) => u.note],
];

const REPAIRS: Col<Repair>[] = [
  ["เลขที่งาน", 12, (r) => r.code], ["ปีงบประมาณ", 13, (r) => r.fiscal_year, "int"], ["สถานะ", 14, (r) => REPAIR_STATUS[r.status]], ["วันที่แจ้ง", 14, (r) => date(r.reported_on), "date"], ["วันที่เริ่ม", 14, (r) => date(r.started_on), "date"], ["วันที่เสร็จ", 14, (r) => date(r.completed_on), "date"],
  ["รหัสเครื่อง", 12, (r) => r.unit_code], ["หมายเลขครุภัณฑ์", 30, (r) => r.asset_no], ["อาคาร", 26, (r) => r.building_name], ["ชั้น", 7, (r) => r.floor, "int"], ["รหัสห้อง", 12, (r) => r.room_code], ["ชื่อห้อง", 22, (r) => r.room_name], ["ยี่ห้อ", 18, (r) => r.brand], ["BTU", 11, (r) => r.btu, "int"],
  ["อาการ", 20, (r) => SYMPTOMS[r.symptom]], ["รายละเอียดอาการ", 32, (r) => r.symptom_detail], ["สาเหตุ", 28, (r) => r.cause], ["วิธีแก้ไข", 32, (r) => r.solution], ["อะไหล่", 28, (r) => r.parts],
  ["ค่าอะไหล่ (บาท)", 16, (r) => r.parts_cost, "money"], ["ค่าแรง (บาท)", 14, (r) => r.labor_cost, "money"], ["รวม (บาท)", 14, (r) => r.total_cost, "money"],
  ["ช่าง", 20, (r) => r.technician], ["บริษัท", 22, (r) => r.company], ["ผู้แจ้ง", 20, (r) => r.reporter_name], ["ช่องทางติดต่อ", 18, (r) => r.reporter_contact], ["ประกันงานซ่อมถึง", 17, (r) => date(r.repair_warranty_until), "date"], ["การอนุมัติ", 16, (r) => APPROVAL[r.approval_status]], ["เลขที่เอกสาร", 18, (r) => r.approval_doc_no],
];

type Maint = { done_on: string; kind: string; cost: number; performed_by: string | null; note: string | null; fiscal_year: number; ac_units: { code: string; brand: string; floor: number; room_no: string | null; room_name: string | null; buildings: { code: string; name: string } } };
const MAINT: Col<Maint>[] = [
  ["วันที่ทำ", 14, (m) => date(m.done_on), "date"], ["ปีงบประมาณ", 13, (m) => m.fiscal_year, "int"], ["ประเภท", 18, (m) => MAINT_KINDS[m.kind]], ["รหัสเครื่อง", 12, (m) => m.ac_units.code], ["ยี่ห้อ", 18, (m) => m.ac_units.brand],
  ["อาคาร", 26, (m) => m.ac_units.buildings.name], ["ชั้น", 7, (m) => m.ac_units.floor, "int"], ["รหัสห้อง", 12, (m) => (m.ac_units.room_no ? `${m.ac_units.buildings.code}-${m.ac_units.room_no}` : null)], ["ชื่อห้อง", 24, (m) => m.ac_units.room_name],
  ["ค่าใช้จ่าย (บาท)", 16, (m) => m.cost, "money"], ["ผู้ทำ", 22, (m) => m.performed_by], ["หมายเหตุ", 30, (m) => m.note],
];

const col = (n: number): string => (n > 26 ? col(Math.floor((n - 1) / 26)) : "") + String.fromCharCode(65 + ((n - 1) % 26));

function addSheet<T>(wb: ExcelJS.Workbook, title: string, name: string, cols: Col<T>[], rows: T[]) {
  const ws = wb.addWorksheet(name, { views: [{ state: "frozen", ySplit: 4, xSplit: 1 }], pageSetup: { orientation: "landscape", paperSize: 9, fitToPage: true, fitToWidth: 1, fitToHeight: 0 } });
  ws.columns = cols.map(([, width]) => ({ width, style: { font: { name: "TH Sarabun New", size: 14 } } }));
  ws.getCell("A1").value = title;
  ws.getCell("A1").font = { name: "TH Sarabun New", size: 18, bold: true };
  ws.getCell("A2").value = `คณะวิทยาศาสตร์และเทคโนโลยี ข้อมูล ณ วันที่ ${fmtDate(today())} จำนวน ${rows.length} รายการ`;
  const head = ws.getRow(4);
  head.values = cols.map(([h]) => h);
  head.eachCell((c) => {
    c.font = { name: "TH Sarabun New", size: 14, bold: true, color: { argb: "FFFFFFFF" } };
    c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF10314F" } };
    c.alignment = { vertical: "middle", wrapText: true };
  });
  for (const r of rows) ws.addRow(cols.map(([, , get]) => get(r)));
  cols.forEach(([, , , kind], i) => {
    const c = ws.getColumn(i + 1);
    // d mmm bbbb แสดงปี พ.ศ. ใน Excel โดยค่าจริงยังเป็นวันที่ เรียงและกรองได้
    if (kind === "date") c.numFmt = "[$-41E]d mmm bbbb";
    if (kind === "money") {
      c.numFmt = "#,##0.00";
      if (rows.length) {
        const cell = ws.getCell(rows.length + 5, i + 1);
        const L = col(i + 1);
        cell.value = { formula: `SUM(${L}5:${L}${rows.length + 4})`, result: rows.reduce((s, r) => s + Number(cols[i][2](r) ?? 0), 0) };
        cell.font = { name: "TH Sarabun New", size: 14, bold: true };
      }
    }
    if (kind === "int" && cols[i][0] === "BTU") c.numFmt = "#,##0";
  });
  if (rows.length && cols.some((c) => c[3] === "money")) { const c = ws.getCell(rows.length + 5, 1); c.value = "รวม"; c.font = { name: "TH Sarabun New", size: 14, bold: true }; c.numFmt = "General"; }
  ws.autoFilter = { from: { row: 4, column: 1 }, to: { row: 4 + rows.length, column: cols.length } };
}

/** Supabase คืนได้ครั้งละไม่เกิน 1,000 แถว จึงดึงเป็นชุด */
async function all<T>(page: (from: number, to: number) => PromiseLike<{ data: unknown; error: { message: string } | null }>) {
  const out: T[] = [];
  for (let i = 0; ; i += 1000) {
    const { data, error } = await page(i, i + 999);
    if (error) throw new Error(error.message);
    out.push(...(data as T[]));
    if ((data as T[]).length < 1000) return out;
  }
}

export async function GET(req: NextRequest, ctx: RouteContext<"/export/[type]">) {
  if (!(await getProfile())) return new Response("ไม่มีสิทธิ์", { status: 403 });
  const { type } = await ctx.params;
  const p = Object.fromEntries(req.nextUrl.searchParams);
  const supabase = await createClient();
  const wb = new ExcelJS.Workbook();
  let file: string;
  if (type === "units") {
    const rows = await all<Unit>((a, b) => filterUnits(supabase.from("unit_overview").select("*"), p).order("building_id").order("floor").order("room_no").order("id").range(a, b));
    addSheet(wb, "ทะเบียนเครื่องปรับอากาศ", "ทะเบียนแอร์", UNITS, rows);
    file = "ทะเบียนแอร์";
  } else if (type === "repairs") {
    const rows = await all<Repair>((a, b) => filterRepairs(supabase.from("repair_overview").select("*"), p).order("reported_on").order("id").range(a, b));
    addSheet(wb, `ประวัติการซ่อมเครื่องปรับอากาศ${p.fy ? ` ปีงบประมาณ ${p.fy}` : ""}`, "ประวัติการซ่อม", REPAIRS, rows);
    file = "ประวัติการซ่อม";
  } else if (type === "maintenance") {
    const fy = intParam(p.fy);
    const rows = await all<Maint>((a, b) => {
      let q = supabase.from("maintenances").select("*, ac_units(code, brand, floor, room_no, room_name, buildings(code, name))");
      if (fy) q = q.eq("fiscal_year", fy);
      return q.order("done_on").order("id").range(a, b);
    });
    addSheet(wb, `ประวัติการล้างและบำรุงรักษา${fy ? ` ปีงบประมาณ ${fy}` : ""}`, "งานล้าง", MAINT, rows);
    file = "งานล้างแอร์";
  } else return new Response("ไม่พบรายงานนี้", { status: 404 });
  const name = `${file}${/^\d{4}$/.test(p.fy ?? "") ? `_ปีงบ${p.fy}` : ""}_${today()}.xlsx`;
  return new Response((await wb.xlsx.writeBuffer()) as ArrayBuffer, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="report.xlsx"; filename*=UTF-8''${encodeURIComponent(name)}`,
      "Cache-Control": "private, no-store",
    },
  });
}
