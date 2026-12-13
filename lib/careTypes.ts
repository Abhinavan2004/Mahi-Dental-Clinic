import data from "@/data/clinical.json";

export type Slot = { id: string; dentist_id: string; starts_at: string };
export type Dentist = { id: string; name: string };
export type Visit = {
  id: string;
  patient_id: string;
  patient_name: string;
  treatment: string;
  status: string;
  slots: { starts_at: string; dentist_id: string } | null;
};

export const treatments = [
  "General consultation",
  ...data.procedures.map((t) => t.title),
];
