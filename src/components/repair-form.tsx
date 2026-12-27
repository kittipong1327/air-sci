"use client";
import { useState } from "react";
import { createRepair, updateRepair } from "@/app/actions/repairs";
import { APPROVAL, REPAIR_STATUS, SYMPTOMS } from "@/lib/labels";
import type { Repair } from "@/lib/types";
import { ActionForm, DateInput } from "./form";
import { Field, Options } from "./ui";
import { Uploader } from "./uploader";

export function RepairForm({ repair: r, unitId, me, today }: { repair?: Repair; unitId: number; me: string; today: string }) {
  const [status, setStatus] = useState(r?.status ?? "accepted");
  const [parts, setParts] = useState(String(r?.parts_cost || ""));
  const [labor, setLabor] = useState(String(r?.labor_cost || ""));
  const sum = (Number(parts) || 0) + (Number(labor) || 0);
  return (
    <ActionForm action={r ? updateRepair.bind(null, r.id) : createRepair.bind(null, unitId)} submit="บันทึกงานซ่อม" className="grid gap-4 sm:grid-cols-2">
      <Field label="สถานะงาน"><select className="input" name="status" value={status} onChange={(e) => setStatus(e.target.value)}><Options of={REPAIR_STATUS} /></select></Field>
      <label className="flex items-center gap-2 sm:mt-7"><input type="checkbox" name="urgent" defaultChecked={r?.urgent} className="h-5 w-5 accent-accent" />งานเร่งด่วน</label>
      <Field label="วันที่แจ้ง" required><DateInput name="reported_on" defaultValue={r?.reported_on ?? today} max={today} required /></Field>
      <Field label="วันที่เริ่มซ่อม"><DateInput name="started_on" defaultValue={r?.started_on} /></Field>
      <Field label="ผู้แจ้ง" required><input className="input" name="reporter_name" defaultValue={r?.reporter_name ?? me} required /></Field>
      <Field label="ช่องทางติดต่อผู้แจ้ง"><input className="input" name="reporter_contact" defaultValue={r?.reporter_contact ?? ""} /></Field>
      <Field label="อาการ" required><select className="input" name="symptom" defaultValue={r?.symptom ?? ""} required><option value="" disabled>เลือกอาการ</option><Options of={SYMPTOMS} /></select></Field>
      <Field label="รายละเอียดอาการ"><textarea className="input" name="symptom_detail" rows={2} defaultValue={r?.symptom_detail ?? ""} /></Field>
      <Field label="สาเหตุ"><textarea className="input" name="cause" rows={2} defaultValue={r?.cause ?? ""} /></Field>
      <Field label="วิธีแก้ไข"><textarea className="input" name="solution" rows={2} defaultValue={r?.solution ?? ""} /></Field>
      <Field label="อะไหล่ที่เปลี่ยน" wide><textarea className="input" name="parts" rows={2} defaultValue={r?.parts ?? ""} /></Field>
      <Field label="ค่าอะไหล่ (บาท)"><input className="input" name="parts_cost" type="number" min="0" step="0.01" value={parts} onChange={(e) => setParts(e.target.value)} /></Field>
      <Field label="ค่าแรง (บาท)" hint={`รวม ${sum.toLocaleString("en-US")} บาท`}><input className="input" name="labor_cost" type="number" min="0" step="0.01" value={labor} onChange={(e) => setLabor(e.target.value)} /></Field>
      <Field label="ช่างผู้ซ่อม"><input className="input" name="technician" defaultValue={r?.technician ?? ""} /></Field>
      <Field label="บริษัทหรือร้าน"><input className="input" name="company" defaultValue={r?.company ?? ""} /></Field>
      {status === "done" && <Field label="วันที่ซ่อมเสร็จ" hint="ใช้กำหนดปีงบประมาณ ถ้าเว้นว่างจะใช้วันนี้"><DateInput name="completed_on" defaultValue={r?.completed_on ?? today} max={today} /></Field>}
      <Field label="ประกันงานซ่อมถึง"><DateInput name="repair_warranty_until" defaultValue={r?.repair_warranty_until} /></Field>
      <Field label="สถานะการอนุมัติ"><select className="input" name="approval_status" defaultValue={r?.approval_status ?? "none"}><Options of={APPROVAL} /></select></Field>
      <Field label="เลขที่เอกสารอนุมัติ"><input className="input" name="approval_doc_no" defaultValue={r?.approval_doc_no ?? ""} /></Field>
      {!r && <div className="sm:col-span-2"><p className="mb-1 text-sm font-medium">รูปก่อนซ่อม</p><Uploader name="photo" folder={`units/${unitId}`} label="ถ่ายหรือเลือกรูป" /></div>}
    </ActionForm>
  );
}
