"use client";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

/** ย่อรูปในเครื่องผู้ใช้ก่อนส่ง ประหยัดเน็ตมือถือและพื้นที่เก็บไฟล์ */
async function shrink(file: File): Promise<Blob> {
  if (!file.type.startsWith("image/")) return file;
  const bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
  const k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * k);
  c.height = Math.round(bmp.height * k);
  c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
  return new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error("แปลงรูปไม่สำเร็จ"))), "image/jpeg", 0.82));
}

export function Uploader({ name, folder, label, pdf, max = 6 }: { name: string; folder: string; label: string; pdf?: boolean; max?: number }) {
  const [items, setItems] = useState<{ path: string; name: string; preview: string | null }[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function add(list: FileList) {
    setBusy(true);
    setError("");
    const supabase = createClient();
    try {
      for (const file of Array.from(list).slice(0, max - items.length)) {
        const isPdf = file.type === "application/pdf";
        if (!isPdf && !file.type.startsWith("image/")) throw new Error("รองรับเฉพาะรูปภาพ" + (pdf ? "และ PDF" : ""));
        if (isPdf && file.size > 10 * 1024 * 1024) throw new Error("ไฟล์ PDF ต้องไม่เกิน 10 MB");
        const blob = await shrink(file);
        const path = `${folder}/${crypto.randomUUID()}.${isPdf ? "pdf" : "jpg"}`;
        const { error } = await supabase.storage.from("aircon").upload(path, blob, { contentType: isPdf ? "application/pdf" : "image/jpeg" });
        if (error) throw new Error("อัปโหลดไม่สำเร็จ กรุณาลองอีกครั้ง");
        setItems((x) => [...x, { path, name: file.name, preview: isPdf ? null : URL.createObjectURL(blob) }]);
      }
    } catch (e) {
      setError(e instanceof Error && /[ก-๙]/.test(e.message) ? e.message : "เปิดไฟล์นี้ไม่ได้ กรุณาเลือกรูปอื่น");
    }
    setBusy(false);
  }

  return (
    <div>
      <div className="flex flex-wrap items-center gap-4">
        {items.map((f) => (
          <div key={f.path} className="relative">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {f.preview ? <img src={f.preview} alt={f.name} className="h-20 w-20 rounded-md object-cover" /> : <span className="grid h-20 w-20 place-items-center rounded-md bg-paper text-sm">PDF</span>}
            <button type="button" aria-label={`เอา ${f.name} ออก`} className="absolute -right-3 -top-3 h-9 w-9 cursor-pointer rounded-full border border-line bg-white leading-none" onClick={() => setItems((x) => x.filter((y) => y !== f))}>×</button>
            <input type="hidden" name={name} value={`${f.path}|${f.name}`} />
          </div>
        ))}
        {items.length < max && (
          <label className="btn relative has-focus-visible:outline-2 has-focus-visible:outline-accent">
            {busy ? "กำลังอัปโหลด…" : label}
            <input type="file" className="absolute inset-0 cursor-pointer opacity-0" accept={pdf ? "image/*,application/pdf" : "image/*"} multiple disabled={busy}
              onChange={(e) => { if (e.target.files?.length) add(e.target.files); e.target.value = ""; }} />
          </label>
        )}
      </div>
      {/* กันการกดบันทึกก่อนอัปโหลดเสร็จ */}
      {busy && <input className="sr-only" tabIndex={-1} required aria-hidden defaultValue="" />}
      {error && <p role="alert" className="mt-1 text-sm text-bad">{error}</p>}
    </div>
  );
}
