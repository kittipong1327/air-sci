import Link from "next/link";
export default function NotFound() {
  return <div className="card p-8 text-center"><h1 className="text-xl font-semibold">ไม่พบข้อมูลนี้</h1><Link href="/" className="btn mt-4">กลับแดชบอร์ด</Link></div>;
}
