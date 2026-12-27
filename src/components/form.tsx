"use client";
import { startTransition, useActionState, useState, type ReactNode } from "react";
import type { FormState } from "@/lib/types";

type Action = (prev: FormState, data: FormData) => Promise<FormState>;

/** ส่งฟอร์มเองแทน <form action> เพื่อไม่ให้ React ล้างค่าที่กรอกไว้เมื่อบันทึกไม่ผ่าน */
export function ActionForm({ action, children, submit, className, confirm, tone = "primary", sticky }: {
  action: Action; children?: ReactNode; submit: string; className?: string; confirm?: string; tone?: "primary" | "danger" | "plain"; sticky?: boolean;
}) {
  const [state, run, pending] = useActionState(action, null);
  const [asking, setAsking] = useState(false);
  return (
    <form
      className={className}
      onSubmit={(e) => {
        e.preventDefault();
        if (confirm && !asking) return setAsking(true);
        setAsking(false);
        const data = new FormData(e.currentTarget);
        startTransition(() => run(data));
      }}
    >
      {children}
      {state?.error && <p role="alert" className="rounded-md bg-[#fde8e8] px-3 py-2 text-bad sm:col-span-full">{state.error}</p>}
      {state?.ok && <p role="status" className="rounded-md bg-[#e6f6e8] px-3 py-2 text-good sm:col-span-full">{state.ok}</p>}
      <div className={`flex flex-wrap items-center gap-2 sm:col-span-full ${sticky ? "card sticky bottom-20 z-10 p-3 shadow-md lg:bottom-4" : ""}`}>
        {asking && <span className="text-bad">{confirm}</span>}
        <button className={`btn ${tone === "primary" ? "btn-primary" : tone === "danger" ? "btn-danger" : ""}`} disabled={pending}>
          {pending ? "กำลังบันทึก…" : asking ? "ยืนยัน" : submit}
        </button>
        {asking && <button type="button" className="btn" onClick={() => setAsking(false)}>ไม่ใช่</button>}
      </div>
    </form>
  );
}

const thai = new Intl.DateTimeFormat("th-TH-u-ca-buddhist", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

/** ช่องวันที่ของเบราว์เซอร์แสดงปี ค.ศ. จึงแสดงวันที่ไทยกำกับไว้ */
export function DateInput({ name, defaultValue, required, max }: { name: string; defaultValue?: string | null; required?: boolean; max?: string }) {
  const [v, setV] = useState(defaultValue ?? "");
  const ok = /^\d{4}-\d{2}-\d{2}$/.test(v);
  return (
    <>
      <input className="input" type="date" name={name} value={v} max={max} required={required} onChange={(e) => setV(e.target.value)} />
      <span className="mt-1 block min-h-5 text-sm text-sub">{ok ? thai.format(new Date(v + "T00:00:00Z")) : ""}</span>
    </>
  );
}

/** ช่องเลือกทุกแถวในตาราง */
export const SelectAll = ({ name }: { name: string }) => (
  <input type="checkbox" aria-label="เลือกทั้งหมด" className="h-6 w-6 accent-accent"
    onChange={(e) => e.target.form?.querySelectorAll<HTMLInputElement>(`input[type=checkbox][name="${name}"]`).forEach((c) => { c.checked = e.target.checked; })} />
);
