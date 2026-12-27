import type { Metadata } from "next";
import { changePassword } from "@/app/actions/auth";
import { ActionForm } from "@/components/form";
import { Field, PageHead, Section } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { ROLES } from "@/lib/labels";

export const metadata: Metadata = { title: "บัญชีของฉัน" };

export default async function Page() {
  const me = await requireUser();
  return (
    <div className="max-w-md">
      <PageHead title={me.full_name} sub={`${me.email} (${ROLES[me.role]})`} />
      <Section title="เปลี่ยนรหัสผ่าน">
        <ActionForm action={changePassword} submit="เปลี่ยนรหัสผ่าน" className="space-y-3">
          <Field label="รหัสผ่านปัจจุบัน"><input className="input" name="current" type="password" autoComplete="current-password" required /></Field>
          <Field label="รหัสผ่านใหม่" hint="อย่างน้อย 8 ตัวอักษร"><input className="input" name="password" type="password" autoComplete="new-password" minLength={8} required /></Field>
        </ActionForm>
      </Section>
    </div>
  );
}
