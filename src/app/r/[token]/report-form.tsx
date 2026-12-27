"use client";
import { startTransition, useActionState } from "react";
import { submitReport } from "@/app/actions/report";
import { Uploader } from "@/components/uploader";
import { SYMPTOMS } from "@/lib/labels";

export function ReportForm({ token }: { token: string }) {
  const [state, run, pending] = useActionState(submitReport.bind(null, token), null);
  if (state?.ok)
    return (
      <div role="status" className="card mt-3 p-6 text-center">
        <p className="text-xl font-semibold text-good">รับแจ้งซ่อมแล้ว</p>
        <p className="mt-2">เลขที่แจ้งซ่อม <b>{state.ok}</b></p>
        <p className="mt-1 text-sub">สแกน QR เดิมอีกครั้งเพื่อดูสถานะงานได้ตลอดเวลา</p>
      </div>
    );
  return (
    <form className="card mt-3 space-y-5 p-4" onSubmit={(e) => { e.preventDefault(); const d = new FormData(e.currentTarget); startTransition(() => run(d)); }}>
      <fieldset>
        <legend className="mb-2 font-medium">อาการที่พบ <span className="text-bad">*</span></legend>
        <div className="grid grid-cols-2 gap-2">
          {Object.entries(SYMPTOMS).map(([v, l]) => (
            <label key={v} className="flex min-h-12 cursor-pointer items-center gap-2 rounded-md border border-[#7f90a3] px-3 py-2 leading-tight has-checked:border-accent has-checked:bg-accent-soft">
              <input type="radio" name="symptom" value={v} required className="h-4 w-4 shrink-0 accent-accent" />{l}
            </label>
          ))}
        </div>
      </fieldset>
      <label className="block"><span className="mb-1 block font-medium">รายละเอียดเพิ่มเติม</span>
        <textarea className="input" name="detail" rows={3} maxLength={1000} /></label>
      <div><span className="mb-1 block font-medium">รูปถ่าย (ถ้ามี)</span><Uploader name="photo" folder={`reports/${token}`} label="ถ่ายหรือเลือกรูป" max={3} /></div>
      <label className="block"><span className="mb-1 block font-medium">ชื่อผู้แจ้ง <span className="text-bad">*</span></span>
        <input className="input" name="name" autoComplete="name" required maxLength={100} /></label>
      <label className="block"><span className="mb-1 block font-medium">เบอร์โทรหรือช่องทางติดต่อ</span>
        <input className="input" name="contact" autoComplete="tel" maxLength={100} /></label>
      <label className="flex items-center gap-2"><input type="checkbox" name="urgent" className="h-5 w-5 accent-accent" />เร่งด่วน เช่น มีการเรียนการสอนหรือมีสารเคมีที่ต้องคุมอุณหภูมิ</label>
      {state?.error && <p role="alert" className="rounded-md bg-[#fde8e8] px-3 py-2 text-bad">{state.error}</p>}
      <button className="btn btn-primary w-full" disabled={pending}>{pending ? "กำลังส่ง…" : "ส่งแจ้งซ่อม"}</button>
    </form>
  );
}
