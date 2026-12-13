"use client";
import { useEffect, useState } from "react";
import { MapPin, Phone } from "lucide-react";
import { CLINIC_INFO, buildTelUrl, buildWhatsAppUrl } from "@/lib/clinicInfo";
import { Logo } from "./Navbar";
import { WhatsAppIcon } from "./WhatsAppIcon";

const FOOTER_LINKS: [string, string][] = [
  ["Home", "#overview"],
  ["3D Explorer", "#explorer"],
  ["Treatments", "#treatments"],
  ["About", "#about"],
  ["Contact", "#contact"],
];

const HEADING_STYLE: React.CSSProperties = {
  fontSize: "12px",
  fontWeight: 700,
  letterSpacing: "0.08em",
  textTransform: "uppercase",
  color: "#6366f1",
  marginBottom: "6px",
};

export function Footer({ go }: { go: (id: string) => void }) {
  const [phone1, setPhone1] = useState<string>(CLINIC_INFO.phones[0]);
  const [phone2, setPhone2] = useState<string>(CLINIC_INFO.phones[1]);
  const [hours, setHours] = useState<string>(CLINIC_INFO.workingHours);
  const [address, setAddress] = useState<string>(CLINIC_INFO.address);

  useEffect(() => {
    fetch("/api/clinic-data")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        const s = data?.settings;
        if (!s) return;
        if (s.phone1) setPhone1(s.phone1);
        if (s.phone2) setPhone2(s.phone2);
        if (s.workingHours) setHours(s.workingHours);
        if (s.address) setAddress(s.address);
      })
      .catch(() => {});
  }, []);

  return (
    <footer
      id="contact"
      style={{
        backgroundColor: "#060919",
        borderTop: "1px solid rgba(255, 255, 255, 0.08)",
        padding: "56px 0 28px",
      }}
    >
      <div className="wrap" style={{ display: "grid", gap: "40px" }}>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
            gap: "36px",
            alignItems: "start",
          }}
        >
          {/* Column 1: Brand & Social */}
          <div style={{ display: "grid", gap: "14px" }}>
            <Logo />
            <p style={{ margin: 0, fontSize: "14px", lineHeight: 1.6, opacity: 0.85 }}>
              {CLINIC_INFO.category}.<br />
              {CLINIC_INFO.doctor.name} ({CLINIC_INFO.doctor.qualification}) ·{" "}
              {CLINIC_INFO.doctor.designation}
            </p>
            <div style={{ display: "flex", gap: "10px", marginTop: "4px" }}>
              <a
                href={buildWhatsAppUrl()}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Chat on WhatsApp"
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "8px",
                  padding: "10px 16px",
                  borderRadius: "10px",
                  backgroundColor: "#25D366",
                  color: "#ffffff",
                  fontWeight: 600,
                  fontSize: "13px",
                  textDecoration: "none",
                }}
              >
                <WhatsAppIcon size={16} />
                <span>WhatsApp</span>
              </a>
            </div>
          </div>

          {/* Column 2: Quick Links */}
          <div style={{ display: "grid", gap: "10px" }}>
            <div style={HEADING_STYLE}>Quick Links</div>
            <div style={{ display: "grid", gap: "10px", fontSize: "14px" }}>
              {FOOTER_LINKS.map(([label, href]) => (
                <a key={href} href={href} style={{ opacity: 0.9 }}>
                  {label}
                </a>
              ))}
              <button
                type="button"
                onClick={() => go("book")}
                style={{
                  textAlign: "left",
                  background: "none",
                  border: 0,
                  padding: 0,
                  color: "inherit",
                  cursor: "pointer",
                  font: "inherit",
                  opacity: 0.9,
                }}
              >
                Book Appointment
              </button>
            </div>
          </div>

          {/* Column 3: Clinic Hours & Direct Access */}
          <div style={{ display: "grid", gap: "16px", fontSize: "14px" }}>
            <div style={{ display: "grid", gap: "6px" }}>
              <div style={HEADING_STYLE}>Clinic Hours</div>
              <div style={{ fontWeight: 600 }}>Monday – Sunday</div>
              <div style={{ opacity: 0.8 }}>{hours}</div>
            </div>
            <div style={{ display: "grid", gap: "6px" }}>
              <div style={HEADING_STYLE}>Direct Access</div>
              <a href={buildTelUrl(phone1)} style={{ opacity: 0.9 }}>
                {phone1}
              </a>
            </div>
          </div>

          {/* Column 4: Contact Details */}
          <div style={{ display: "grid", gap: "12px", fontSize: "14px" }}>
            <div style={HEADING_STYLE}>Contact Details</div>
            <a
              href={CLINIC_INFO.mapUrl}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                display: "flex",
                gap: "10px",
                alignItems: "flex-start",
                opacity: 0.85,
              }}
            >
              <MapPin size={16} style={{ flexShrink: 0, marginTop: "3px", color: "#6366f1" }} />
              <span style={{ lineHeight: 1.5 }}>{address}</span>
            </a>
            <div style={{ display: "flex", gap: "10px", alignItems: "flex-start", opacity: 0.9 }}>
              <Phone size={16} style={{ flexShrink: 0, marginTop: "3px", color: "#6366f1" }} />
              <div style={{ display: "grid", gap: "4px" }}>
                {[phone1, phone2].filter(Boolean).map((phone) => (
                  <a key={phone} href={buildTelUrl(phone)}>
                    {phone}
                  </a>
                ))}
              </div>
            </div>
            <a
              href={buildWhatsAppUrl()}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                display: "inline-flex",
                gap: "10px",
                alignItems: "center",
                color: "#25D366",
                fontWeight: 600,
              }}
            >
              <WhatsAppIcon size={16} />
              WhatsApp Appointment Desk
            </a>
          </div>
        </div>

        {/* Google Maps Embed */}
        <div
          style={{
            borderRadius: "12px",
            overflow: "hidden",
            border: "1px solid rgba(255, 255, 255, 0.1)",
          }}
        >
          <iframe
            title="Mahi Dental Care Pileru Location"
            src="https://maps.google.com/maps?q=Mahi+Dental+Care+Reddy+Colony+Pileru+Andhra+Pradesh+517214&output=embed"
            width="100%"
            height="220"
            style={{ border: 0, display: "block" }}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
          />
        </div>

        {/* Bottom Bar */}
        <div
          style={{
            borderTop: "1px solid rgba(255, 255, 255, 0.08)",
            paddingTop: "20px",
            display: "flex",
            flexWrap: "wrap",
            justifyContent: "space-between",
            alignItems: "center",
            gap: "12px",
            fontSize: "13px",
            opacity: 0.7,
          }}
        >
          <span>
            © {new Date().getFullYear()} {CLINIC_INFO.name}. All Rights Reserved.
          </span>
          <button onClick={() => go("admin")}>Team sign-in</button>
        </div>
      </div>
    </footer>
  );
}
