import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "About Dr. Jarugumalli Mahendra | Dental Clinic in Pileru",
  description:
    "Learn about Mahi Dental Care (est. 2010) in Pileru, Andhra Pradesh and Dr. Jarugumalli Mahendra (BDS, RIMS, Implantologist).",
  keywords: [
    "Dr. Jarugumalli Mahendra",
    "Implantologist in Pileru",
    "Dental clinic in Pileru",
    "Best dental hospital in Pileru",
  ],
  alternates: { canonical: "/about" },
  openGraph: {
    title: "About Mahi Dental Care & Dr. Jarugumalli Mahendra | Pileru",
    description:
      "Multi-Speciality Dental Hospital in Pileru, Andhra Pradesh led by Dr. Jarugumalli Mahendra (BDS, RIMS, Implantologist).",
    type: "website",
  },
};

export default function AboutLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
