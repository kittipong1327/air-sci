"use client";
import { useState, type ReactNode } from "react";
import { saveUnit } from "@/app/actions/units";
import { AC_TYPES, BRANDS, REFRIGERANTS, UNIT_STATUS } from "@/lib/labels";
import type { Building, Unit } from "@/lib/types";
import { ActionForm, DateInput } from "./form";
import { Field, Options } from "./ui";
import { Uploader } from "./uploader";

const Group = ({ title, children }: { title: string; children: ReactNode }) => (
  <fieldset className="card p-4"><legend className="sr-only">{title}</legend><h2 className="mb-3 font-semibold">{title}</h2><div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{children}</div></fieldset>
);

/** unit = เครื่องที่แก้ไขหรือต้นแบบที่คัดลอก, id = null เมื่อเพิ่มใหม่ */
export function UnitForm({ buildings, unit: u, id }: { buildings: Building[]; unit?: Partial<Unit>; id: number | null }) {
  const [building, setBuilding] = useState(u?.building_id ?? buildings[0].id);
  const [floor, setFloor] = useState(u?.floor ?? buildings[0].floors[0]);
  const [room, setRoom] = useState(u?.room_no ?? "");
  const b = buildings.find((x) => x.id === building)!;
  const T = ({ name, label, ...p }: { name: keyof Unit; label: string; hint?: string; type?: string; required?: boolean; list?: string; step?: string; min?: number; max?: number }) => {
    const { hint, required, type = "text", ...rest } = p;
    return <Field label={label} hint={hint} required={required}><input className="input" name={name} type={type} inputMode={type === "number" ? "decimal" : undefined} defaultValue={(u?.[name] as string) ?? ""} required={required} {...rest} /></Field>;
  };
  return (
    <ActionForm action={saveUnit.bind(null, id)} submit={id ? "บันทึกการแก้ไข" : "เพิ่มเครื่องนี้"} className="space-y-4">
      <Group title="ที่ตั้ง">
        <Field label="อาคาร" required>
          <select className="input" name="building_id" value={building} onChange={(e) => { const x = buildings.find((y) => y.id === +e.target.value)!; setBuilding(x.id); if (!x.floors.includes(floor)) setFloor(x.floors[0]); }}>
            {buildings.map((x) => <option key={x.id} value={x.id}>{x.code} {x.name}</option>)}
          </select>
        </Field>
        <Field label="เลขห้อง" hint={/^\d{3}$/.test(room) ? `รหัสห้อง ${b.code}-${room}` : "ตัวเลข 3 หลัก เช่น 101 คือชั้น 1 ห้อง 01 เว้นว่างได้ถ้าไม่ใช่ห้อง"}>
          <input className="input" name="room_no" value={room} inputMode="numeric" pattern="[0-9]{3}" title="ตัวเลข 3 หลัก เช่น 101"
            onChange={(e) => { setRoom(e.target.value); const f = +e.target.value[0]; if (b.floors.includes(f)) setFloor(f); }} />
        </Field>
        <Field label="ชั้น" required><select className="input" name="floor" value={floor} onChange={(e) => setFloor(+e.target.value)}>{b.floors.map((f) => <option key={f}>{f}</option>)}</select></Field>
        {T({ name: "room_name", label: "ชื่อห้อง", hint: "เช่น ห้องปฏิบัติการเคมี 1" })}
        {T({ name: "position_note", label: "ตำแหน่งในห้อง", hint: "เช่น ผนังฝั่งประตู ตัวที่ 2" })}
        {T({ name: "outdoor_location", label: "ตำแหน่งคอยล์ร้อน", hint: "เช่น ดาดฟ้า ฝั่งทิศเหนือ" })}
      </Group>
      <Group title="ตัวเครื่อง">
        <Field label="ยี่ห้อ" required><input className="input" name="brand" list="brands" defaultValue={u?.brand ?? ""} required /><datalist id="brands">{BRANDS.map((x) => <option key={x} value={x} />)}</datalist></Field>
        {T({ name: "model", label: "รุ่น" })}
        <Field label="ชนิดเครื่อง" required><select className="input" name="ac_type" defaultValue={u?.ac_type ?? "wall"}><Options of={AC_TYPES} /></select></Field>
        {T({ name: "btu", label: "ขนาด (BTU/ชม.)", type: "number", required: true, min: 1000, max: 2000000 })}
        {T({ name: "asset_no", label: "หมายเลขครุภัณฑ์", hint: "เว้นว่างไว้ก่อนได้ แล้วเติมเมื่อได้รับเลข" })}
        <Field label="สถานะ"><select className="input" name="status" defaultValue={u?.status ?? "normal"}><Options of={UNIT_STATUS} /></select></Field>
        {T({ name: "serial_indoor", label: "Serial คอยล์เย็น" })}
        {T({ name: "serial_outdoor", label: "Serial คอยล์ร้อน" })}
        <Field label="ชนิดน้ำยา"><input className="input" name="refrigerant" list="gas" defaultValue={u?.refrigerant ?? ""} /><datalist id="gas">{REFRIGERANTS.map((x) => <option key={x} value={x} />)}</datalist></Field>
        {T({ name: "seer", label: "ค่า SEER", type: "number", step: "0.01" })}
        <Field label="ฉลากเบอร์"><select className="input" name="energy_label" defaultValue={u?.energy_label ?? ""}><option value="">ไม่ระบุ</option>{[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>เบอร์ {n}</option>)}</select></Field>
        <label className="flex items-center gap-2 sm:mt-7"><input type="checkbox" name="is_inverter" defaultChecked={u?.is_inverter} className="h-5 w-5 accent-accent" />ระบบ Inverter</label>
      </Group>
      <Group title="ระบบไฟฟ้า">
        <Field label="เฟส"><select className="input" name="phase" defaultValue={u?.phase ?? 1}><option value="1">1 เฟส</option><option value="3">3 เฟส</option></select></Field>
        <Field label="แรงดัน (V)"><select className="input" name="voltage" defaultValue={u?.voltage ?? 220}><option>220</option><option>380</option></select></Field>
        {T({ name: "breaker_amp", label: "เบรกเกอร์ (A)", type: "number", step: "0.1" })}
      </Group>
      <Group title="การจัดซื้อและประกัน">
        <Field label="วันที่ติดตั้ง"><DateInput name="installed_on" defaultValue={u?.installed_on} /></Field>
        <Field label="ประกันตัวเครื่องถึง"><DateInput name="warranty_until" defaultValue={u?.warranty_until} /></Field>
        <Field label="ประกันคอมเพรสเซอร์ถึง"><DateInput name="compressor_warranty_until" defaultValue={u?.compressor_warranty_until} /></Field>
        {T({ name: "price", label: "ราคา (บาท)", type: "number", step: "0.01" })}
        {T({ name: "vendor", label: "ผู้ขาย" })}
        {T({ name: "fund_source", label: "แหล่งงบประมาณ" })}
        {T({ name: "cleaning_interval_months", label: "ล้างทุกกี่เดือน", type: "number", min: 1, max: 60, hint: "ถ้าไม่กรอก ใช้ 6 เดือน" })}
        <Field label="หมายเหตุ" wide><textarea className="input" name="note" rows={2} defaultValue={u?.note ?? ""} /></Field>
      </Group>
      {!id && (
        <Group title="รูปถ่าย">
          <div><p className="mb-1 text-sm font-medium">รูปเครื่อง</p><Uploader name="photo" folder="units/new" label="ถ่ายหรือเลือกรูป" /></div>
          <div><p className="mb-1 text-sm font-medium">รูปป้ายสเปก</p><Uploader name="plate" folder="units/new" label="ถ่ายหรือเลือกรูป" /></div>
        </Group>
      )}
    </ActionForm>
  );
}
