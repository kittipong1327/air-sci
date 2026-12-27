"use client";
import { useId, useState, type ReactNode } from "react";

const nf = (n: number) => Number(n).toLocaleString("en-US", { maximumFractionDigits: 0 });
const compact = (n: number) => (n >= 1e6 ? +(n / 1e6).toFixed(1) + "M" : n >= 1e4 ? +(n / 1e3).toFixed(1) + "K" : nf(n));

function niceMax(v: number) {
  if (v <= 4) return 4;
  const p = 10 ** Math.floor(Math.log10(v));
  return [1, 2, 4, 5, 8, 10].map((m) => m * p).find((m) => m >= v)!;
}

const Tip = ({ children, x }: { children: ReactNode; x: number }) => (
  <div className="pointer-events-none absolute top-0 z-10 whitespace-nowrap rounded-md border border-line bg-white px-3 py-2 text-sm shadow-md"
    style={x > 50 ? { right: `${100 - x}%` } : { left: `${x}%` }}>{children}</div>
);

export function TableView({ head, rows }: { head: string[]; rows: (string | number)[][] }) {
  return (
    <details className="mt-3 text-sm">
      <summary className="cursor-pointer text-sub">ดูเป็นตาราง</summary>
      <div className="overflow-x-auto">
        <table className="table mt-2">
          <thead><tr>{head.map((h, i) => <th key={h} className={i ? "!text-right" : ""}>{h}</th>)}</tr></thead>
          <tbody>{rows.map((r) => <tr key={r[0]}>{r.map((c, i) => <td key={i} className={i ? "num" : ""}>{typeof c === "number" ? nf(c) : c}</td>)}</tr>)}</tbody>
        </table>
      </div>
    </details>
  );
}

/** กราฟแท่งแนวตั้ง ชุดข้อมูลเดียว: ค่าใช้จ่าย พร้อมจำนวนครั้งในกล่องข้อมูล */
export function Columns({ data, unit }: { data: { label: string; full: string; value: number; extra: string }[]; unit: string }) {
  const [on, setOn] = useState<number | null>(null);
  const max = niceMax(Math.max(...data.map((d) => d.value)));
  const top = data.reduce((m, d, i) => (d.value > data[m].value ? i : m), 0);
  return (
    <div className="relative pl-11" onPointerLeave={() => setOn(null)}>
      <div className="relative h-48">
        {[0, 0.25, 0.5, 0.75, 1].map((t) => (
          <div key={t} className="absolute inset-x-0 border-t border-[#e6ebf1]" style={{ bottom: `${t * 100}%` }}>
            <span className="absolute -left-11 w-9 -translate-y-1/2 text-right text-xs tabular-nums text-sub">{compact(max * t)}</span>
          </div>
        ))}
        <div className="absolute inset-0 flex">
          {data.map((d, i) => (
            <button key={d.label} type="button" aria-label={`${d.full} ${nf(d.value)} ${unit} ${d.extra}`} className="relative flex h-full flex-1 items-end justify-center"
              onPointerEnter={() => setOn(i)} onFocus={() => setOn(i)} onBlur={() => setOn(null)}>
              <span className="relative w-[70%] max-w-6 rounded-t" style={{ height: `${(d.value / max) * 100}%`, background: on === i ? "#1757ac" : "#257de0" }}>
                {i === top && d.value > 0 && <span className="absolute bottom-full left-1/2 -translate-x-1/2 pb-0.5 text-xs font-medium tabular-nums">{compact(d.value)}</span>}
              </span>
            </button>
          ))}
        </div>
        {on !== null && (
          <Tip x={((on + 0.5) / data.length) * 100}>
            <div className="font-semibold tabular-nums">{nf(data[on].value)} {unit}</div>
            <div className="text-sub">{data[on].full} {data[on].extra}</div>
          </Tip>
        )}
      </div>
      <div className="mt-1 flex text-center text-xs text-sub">{data.map((d) => <span key={d.label} className={`min-w-0 flex-1 ${data.length > 6 ? "max-sm:odd:invisible" : ""}`}>{d.label}</span>)}</div>
    </div>
  );
}

export function Bars({ data, unit }: { data: { label: string; value: number; extra?: string }[]; unit: string }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <ul className="space-y-2.5">
      {data.map((d) => (
        <li key={d.label} title={`${d.label}: ${nf(d.value)} ${unit}${d.extra ? ` (${d.extra})` : ""}`} className="group">
          <div className="text-sm">{d.label}</div>
          <div className="flex items-center gap-2">
            <span className="h-3.5 rounded-r bg-[#257de0] group-hover:bg-[#1757ac]" style={{ width: `${(d.value / max) * 80}%`, minWidth: d.value ? 2 : 0 }} />
            <span className="text-sm tabular-nums">{nf(d.value)}</span>
          </div>
        </li>
      ))}
    </ul>
  );
}

const PARTS = [["normal", "ใช้งานปกติ", "#0aac23"], ["pending_repair", "รอซ่อม", "#fbb315"], ["broken", "ชำรุด", "#dc3c3d"], ["pending_disposal", "รอจำหน่าย", "#8796a6"]] as const;

export function StatusStack({ data }: { data: ({ name: string } & Record<(typeof PARTS)[number][0], number>)[] }) {
  const id = useId();
  const total = (d: (typeof data)[number]) => PARTS.reduce((s, [k]) => s + d[k], 0);
  const max = Math.max(1, ...data.map(total));
  return (
    <div>
      <div className="mb-3 flex flex-wrap gap-x-4 gap-y-1 text-sm" id={id}>
        {PARTS.map(([k, l, c]) => <span key={k} className="flex items-center gap-1.5"><i className="h-3 w-3 rounded-sm" style={{ background: c }} />{l}</span>)}
      </div>
      <ul className="space-y-2.5">
        {data.map((d) => (
          <li key={d.name}>
            <div className="text-sm">{d.name}</div>
            <div className="flex items-center gap-2">
              <div className="flex h-3.5 gap-0.5" style={{ width: `${(total(d) / max) * 80}%` }}>
                {PARTS.filter(([k]) => d[k] > 0).map(([k, l, c]) => <span key={k} title={`${l} ${d[k]} เครื่อง`} className="h-full last:rounded-r" style={{ flex: d[k], background: c }} />)}
              </div>
              <span className="text-sm tabular-nums">{total(d)}</span>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
