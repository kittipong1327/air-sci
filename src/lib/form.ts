import "server-only";

export const str = (f: FormData, k: string) => {
  const v = f.get(k);
  return typeof v === "string" && v.trim() ? v.trim() : null;
};
export const numv = (f: FormData, k: string) => {
  const v = str(f, k)?.replace(/,/g, "");
  if (!v) return null;
  const n = Number(v);
  if (!Number.isFinite(n)) throw new UserError(`ตัวเลขไม่ถูกต้อง: ${v}`);
  return n;
};
export const intParam = (v: unknown) => {
  const n = Number(v);
  return Number.isInteger(n) && n > 0 ? n : null;
};
/** ไฟล์ที่ Uploader อัปโหลดแล้ว อยู่ในรูป "path|ชื่อไฟล์" */
export const files = (f: FormData, k: string) =>
  f.getAll(k).map(String).filter(Boolean).map((v) => {
    const i = v.indexOf("|");
    return { path: v.slice(0, i), file_name: v.slice(i + 1).slice(0, 200) };
  });

export class UserError extends Error {}

export function dbError(e: { code?: string; message: string; details?: string | null } | Error): string {
  if (e instanceof UserError) return e.message;
  const code = "code" in e ? e.code : undefined;
  if (code === "42501") return "คุณไม่มีสิทธิ์ทำรายการนี้";
  if (code === "23503") return "ลบไม่ได้ เพราะมีประวัติการซ่อมหรือการล้างผูกอยู่ ให้เปลี่ยนสถานะเป็นจำหน่ายแล้วแทน";
  if (code === "23505") return "มีข้อมูลนี้อยู่แล้ว";
  if (code === "23514") {
    if (e.message.includes("repairs_check")) return "วันที่เริ่มซ่อมและวันที่ซ่อมเสร็จต้องไม่ก่อนวันที่แจ้ง";
    if (e.message.includes("room_no")) return "เลขห้องต้องเป็นตัวเลข 3 หลัก เช่น 101";
    return /[ก-๙]/.test(e.message) ? e.message : "มีข้อมูลบางช่องไม่ถูกต้อง กรุณาตรวจสอบอีกครั้ง";
  }
  if (/[ก-๙]/.test(e.message)) return e.message;
  console.error(e);
  return "บันทึกไม่สำเร็จ กรุณาลองอีกครั้ง";
}
