import { ActionForm } from "./form";
import { Uploader } from "./uploader";
import { Field } from "./ui";
import { ATTACH_KINDS } from "@/lib/labels";
import { addAttachments, deleteAttachment } from "@/app/actions/attachments";
import type { Attachment } from "@/lib/types";

export function Attachments({ list, unitId, repairId, editable, kinds }: {
  list: (Attachment & { url: string | null })[]; unitId: number; repairId?: number; editable: boolean; kinds: string[];
}) {
  return (
    <div className="space-y-4">
      {list.length === 0 && <p className="text-sub">ยังไม่มีรูปหรือเอกสาร</p>}
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {list.map((a) => (
          <li key={a.id} className="min-w-0">
            <a href={a.url ?? "#"} target="_blank" rel="noreferrer" className="block">
              {a.path.endsWith(".pdf") ? (
                <span className="grid aspect-[4/3] place-items-center rounded-md bg-paper p-2 text-center text-sm break-all">{a.file_name ?? "เอกสาร PDF"}</span>
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={a.url ?? ""} alt={ATTACH_KINDS[a.kind]} loading="lazy" className="aspect-[4/3] w-full rounded-md bg-paper object-cover" />
              )}
            </a>
            <div className="mt-1 text-sm text-sub">{ATTACH_KINDS[a.kind]}</div>
            {editable && <ActionForm action={deleteAttachment.bind(null, a.id)} submit="ลบ" tone="danger" confirm="ลบไฟล์นี้?" className="mt-1" />}
          </li>
        ))}
      </ul>
      {editable && (
        <details className="border-t border-line pt-3" open={list.length === 0}>
          <summary className="link cursor-pointer">เพิ่มรูปหรือไฟล์</summary>
        <ActionForm key={list.length} action={addAttachments.bind(null, unitId, repairId ?? null)} submit="บันทึกไฟล์" tone="plain" className="mt-3 space-y-3">
          <Field label="ประเภทไฟล์">
            <select name="kind" className="input">{kinds.map((k) => <option key={k} value={k}>{ATTACH_KINDS[k]}</option>)}</select>
          </Field>
          <Uploader name="file" folder={`units/${unitId}`} label="เลือกรูปหรือไฟล์" pdf />
        </ActionForm>
        </details>
      )}
    </div>
  );
}
