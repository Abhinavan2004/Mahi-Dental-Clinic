import "./globals.css";
import type { Metadata, Viewport } from "next";
export const metadata: Metadata = {
  title: "MAHIDENTAL CARE | Interactive Dental Studio",
  description:
    "Explore a 32-tooth interactive dental atlas, discover dental treatments in 3D, and visualize your smile with MAHIDENTAL CARE.",
  icons: { icon: "/mark.svg" },
  openGraph: {
    title: "MAHIDENTAL CARE",
    description: "Your Smile. Our Precision. An interactive dental studio.",
    type: "website",
  },
};
export const viewport: Viewport = {
  themeColor: "#121328",
  width: "device-width",
  initialScale: 1,
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
