import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "NS BlueScope Indonesia Market Intelligence Dashboard",
  description: "Residential steel competitor intelligence — baja ringan, atap metal, distribusi & digital commerce.",
  robots: { index: false, follow: false },
};
export const viewport: Viewport = { themeColor: "#050e1f", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  );
}
