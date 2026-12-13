import "./globals.css";
import type { Metadata, Viewport } from "next";
export const metadata: Metadata = {
  title: "Mahi Dental Care | Multi-Speciality Dental Hospital, Pileru",
  description:
    "Mahi Dental Care in Pileru, Andhra Pradesh — Dr. Jarugumalli Mahendra (BDS, RIMS, Implantologist). Explore our 32-tooth interactive dental atlas, treatments, and request appointments online.",
  icons: { icon: "/mark.svg" },
  openGraph: {
    title: "Mahi Dental Care | Pileru",
    description:
      "Multi-Speciality Dental Hospital in Pileru, Andhra Pradesh. Open daily 9:00 AM–9:00 PM.",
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
