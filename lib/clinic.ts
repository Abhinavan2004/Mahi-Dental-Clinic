export type Entry = {
  id: string;
  section: string;
  title: string;
  body: string;
  url?: string;
  published: boolean;
  sort: number;
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const db: any = null;

export const staticPreview = process.env.NEXT_PUBLIC_STATIC_PREVIEW === "1";

export function safeUrl(u?: string) {
  if (!u) return "";
  try {
    const parsed = new URL(u);
    return parsed.protocol === "https:" || parsed.protocol === "http:"
      ? parsed.toString()
      : "";
  } catch {
    return "";
  }
}

export const sections: Record<string, string> = {
  contact: "Clinic contact & hours",
  about: "About the clinic",
  dentists: "Dentists & team",
  faq: "Patient FAQs",
};

export function stamp(s: string) {
  return (
    new Intl.DateTimeFormat("en-IN", {
      timeZone: "Asia/Kolkata",
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(s)) + " IST"
  );
}
