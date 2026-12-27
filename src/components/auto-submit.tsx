"use client";
import type { ReactNode } from "react";
import Form from "next/form";

/** ฟอร์มตัวกรอง: เปลี่ยนตัวเลือกแล้วกรองทันที */
export function AutoSubmit({ action = "", className, children }: { action?: string; className?: string; children: ReactNode }) {
  return (
    <Form action={action} className={className} onChange={(e) => { if (e.target instanceof HTMLSelectElement) e.currentTarget.requestSubmit(); }}>
      {children}
    </Form>
  );
}
