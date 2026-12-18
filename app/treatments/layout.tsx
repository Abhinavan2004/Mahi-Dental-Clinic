import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Dental Treatments in Pileru | Mahi Dental Care",
  description:
    "Explore dental treatments at Mahi Dental Care, Pileru: Root canal treatment, dental implants, teeth whitening, braces & orthodontics, crowns, and general dentistry.",
  keywords: [
    "Dental treatments in Pileru",
    "Root canal treatment Pileru",
    "Dental implants Pileru",
    "Teeth whitening Pileru",
    "Braces & orthodontics Pileru",
  ],
  alternates: { canonical: "/treatments" },
  openGraph: {
    title: "Dental Treatments in Pileru | Mahi Dental Care",
    description:
      "Root canal treatment, dental implants, teeth whitening, braces & orthodontics at Mahi Dental Care, Pileru.",
    type: "website",
  },
};

export default function TreatmentsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
