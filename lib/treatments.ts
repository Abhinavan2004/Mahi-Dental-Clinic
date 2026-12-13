import clinical from "@/data/clinical.json";
export const procedureById = (id: string) =>
  clinical.procedures.find((p) => p.id === id)!;
const group = (name: string, ...ids: string[]) => ({
  name,
  guides: ids.map(procedureById),
});
export const categories = [
  group("General Dentistry", "checkup", "gum-flap", "laser-gum"),
  group("Root Canal Treatment", "root-canal", "apicoectomy"),
  group("Tooth Extraction", "extraction", "wisdom-removal"),
  group("Dental Fillings", "filling"),
  group("Teeth Cleaning & Scaling", "scaling"),
  group(
    "Dental Crowns & Bridges",
    "crown",
    "bridge",
    "zirconia",
    "emax",
    "rehabilitation",
  ),
  group("Dental Implants", "implant", "bone-graft", "sinus-lift", "full-arch"),
  group("Cosmetic Dentistry", "bonding", "veneers"),
  group("Teeth Whitening", "whitening"),
  group("Pediatric Dentistry", "pediatric"),
  group("Dentures", "dentures"),
  group("Braces & Orthodontics", "braces", "aligners", "jaw-surgery"),
];
const cluster = (name: string, ...ids: string[]) => ({
  name,
  items: ids.map((id) => clinical.concerns.find((c) => c.id === id)!),
});
export const problemGroups = [
  cluster(
    "Pain & damage",
    "tooth-pain",
    "sensitivity",
    "cavities",
    "broken-teeth",
  ),
  cluster("Gums & breath", "bleeding-gums", "receding-gums", "bad-breath"),
  cluster(
    "Appearance & alignment",
    "yellow-teeth",
    "crooked-teeth",
    "missing-teeth",
  ),
];
export const related: Record<string, string[]> = {
  "tooth-pain": ["checkup", "filling", "root-canal"],
  sensitivity: ["checkup", "bonding"],
  cavities: ["filling", "root-canal"],
  "broken-teeth": ["bonding", "crown"],
  "bleeding-gums": ["checkup", "scaling"],
  "receding-gums": ["checkup", "scaling"],
  "bad-breath": ["checkup", "scaling"],
  "yellow-teeth": ["scaling", "whitening"],
  "crooked-teeth": ["braces", "aligners"],
  "missing-teeth": ["bridge", "implant", "dentures"],
};
