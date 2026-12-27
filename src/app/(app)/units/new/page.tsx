import type { Metadata } from "next";
import { PageHead } from "@/components/ui";
import { UnitForm } from "@/components/unit-form";
import { requireUser } from "@/lib/auth";
import { getBuildings } from "@/lib/data";
import { intParam } from "@/lib/form";
import { createClient } from "@/lib/supabase/server";
import type { Unit } from "@/lib/types";

export const metadata: Metadata = { title: "เพิ่มเครื่องปรับอากาศ" };

export default async function Page({ searchParams }: PageProps<"/units/new">) {
  await requireUser("admin");
  const copy = intParam((await searchParams).copy);
  let unit: Partial<Unit> | undefined;
  if (copy) {
    const supabase = await createClient();
    const { data } = await supabase.from("ac_units").select("*").eq("id", copy).maybeSingle();
    // ข้อมูลเฉพาะตัวเครื่องไม่คัดลอก
    if (data) unit = { ...data, asset_no: null, serial_indoor: null, serial_outdoor: null, position_note: null, status: "normal" };
  }
  return (
    <>
      <PageHead title="เพิ่มเครื่องปรับอากาศ" sub={unit ? "คัดลอกสเปกจากเครื่องเดิมแล้ว ตรวจที่ตั้งและกรอก Serial ใหม่" : "ช่องที่มี * ต้องกรอก ช่องอื่นเติมภายหลังได้"} />
      <UnitForm buildings={await getBuildings()} unit={unit} id={null} />
    </>
  );
}
