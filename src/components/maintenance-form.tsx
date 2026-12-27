import type { ReactNode } from "react";
import { addMaintenance } from "@/app/actions/maintenance";
import { MAINT_KINDS } from "@/lib/labels";
import { today } from "@/lib/format";
import { ActionForm, DateInput } from "./form";
import { Field, Options } from "./ui";

/** ใช้ได้ทั้งเครื่องเดียว (unitId) และหลายเครื่อง (children คือตารางที่มี checkbox ชื่อ unit) */
export function MaintenanceForm({ unitId, children }: { unitId?: number; children?: ReactNode }) {
  return (
    <ActionForm sticky={!unitId} action={addMaintenance} submit={unitId ? "บันทึกการล้าง" : "บันทึกให้เครื่องที่เลือก"} className={unitId ? "mt-3 space-y-3" : "space-y-4"}>
      {unitId && <input type="hidden" name="unit" value={unitId} />}
      <div className={unitId ? "space-y-3" : "card grid gap-4 p-4 sm:grid-cols-2 lg:grid-cols-5"}>
        <Field label="วันที่ทำ" required><DateInput name="done_on" defaultValue={today()} max={today()} required /></Field>
        <Field label="ประเภท"><select className="input" name="kind"><Options of={MAINT_KINDS} /></select></Field>
        <Field label="ค่าใช้จ่ายต่อเครื่อง (บาท)"><input className="input" name="cost" type="number" min="0" step="0.01" /></Field>
        <Field label="ผู้ทำหรือบริษัท"><input className="input" name="performed_by" /></Field>
        <Field label="หมายเหตุ"><input className="input" name="note" /></Field>
      </div>
      {children}
    </ActionForm>
  );
}
