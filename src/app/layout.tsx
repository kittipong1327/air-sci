import type { Metadata, Viewport } from "next";
import "@fontsource/ibm-plex-sans-thai/400.css";
import "@fontsource/ibm-plex-sans-thai/500.css";
import "@fontsource/ibm-plex-sans-thai/600.css";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "ฐานข้อมูลเครื่องปรับอากาศ", template: "%s | ฐานข้อมูลเครื่องปรับอากาศ" },
  description: "ทะเบียนและประวัติการซ่อมเครื่องปรับอากาศ คณะวิทยาศาสตร์และเทคโนโลยี",
  robots: { index: false },
};
export const viewport: Viewport = { themeColor: "#10314f" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="th">
      <body>{children}</body>
    </html>
  );
}
