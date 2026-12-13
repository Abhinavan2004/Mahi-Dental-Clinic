export const CLINIC_INFO = {
  name: "Mahi Dental Care",
  category: "Multi-Speciality Dental Hospital",
  doctor: {
    name: "Dr. Jarugumalli Mahendra",
    qualification: "BDS, RIMS",
    designation: "Implantologist",
  },
  phones: ["+91 81213 29450", "+91 63000 69849"] as const,
  whatsappNumber: "918072507321",
  workingHours: "Daily, 9:00 AM–9:00 PM",
  address:
    "Reddy Colony / opposite Bus Stand, LBS Road / Pileru Main Road, Pileru, Andhra Pradesh – 517214",
  mapUrl:
    "https://www.google.com/maps/search/?api=1&query=Mahi+Dental+Care+Reddy+Colony+Opposite+Bus+Stand+LBS+Road+Pileru+Andhra+Pradesh+517214",
} as const;

export function buildWhatsAppUrl(params?: {
  patientName?: string;
  serviceName?: string;
  preferredDate?: string;
  preferredTime?: string;
  message?: string;
}) {
  const lines = ["Hello Mahi Dental Care, I would like to request an appointment."];
  if (params?.patientName) lines.push(`Name: ${params.patientName}`);
  if (params?.serviceName) lines.push(`Service: ${params.serviceName}`);
  if (params?.preferredDate) lines.push(`Preferred Date: ${params.preferredDate}`);
  if (params?.preferredTime) lines.push(`Preferred Time: ${params.preferredTime}`);
  if (params?.message) lines.push(`Note: ${params.message}`);

  return `https://wa.me/${CLINIC_INFO.whatsappNumber}?text=${encodeURIComponent(lines.join("\n"))}`;
}

export function buildTelUrl(phone: string) {
  return `tel:${phone.replace(/\s+/g, "")}`;
}
