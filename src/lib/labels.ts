export const ROLES = { admin: "ผู้ดูแลระบบ", technician: "ช่าง", viewer: "ผู้บริหาร (ดูอย่างเดียว)" } as const;

export const AC_TYPES: Record<string, string> = {
  wall: "ติดผนัง", ceiling: "แขวนใต้ฝ้า", cassette: "ฝังฝ้า 4 ทิศทาง", floor: "ตู้ตั้งพื้น", ducted: "ต่อท่อลม",
  vrf: "ระบบรวม VRF/VRV", window: "หน้าต่าง", portable: "เคลื่อนที่", other: "อื่น ๆ",
};

export const UNIT_STATUS: Record<string, string> = {
  normal: "ใช้งานปกติ", pending_repair: "รอซ่อม", broken: "ชำรุด", pending_disposal: "รอจำหน่าย", disposed: "จำหน่ายแล้ว",
};

export const REPAIR_STATUS: Record<string, string> = {
  new: "แจ้งใหม่", accepted: "รับเรื่องแล้ว", in_progress: "กำลังซ่อม", waiting_parts: "รออะไหล่",
  waiting_approval: "รออนุมัติ", done: "ซ่อมเสร็จ", cancelled: "ยกเลิก",
};

export const SYMPTOMS: Record<string, string> = {
  not_cold: "ไม่เย็น", water_leak: "น้ำหยด/น้ำรั่ว", noise: "เสียงดังผิดปกติ", no_power: "เปิดไม่ติด", smell: "มีกลิ่นเหม็น",
  remote: "รีโมต/แผงควบคุมเสีย", trip: "ตัดบ่อย/เบรกเกอร์ทริป", ice: "มีน้ำแข็งเกาะ", gas_leak: "น้ำยารั่ว", other: "อื่น ๆ",
};

export const APPROVAL: Record<string, string> = {
  none: "ไม่ต้องขออนุมัติ", pending: "รออนุมัติ", approved: "อนุมัติแล้ว", rejected: "ไม่อนุมัติ",
};

export const MAINT_KINDS: Record<string, string> = { clean: "ล้างทั่วไป", deep_clean: "ล้างใหญ่ (ถอดล้าง)", inspect: "ตรวจเช็ก" };

export const ATTACH_KINDS: Record<string, string> = {
  unit: "รูปเครื่อง", nameplate: "ป้ายสเปก", report: "รูปจากผู้แจ้ง", before: "ก่อนซ่อม", after: "หลังซ่อม",
  quote: "ใบเสนอราคา/เอกสาร", other: "อื่น ๆ",
};

export const REFRIGERANTS = ["R32", "R410A", "R22", "R407C", "R134a"];
export const BRANDS = ["Daikin", "Mitsubishi Electric", "Mitsubishi Heavy Duty", "Carrier", "Panasonic", "Samsung", "LG", "Haier", "Midea", "Gree", "TCL", "Trane", "York", "Hitachi", "Toshiba", "Saijo Denki", "Central Air", "Amena", "Star Aire", "Eminent"];
export const OPEN_REPAIR = ["new", "accepted", "in_progress", "waiting_parts", "waiting_approval"];
