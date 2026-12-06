import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "IELTS Journey | Study workspace",
  icons: { icon: "/journey-mark.svg" },
  description: "Your private IELTS study workspace",
};
export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
