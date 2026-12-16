export type CoreTreatment = {
  title: string;
  category: string;
  image?: string;
  procedureId?: string;
};

export const CORE_TREATMENTS: CoreTreatment[] = [
  { title: "General Dentistry", category: "Preventive Care", image: "", procedureId: "checkup" },
  { title: "Root Canal Treatment", category: "Endodontics", image: "/art/root-canal.webp", procedureId: "root-canal" },
  { title: "Tooth Extraction", category: "Oral Surgery", image: "", procedureId: "extraction" },
  { title: "Dental Fillings", category: "Restorative", image: "", procedureId: "filling" },
  { title: "Teeth Cleaning & Scaling", category: "Preventive Care", image: "", procedureId: "scaling" },
  { title: "Dental Crowns & Bridges", category: "Restorative", image: "/art/crown.webp", procedureId: "crown" },
  { title: "Dental Implants", category: "Implantology", image: "/art/implant.webp", procedureId: "implant" },
  { title: "Cosmetic Dentistry", category: "Aesthetic", image: "", procedureId: "veneers" },
  { title: "Teeth Whitening", category: "Aesthetic", image: "/art/whitening.webp", procedureId: "whitening" },
  { title: "Pediatric Dentistry", category: "Kids Care", image: "", procedureId: "pediatric" },
  { title: "Dentures", category: "Prosthodontics", image: "", procedureId: "dentures" },
  { title: "Braces & Orthodontics", category: "Orthodontics", image: "", procedureId: "braces" },
];
