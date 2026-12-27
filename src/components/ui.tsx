import type { ReactNode } from "react";
import Link from "next/link";
import { REPAIR_STATUS, UNIT_STATUS } from "@/lib/labels";

const TONE = {
  good: "bg-[#e6f6e8] text-good", warn: "bg-[#fff3d6] text-warn", bad: "bg-[#fde8e8] text-bad",
  info: "bg-accent-soft text-[#1757ac]", mute: "bg-[#e9eef3] text-sub",
};
type Tone = keyof typeof TONE;

export const Badge = ({ tone = "mute", children }: { tone?: Tone; children: ReactNode }) => (
  <span className={`inline-block whitespace-nowrap rounded px-2 py-0.5 text-sm font-medium ${TONE[tone]}`}>{children}</span>
);

const UNIT_TONE: Record<string, Tone> = { normal: "good", pending_repair: "warn", broken: "bad", pending_disposal: "mute", disposed: "mute" };
const REPAIR_TONE: Record<string, Tone> = {
  new: "bad", accepted: "info", in_progress: "info", waiting_parts: "warn", waiting_approval: "warn", done: "good", cancelled: "mute",
};
export const UnitBadge = ({ s }: { s: string }) => <Badge tone={UNIT_TONE[s]}>{UNIT_STATUS[s]}</Badge>;
export const RepairBadge = ({ s }: { s: string }) => <Badge tone={REPAIR_TONE[s]}>{REPAIR_STATUS[s]}</Badge>;

export const PageHead = ({ title, sub, children }: { title: ReactNode; sub?: ReactNode; children?: ReactNode }) => (
  <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
    <div className="min-w-0">
      <h1 className="text-2xl font-semibold">{title}</h1>
      {sub && <p className="mt-0.5 text-sub">{sub}</p>}
    </div>
    {children && <div className="no-print flex flex-wrap gap-2">{children}</div>}
  </div>
);

export const Section = ({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) => (
  <section className="card min-w-0">
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3">
      <h2 className="font-semibold">{title}</h2>
      {action}
    </div>
    <div className="p-4">{children}</div>
  </section>
);

export const Field = ({ label, hint, required, wide, children }: { label: string; hint?: string; required?: boolean; wide?: boolean; children: ReactNode }) => (
  <label className={`block min-w-0 ${wide ? "sm:col-span-2" : ""}`}>
    <span className="mb-1 block text-sm font-medium">
      {label}
      {required && <span className="text-bad"> *</span>}
    </span>
    {children}
    {hint && <span className="mt-1 block text-sm text-sub">{hint}</span>}
  </label>
);

export const Options = ({ of }: { of: Record<string, string> }) =>
  Object.entries(of).map(([v, l]) => <option key={v} value={v}>{l}</option>);

export const Facts = ({ rows }: { rows: [string, ReactNode][] }) => (
  <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
    {rows.map(([k, v]) => (
      <div key={k} className="min-w-0">
        <dt className="text-sm text-sub">{k}</dt>
        <dd className="break-words">{v === null || v === undefined || v === "" ? "-" : v}</dd>
      </div>
    ))}
  </dl>
);

export const Empty = ({ children }: { children: ReactNode }) => <p className="px-4 py-10 text-center text-sub">{children}</p>;

export function Pager({ page, size, total, params }: { page: number; size: number; total: number; params: Record<string, string | undefined> }) {
  const last = Math.max(1, Math.ceil(total / size));
  const href = (p: number) => {
    const s = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) if (v) s.set(k, v);
    s.set("page", String(p));
    return `?${s}`;
  };
  return (
    <div className="flex items-center justify-between gap-3 px-4 py-3 text-sm text-sub">
      <span>ทั้งหมด {total.toLocaleString()} รายการ</span>
      {last > 1 && (
        <span className="flex items-center gap-3">
          {page > 1 && <Link className="link" href={href(page - 1)}>ก่อนหน้า</Link>}
          หน้า {page} จาก {last}
          {page < last && <Link className="link" href={href(page + 1)}>ถัดไป</Link>}
        </span>
      )}
    </div>
  );
}
