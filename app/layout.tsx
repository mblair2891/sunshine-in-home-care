import type { Metadata } from "next";
import "./admin.css";

export const metadata: Metadata = {
  title: "Sunshine site editor",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="admin-body">{children}</body>
    </html>
  );
}
