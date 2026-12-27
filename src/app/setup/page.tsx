import type { Metadata } from "next";
import { ActionForm } from "@/components/form";
import { Field } from "@/components/ui";
import { setup } from "../actions/auth";

export const metadata: Metadata = { title: "ตั้งค่าครั้งแรก" };

export default function Page() {
  return (
    <main className="mx-auto grid min-h-dvh max-w-sm content-center p-5">
      <h1 className="text-2xl font-semibold">สร้างบัญชีผู้ดูแลคนแรก</h1>
      <p className="mb-6 text-sub">ใช้ได้ครั้งเดียว ด้วยรหัสตั้งค่าที่ได้รับ</p>
      <ActionForm action={setup} submit="สร้างบัญชีและเข้าสู่ระบบ" className="card space-y-4 p-5">
        <Field label="รหัสตั้งค่า"><input className="input" name="code" autoComplete="off" required /></Field>
        <Field label="ชื่อ-สกุล"><input className="input" name="full_name" autoComplete="name" required /></Field>
        <Field label="อีเมล"><input className="input" name="email" type="email" autoComplete="username" required /></Field>
        <Field label="รหัสผ่าน" hint="อย่างน้อย 8 ตัวอักษร"><input className="input" name="password" type="password" autoComplete="new-password" minLength={8} required /></Field>
      </ActionForm>
    </main>
  );
}
