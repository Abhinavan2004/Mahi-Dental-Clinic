"use client";
import { useState } from "react";
import { CalendarDays, CheckCircle2, MessageCircle } from "lucide-react";
import { buildWhatsAppUrl } from "@/lib/clinicInfo";
import { treatments } from "@/lib/careTypes";

export function AppointmentForm() {
  const [patientName, setPatientName] = useState("");
  const [whatsappNumber, setWhatsappNumber] = useState("");
  const [serviceName, setServiceName] = useState(treatments[0] || "General consultation");
  const [preferredDate, setPreferredDate] = useState("");
  const [preferredTime, setPreferredTime] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [submittedUrl, setSubmittedUrl] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);

    // Open tab synchronously on user click so browsers don't block it after await
    const waWindow = window.open("about:blank", "_blank", "noopener,noreferrer");

    try {
      const res = await fetch("/api/appointments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          patientName,
          whatsappNumber,
          serviceName,
          preferredDate,
          preferredTime,
          message,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        waWindow?.close();
        setError(data.error || "Could not submit appointment request.");
        setBusy(false);
        return;
      }

      const waUrl = buildWhatsAppUrl({
        patientName,
        serviceName,
        preferredDate,
        preferredTime,
        message,
      });
      setSubmittedUrl(waUrl);
      if (waWindow) {
        waWindow.location.href = waUrl;
      } else {
        window.open(waUrl, "_blank", "noopener,noreferrer");
      }
    } catch {
      waWindow?.close();
      setError("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  if (submittedUrl) {
    return (
      <div className="modal-body" style={{ display: "grid", gap: "16px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "10px", color: "#25D366" }}>
          <CheckCircle2 size={22} />
          <strong>Appointment request saved</strong>
        </div>
        <p className="fine">
          Your request has been saved. If WhatsApp did not open automatically, click below to send
          your prefilled details to Mahi Dental Care.
        </p>
        <a
          href={submittedUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="btn book"
          style={{ justifyContent: "center" }}
        >
          <MessageCircle size={16} />
          Open WhatsApp to Send
        </a>
        <button
          type="button"
          className="portal-link"
          onClick={() => {
            setSubmittedUrl("");
            setPatientName("");
            setWhatsappNumber("");
            setPreferredDate("");
            setPreferredTime("");
            setMessage("");
          }}
        >
          Submit another request
        </button>
      </div>
    );
  }

  return (
    <form className="modal-body form-grid" onSubmit={handleSubmit}>
      <label>
        Patient name *
        <input
          type="text"
          required
          maxLength={100}
          value={patientName}
          onChange={(e) => setPatientName(e.target.value)}
          placeholder="Your full name"
        />
      </label>
      <label>
        WhatsApp number *
        <input
          type="tel"
          required
          value={whatsappNumber}
          onChange={(e) => setWhatsappNumber(e.target.value)}
          placeholder="+91 98765 43210"
        />
      </label>
      <label className="span2">
        Treatment / service *
        <select
          required
          value={serviceName}
          onChange={(e) => setServiceName(e.target.value)}
        >
          {treatments.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
      </label>
      <label>
        Preferred date *
        <input
          type="date"
          required
          value={preferredDate}
          onChange={(e) => setPreferredDate(e.target.value)}
        />
      </label>
      <label>
        Preferred time *
        <input
          type="time"
          required
          value={preferredTime}
          onChange={(e) => setPreferredTime(e.target.value)}
        />
      </label>
      <label className="span2">
        Message (optional)
        <textarea
          rows={3}
          maxLength={500}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Any preferred timing or note"
        />
      </label>
      {error && (
        <p className="fine span2" style={{ color: "#f87171" }}>
          {error}
        </p>
      )}
      <button type="submit" className="btn book span2" disabled={busy}>
        <CalendarDays size={16} />
        {busy ? "Saving request..." : "Request Appointment"}
      </button>
    </form>
  );
}
