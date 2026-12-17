import { CORE_TREATMENTS } from "./coreTreatments";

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
  ...CORE_TREATMENTS.map((t) => t.title),
  "General Dentistry",
];
