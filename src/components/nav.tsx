"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";

const ICONS: Record<string, string> = {
  dash: "M4 20V11M10 20V4M16 20v-6M21 20H3", unit: "M3 6h18v8H3zM6 11h12M7 18v2M12 18v3M17 18v2",
  repair: "M14.5 6.5a4 4 0 0 0-5.2 5.2L4 17l3 3 5.3-5.3a4 4 0 0 0 5.2-5.2L15 12l-3-3z", clean: "M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z",
  bell: "M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 21h4", gear: "M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2 2M16.4 16.4l2 2M18.4 5.6l-2 2M7.6 16.4l-2 2",
};
const Icon = ({ d }: { d: string }) => (
  <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={ICONS[d]} /></svg>
);

export function Nav({ admin, initialNew }: { admin: boolean; initialNew: number }) {
  const path = usePathname();
  const router = useRouter();
  const [count, setCount] = useState(initialNew);
  const [toast, setToast] = useState(false);
  const last = useRef(initialNew);

  // ตรวจงานแจ้งซ่อมใหม่ทุก 45 วินาที เฉพาะเมื่อเปิดหน้าจออยู่
  useEffect(() => {
    const supabase = createClient();
    const tick = async () => {
      if (document.hidden) return;
      const { count: n, error } = await supabase.from("repairs").select("id", { count: "exact", head: true }).eq("status", "new");
      if (error || n == null) return;
      if (n > last.current) { setToast(true); router.refresh(); }
      last.current = n;
      setCount(n);
    };
    const t = setInterval(tick, 45000);
    document.addEventListener("visibilitychange", tick);
    return () => { clearInterval(t); document.removeEventListener("visibilitychange", tick); };
  }, [router]);

  const items = [
    ["/", "แดชบอร์ด", "dash"], ["/units", "ทะเบียนแอร์", "unit"], ["/repairs", "งานซ่อม", "repair"],
    ["/maintenance", "งานล้าง", "clean"], ["/alerts", "แจ้งเตือน", "bell"], ...(admin ? [["/settings", "ตั้งค่า", "gear"]] : []),
  ];
  return (
    <>
      <nav aria-label="เมนูหลัก" className="no-print fixed inset-x-0 bottom-0 z-20 flex border-t border-line bg-white lg:static lg:flex-col lg:gap-1 lg:border-0 lg:bg-transparent lg:px-3">
        {items.map(([href, label, icon]) => {
          const on = href === "/" ? path === "/" : path.startsWith(href);
          return (
            <Link key={href} href={href} aria-current={on ? "page" : undefined}
              className={`relative flex min-w-0 flex-1 flex-col items-center gap-0.5 px-1 py-2 text-xs lg:flex-none lg:flex-row lg:gap-3 lg:rounded-md lg:px-3 lg:py-2.5 lg:text-[15px] ${on ? "font-semibold text-accent lg:bg-white/15 lg:text-white" : "text-sub lg:text-[#c8d8e8] lg:hover:bg-white/10"}`}>
              <Icon d={icon} />
              <span className="truncate">{label}</span>
              {href === "/repairs" && count > 0 && (
                <span className="absolute left-1/2 top-1 ml-1.5 rounded-full bg-[#dc3c3d] px-1.5 text-xs font-semibold text-white lg:static lg:ml-auto" aria-label={`งานใหม่ ${count} รายการ`}>{count}</span>
              )}
            </Link>
          );
        })}
      </nav>
      {toast && (
        <div role="status" className="fixed right-4 top-4 z-30 flex items-center gap-3 rounded-lg bg-navy px-4 py-3 text-white shadow-lg">
          <Link href="/repairs?status=new" onClick={() => setToast(false)} className="underline underline-offset-2">มีรายการแจ้งซ่อมใหม่</Link>
          <button aria-label="ปิด" className="cursor-pointer px-1 text-lg leading-none" onClick={() => setToast(false)}>×</button>
        </div>
      )}
    </>
  );
}
