import "./globals.css";
import type { Metadata, Viewport } from "next";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://mahidentalcare.in";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "Mahi Dental Care | Multi-Speciality Dental Hospital, Pileru",
  description:
    "Mahi Dental Care in Pileru, Andhra Pradesh — Dr. Jarugumalli Mahendra (BDS, RIMS, Implantologist). Explore our 3D dental atlas, treatments, and request appointments online.",
  alternates: {
    canonical: "/",
  },
  icons: { icon: "/mark.svg" },
  openGraph: {
    title: "Mahi Dental Care | Pileru",
    description:
      "Multi-Speciality Dental Hospital in Pileru, Andhra Pradesh. Open daily 9:00 AM–9:00 PM.",
    url: siteUrl,
    siteName: "Mahi Dental Care",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Mahi Dental Care | Pileru",
    description:
      "Multi-Speciality Dental Hospital in Pileru, Andhra Pradesh. Open daily 9:00 AM–9:00 PM.",
  },
};

export const viewport: Viewport = {
  themeColor: "#121328",
  width: "device-width",
  initialScale: 1,
};

const localBusinessSchema = {
  "@context": "https://schema.org",
  "@type": "Dentist",
  name: "Mahi Dental Care",
  url: siteUrl,
  telephone: "+91-81213-29450",
  address: {
    "@type": "PostalAddress",
    streetAddress: "Reddy Colony, opposite Bus Stand, LBS Road",
    addressLocality: "Pileru",
    addressRegion: "Andhra Pradesh",
    postalCode: "517214",
    addressCountry: "IN",
  },
  openingHours: "Mo-Su 09:00-21:00",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(localBusinessSchema),
          }}
        />
        {children}
      </body>
    </html>
  );
}
