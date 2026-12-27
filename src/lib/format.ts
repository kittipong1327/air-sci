const d = new Intl.DateTimeFormat("th-TH-u-ca-buddhist", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Bangkok" });
const dt = new Intl.DateTimeFormat("th-TH-u-ca-buddhist", { day: "numeric", month: "short", year: "2-digit", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Bangkok" });

export const fmtDate = (s: string | null | undefined) => (s ? d.format(new Date(s.length === 10 ? s + "T00:00:00+07:00" : s)) : "-");
export const fmtDateTime = (s: string) => dt.format(new Date(s)) + " น.";
export const num = (n: number | null | undefined) => (n == null ? "-" : Number(n).toLocaleString("en-US", { maximumFractionDigits: 2 }));
export const baht = (n: number | null | undefined) => (n == null ? "-" : num(n) + " บาท");
export const today = () => new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);

/** ปีงบประมาณ พ.ศ. (1 ต.ค. - 30 ก.ย.) */
export function fiscalYear(date = today()) {
  const [y, m] = date.split("-").map(Number);
  return y + 543 + (m >= 10 ? 1 : 0);
}

export const fiscalYears = () => Array.from({ length: 6 }, (_, i) => fiscalYear() - i);

export const place = (u: { building_name: string; floor: number; room_code: string | null; room_name: string | null }) =>
  [u.building_name, `ชั้น ${u.floor}`, u.room_code && `ห้อง ${u.room_code}`, u.room_name].filter(Boolean).join(" ");

/** วันที่นับจากวันนี้ไป n วัน (ค่าลบคือย้อนหลัง) */
export const daysFromToday = (n: number) => new Date(Date.now() + 7 * 3600e3 + n * 864e5).toISOString().slice(0, 10);
