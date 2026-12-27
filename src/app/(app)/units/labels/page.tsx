import type { Metadata } from "next";
import QRCode from "qrcode";
import { PrintButton } from "@/components/print-button";
import { Empty, PageHead } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { filterUnits } from "@/lib/queries";
import { siteUrl } from "@/lib/site";
import { createClient } from "@/lib/supabase/server";
import type { Unit } from "@/lib/types";

export const metadata: Metadata = { title: "พิมพ์ QR แจ้งซ่อม" };

export default async function Page({ searchParams }: PageProps<"/units/labels">) {
  await requireUser();
  const sp = (await searchParams) as Record<string, string | undefined>;
  const supabase = await createClient();
  const { data, count, error } = await filterUnits(supabase.from("unit_overview").select("*", { count: "exact" }), sp)
    .neq("status", "disposed").order("building_id").order("floor").order("room_no").order("id").limit(300);
  if (error) throw error;
  const base = await siteUrl();
  const labels = await Promise.all(((data ?? []) as Unit[]).map(async (u) => ({ u, svg: await QRCode.toString(`${base}/r/${u.qr_token}`, { type: "svg", margin: 0, errorCorrectionLevel: "M" }) })));
  return (
    <>
      <div className="no-print"><PageHead title="พิมพ์ QR แจ้งซ่อม" sub={`${labels.length} ดวง กระดาษ A4 แถวละ 3 ดวง${(count ?? 0) > 300 ? " (แสดง 300 เครื่องแรก กรองทีละอาคารหรือชั้นเพื่อพิมพ์ที่เหลือ)" : ""}`}><PrintButton /></PageHead></div>
      {!labels.length && <Empty>ไม่มีเครื่องตามตัวกรองนี้</Empty>}
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3 print:grid-cols-3 print:gap-[2mm]">
        {labels.map(({ u, svg }) => (
          <div key={u.id} className="flex break-inside-avoid items-center gap-3 rounded border border-line bg-white p-3 print:h-[32mm] print:gap-[2mm] print:border-black print:p-[2.5mm]">
            <div className="h-24 w-24 shrink-0 print:h-[25mm] print:w-[25mm]" dangerouslySetInnerHTML={{ __html: svg }} />
            <div className="min-w-0 leading-snug">
              <div className="whitespace-nowrap text-sm font-semibold">สแกนแจ้งซ่อมแอร์</div>
              <div className="text-lg font-semibold">{u.room_code ?? `${u.building_code} ชั้น ${u.floor}`}</div>
              <div className="text-sm">{u.code}</div>
              <div className="truncate text-xs">{u.brand} {u.btu.toLocaleString()} BTU</div>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
