import type { Metadata } from "next";
import { ActionForm } from "@/components/form";
import { Field } from "@/components/ui";
import { login } from "../actions/auth";

export const metadata: Metadata = { title: "เข้าสู่ระบบ" };

export default async function Page({ searchParams }: PageProps<"/login">) {
  const { next, error } = await searchParams;
  return (
    <main className="mx-auto grid min-h-dvh max-w-sm content-center p-5">
      <h1 className="text-2xl font-semibold">ฐานข้อมูลเครื่องปรับอากาศ</h1>
      <p className="mb-6 text-sub">คณะวิทยาศาสตร์และเทคโนโลยี</p>
      {error === "inactive" && <p className="mb-4 rounded-md bg-[#fff3d6] px-3 py-2 text-warn">บัญชีนี้ยังไม่ได้รับสิทธิ์ใช้งาน กรุณาติดต่อผู้ดูแลระบบ</p>}
      <ActionForm action={login} submit="เข้าสู่ระบบ" className="card space-y-4 p-5">
        <input type="hidden" name="next" value={typeof next === "string" ? next : "/"} />
        <Field label="อีเมล"><input className="input" name="email" type="email" autoComplete="username" required /></Field>
        <Field label="รหัสผ่าน"><input className="input" name="password" type="password" autoComplete="current-password" required /></Field>
      </ActionForm>
      <p className="mt-4 text-sm text-sub">ลืมรหัสผ่าน ให้ผู้ดูแลระบบตั้งรหัสใหม่ให้ ส่วนการแจ้งซ่อมให้สแกน QR ที่ติดบนเครื่อง ไม่ต้องเข้าสู่ระบบ</p>
    </main>
  );
}
