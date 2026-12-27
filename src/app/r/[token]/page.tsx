import type { Metadata } from "next";
import Link from "next/link";
import { getProfile } from "@/lib/auth";
import { fmtDate, num, place } from "@/lib/format";
import { AC_TYPES, SYMPTOMS } from "@/lib/labels";
import { createClient } from "@/lib/supabase/server";
import { RepairBadge } from "@/components/ui";
import { ReportForm } from "./report-form";

export const metadata: Metadata = { title: "แจ้งซ่อมเครื่องปรับอากาศ" };

export default async function Page({ params }: PageProps<"/r/[token]">) {
  const { token } = await params;
  const supabase = await createClient();
  const { data: u } = await supabase.rpc("unit_by_token", { p_token: token });
  if (!u)
    return (
      <main className="mx-auto max-w-md p-6 pt-20 text-center">
        <h1 className="text-xl font-semibold">ไม่พบเครื่องปรับอากาศนี้</h1>
        <p className="mt-2 text-sub">QR อาจเป็นของเครื่องที่จำหน่ายแล้ว กรุณาติดต่อผู้ดูแลอาคาร</p>
      </main>
    );
  const me = await getProfile();
  return (
    <main className="mx-auto max-w-md p-4 pb-12">
      <h1 className="mt-2 text-2xl font-semibold">แจ้งซ่อมแอร์</h1>
      <div className="mt-3 rounded-lg bg-navy p-4 text-white">
        <div className="text-lg font-semibold">{place({ ...u, building_name: u.building })}</div>
        <div className="text-[#c8d8e8]">{u.code} {u.brand} {num(u.btu)} BTU ({AC_TYPES[u.ac_type]})</div>
        {me && <Link href={`/units/${u.id}`} className="mt-2 inline-block underline underline-offset-2">เปิดข้อมูลเครื่องนี้</Link>}
      </div>
      {u.open && (
        <div className="card mt-3 p-4">
          <p className="font-medium">เครื่องนี้มีงานซ่อมค้างอยู่แล้ว</p>
          <p className="mt-1">{SYMPTOMS[u.open.symptom]} แจ้งเมื่อ {fmtDate(u.open.reported_on)} <RepairBadge s={u.open.status} /></p>
          <p className="mt-1 text-sm text-sub">ถ้าเป็นอาการเดียวกัน ไม่ต้องแจ้งซ้ำ</p>
        </div>
      )}
      <ReportForm token={token} />
    </main>
  );
}
