import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHead } from "@/components/ui";
import { UnitForm } from "@/components/unit-form";
import { requireUser } from "@/lib/auth";
import { getBuildings } from "@/lib/data";
import { intParam } from "@/lib/form";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "แก้ไขข้อมูลเครื่อง" };

export default async function Page({ params }: PageProps<"/units/[id]/edit">) {
  await requireUser("admin");
  const id = intParam((await params).id);
  if (!id) notFound();
  const supabase = await createClient();
  const { data } = await supabase.from("ac_units").select("*").eq("id", id).maybeSingle();
  if (!data) notFound();
  return (
    <>
      <PageHead title={`แก้ไข ${data.code}`} />
      <UnitForm buildings={await getBuildings()} unit={data} id={id} />
    </>
  );
}
