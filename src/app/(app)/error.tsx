"use client";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <div className="card p-8 text-center">
      <h1 className="text-xl font-semibold">โหลดข้อมูลไม่สำเร็จ</h1>
      <p className="mt-1 text-sub">ตรวจการเชื่อมต่ออินเทอร์เน็ตแล้วลองอีกครั้ง</p>
      <button className="btn btn-primary mt-4" onClick={reset}>ลองอีกครั้ง</button>
    </div>
  );
}
