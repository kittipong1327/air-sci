import type { Metadata } from "next";
import Link from "next/link";
import Form from "next/form";
import { RepairForm } from "@/components/repair-form";
import { Empty, PageHead } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { intParam } from "@/lib/form";
import { num, place, today } from "@/lib/format";
import { filterUnits } from "@/lib/queries";
import { createClient } from "@/lib/supabase/server";
import type { Unit } from "@/lib/types";

export const metadata: Metadata = { title: "บันทึกงานซ่อม" };

export default async function Page({ searchParams }: PageProps<"/repairs/new">) {
  const me = await requireUser("admin", "technician");
  const sp = (await searchParams) as Record<string, string | undefined>;
  const id = intParam(sp.unit);
  const supabase = await createClient();
  if (id) {
    const { data } = await supabase.from("unit_overview").select("*").eq("id", id).maybeSingle();
    if (data) {
      const u = data as Unit;
      return (
        <>
          <PageHead title="บันทึกงานซ่อม" sub={`${u.code} ${u.brand} ${place(u)}`}><Link className="btn" href="/repairs/new">เลือกเครื่องอื่น</Link></PageHead>
          <div className="card p-4"><RepairForm unitId={id} me={me.full_name} today={today()} /></div>
        </>
      );
    }
  }
  const { data } = await filterUnits(supabase.from("unit_overview").select("*"), { q: sp.q }).neq("status", "disposed").order("building_id").order("floor").order("room_no").limit(30);
  const list = (data ?? []) as Unit[];
  return (
    <>
      <PageHead title="บันทึกงานซ่อม" sub="เลือกเครื่องที่ต้องการซ่อม" />
      <Form action="" className="mb-4 flex gap-2"><input className="input" name="q" defaultValue={sp.q} placeholder="เลขห้อง รหัสเครื่อง หรือเลขครุภัณฑ์ เช่น ST1-101" aria-label="ค้นหาเครื่อง" /><button className="btn">ค้นหา</button></Form>
      <div className="card">{list.length ? <ul className="divide-y divide-line">{list.map((u) => (
        <li key={u.id}><Link className="block px-4 py-3 hover:bg-paper" href={`/repairs/new?unit=${u.id}`}><span className="font-medium">{place(u)}</span><span className="block text-sm text-sub">{u.code} {u.brand} {num(u.btu)} BTU {u.position_note}</span></Link></li>))}</ul> : <Empty>ไม่พบเครื่อง</Empty>}</div>
    </>
  );
}
