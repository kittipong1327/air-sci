import Link from "next/link";
import { Nav } from "@/components/nav";
import { logout } from "@/app/actions/auth";
import { requireUser } from "@/lib/auth";
import { ROLES } from "@/lib/labels";
import { createClient } from "@/lib/supabase/server";

export default async function Layout({ children }: { children: React.ReactNode }) {
  const me = await requireUser();
  const supabase = await createClient();
  const { count } = await supabase.from("repairs").select("id", { count: "exact", head: true }).eq("status", "new");
  return (
    <div className="lg:flex lg:min-h-dvh print:block">
      <aside className="no-print flex items-center justify-between bg-navy px-4 py-3 text-white lg:sticky lg:top-0 lg:h-dvh lg:w-60 lg:shrink-0 lg:flex-col lg:items-stretch lg:justify-start lg:px-0 lg:py-5">
        <Link href="/" className="lg:mb-5 lg:px-6">
          <span className="block font-semibold leading-tight">ฐานข้อมูลเครื่องปรับอากาศ</span>
          <span className="hidden text-sm text-[#c8d8e8] lg:block">คณะวิทยาศาสตร์และเทคโนโลยี</span>
        </Link>
        <Nav admin={me.role === "admin"} initialNew={count ?? 0} />
        <div className="flex items-center gap-3 text-sm lg:mt-auto lg:block lg:px-6">
          <Link href="/account" className="block max-w-32 truncate underline-offset-2 hover:underline lg:max-w-none">{me.full_name}</Link>
          <span className="hidden text-[#c8d8e8] lg:block">{ROLES[me.role]}</span>
          <form action={logout}><button className="cursor-pointer whitespace-nowrap py-1 text-[#c8d8e8] underline underline-offset-2">ออกจากระบบ</button></form>
        </div>
      </aside>
      <main className="mx-auto min-w-0 max-w-6xl flex-1 p-4 pb-24 lg:p-8 print:max-w-none print:p-0">{children}</main>
    </div>
  );
}
