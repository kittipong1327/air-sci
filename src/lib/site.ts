import "server-only";
import { headers } from "next/headers";

/** ที่อยู่เว็บหลักสำหรับใส่ใน QR ใช้โดเมนจริงของ Vercel ไม่ใช้โดเมน preview */
export async function siteUrl() {
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  const h = await headers();
  return `${h.get("x-forwarded-proto") ?? "http"}://${h.get("host")}`;
}
