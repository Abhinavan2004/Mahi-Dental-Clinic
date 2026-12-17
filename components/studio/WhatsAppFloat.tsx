"use client";
import { buildWhatsAppUrl } from "@/lib/clinicInfo";
import { WhatsAppIcon } from "./WhatsAppIcon";

export function WhatsAppFloat() {
  return (
    <a
      href={buildWhatsAppUrl()}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat on WhatsApp with Mahi Dental Care"
      style={{
        position: "fixed",
        right: "20px",
        bottom: "76px",
        zIndex: 60,
        display: "inline-flex",
        alignItems: "center",
        gap: "8px",
        padding: "12px 18px",
        borderRadius: "9999px",
        backgroundColor: "#25D366",
        color: "#ffffff",
        fontWeight: 600,
        fontSize: "14px",
        boxShadow: "0 10px 25px rgba(0, 0, 0, 0.25)",
        textDecoration: "none",
      }}
    >
      <WhatsAppIcon size={20} />
      <span>WhatsApp</span>
    </a>
  );
}
