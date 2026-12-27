import type { Metadata } from "next";
import { createUser, saveTelegram, testTelegram, updateUser } from "@/app/actions/settings";
import { ActionForm } from "@/components/form";
import { Badge, Field, Options, PageHead, Section } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { fmtDateTime } from "@/lib/format";
import { ROLES } from "@/lib/labels";
import { createClient } from "@/lib/supabase/server";
import type { Role } from "@/lib/types";

export const metadata: Metadata = { title: "ตั้งค่า" };

export default async function Page() {
  const me = await requireUser("admin");
  const supabase = await createClient();
  const [{ data: users }, { data: s }, { data: tg }] = await Promise.all([
    supabase.from("profiles").select("*").order("created_at"),
    supabase.from("app_settings").select("*").single(),
    supabase.rpc("telegram_status"),
  ]);
  return (
    <>
      <PageHead title="ตั้งค่า" />
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
        <Section title="ผู้ใช้งาน">
          <ul className="-mt-2 divide-y divide-line">{(users ?? []).map((u) => (
            <li key={u.id} className="py-3">
              <details>
                <summary className="cursor-pointer"><span className="font-medium">{u.full_name}</span> <Badge tone={u.active ? "info" : "mute"}>{u.active ? ROLES[u.role as Role] : "ปิดใช้งาน"}</Badge><span className="block break-all text-sm text-sub">{u.email}</span></summary>
                <ActionForm action={updateUser.bind(null, u.id)} submit="บันทึก" className="mt-3 grid gap-3 sm:grid-cols-2">
                  <Field label="ชื่อ-สกุล"><input className="input" name="full_name" defaultValue={u.full_name} required /></Field>
                  <Field label="สิทธิ์"><select className="input" name="role" defaultValue={u.role}><Options of={ROLES} /></select></Field>
                  <Field label="ตั้งรหัสผ่านใหม่" hint="เว้นว่างถ้าไม่เปลี่ยน"><input className="input" name="password" type="password" minLength={8} autoComplete="new-password" /></Field>
                  <label className="flex items-center gap-2 sm:mt-7"><input type="checkbox" name="active" defaultChecked={u.active} className="h-5 w-5 accent-accent" />เปิดใช้งาน{u.id === me.id && " (บัญชีของคุณ)"}</label>
                </ActionForm>
              </details>
            </li>))}</ul>
          <details className="border-t border-line pt-3"><summary className="link cursor-pointer">เพิ่มผู้ใช้</summary>
            <ActionForm action={createUser} submit="เพิ่มผู้ใช้" className="mt-3 grid gap-3 sm:grid-cols-2">
              <Field label="ชื่อ-สกุล" required><input className="input" name="full_name" required /></Field>
              <Field label="สิทธิ์"><select className="input" name="role" defaultValue="technician"><Options of={ROLES} /></select></Field>
              <Field label="อีเมล" required><input className="input" name="email" type="email" required autoComplete="off" /></Field>
              <Field label="รหัสผ่านเริ่มต้น" hint="อย่างน้อย 8 ตัวอักษร ผู้ใช้เปลี่ยนเองได้" required><input className="input" name="password" type="password" minLength={8} required autoComplete="new-password" /></Field>
            </ActionForm>
          </details>
        </Section>
        <Section title="แจ้งเตือนผ่าน Telegram" action={<Badge tone={s?.telegram_enabled ? "good" : "mute"}>{s?.telegram_enabled ? "เปิดอยู่" : "ปิดอยู่"}</Badge>}>
          <p className="mb-4 text-sub">ใช้บอทและกลุ่มเดิมของระบบแจ้งซ่อมได้ ระบบนี้ส่งข้อความอย่างเดียว ไม่รับข้อความ จึงไม่กระทบระบบเดิม</p>
          <ActionForm action={saveTelegram} submit="บันทึกการตั้งค่า" className="space-y-3">
            <Field label="Bot Token" hint={tg?.has_token ? "บันทึกไว้แล้ว เว้นว่างถ้าไม่เปลี่ยน" : "ได้จาก BotFather หรือคัดลอกจากระบบเดิม เก็บแบบเข้ารหัส"}><input className="input" name="token" type="password" autoComplete="off" placeholder={tg?.has_token ? "••••••••" : "123456789:AA…"} /></Field>
            <Field label="Chat ID ของกลุ่ม" hint="มักขึ้นต้นด้วย -100"><input className="input" name="chat_id" defaultValue={s?.telegram_chat_id ?? ""} /></Field>
            <Field label="Topic ID" hint="เฉพาะกลุ่มที่แบ่งหัวข้อ เว้นว่างได้"><input className="input" name="thread_id" inputMode="numeric" defaultValue={s?.telegram_thread_id ?? ""} /></Field>
            <label className="flex items-center gap-2"><input type="checkbox" name="enabled" defaultChecked={s?.telegram_enabled} className="h-5 w-5 accent-accent" />แจ้งเตือนเมื่อมีงานซ่อมใหม่</label>
            <label className="flex items-center gap-2"><input type="checkbox" name="notify_done" defaultChecked={s?.telegram_notify_done} className="h-5 w-5 accent-accent" />แจ้งเตือนเมื่อซ่อมเสร็จด้วย</label>
          </ActionForm>
          <ActionForm action={testTelegram} submit="ส่งข้อความทดสอบ" tone="plain" className="mt-4 space-y-3 border-t border-line pt-4">
            {tg?.answered && <p className="text-sm text-sub">ส่งครั้งล่าสุด {fmtDateTime(tg.at)} {tg.ok ? <Badge tone="good">สำเร็จ</Badge> : <Badge tone="bad">ไม่สำเร็จ</Badge>}</p>}
          </ActionForm>
        </Section>
      </div>
    </>
  );
}
