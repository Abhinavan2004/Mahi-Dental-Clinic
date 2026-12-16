"use client";
import { useState } from "react";
import dynamic from "next/dynamic";
import { Box, Layers3, Play } from "lucide-react";
import clinical from "@/data/clinical.json";
import { CORE_TREATMENTS } from "@/lib/coreTreatments";
import { Navbar } from "@/components/studio/Navbar";
import { Footer } from "@/components/studio/Footer";
import { WhatsAppFloat } from "@/components/studio/WhatsAppFloat";
import Dialog from "@/components/Dialog";
import { AppointmentForm } from "@/components/care/AppointmentForm";

const Theatre = dynamic(() => import("@/components/Theatre"), { ssr: false });

export default function TreatmentsPage() {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [bookOpen, setBookOpen] = useState(false);

  const selectedProcedure = selectedId
    ? clinical.procedures.find((p) => p.id === selectedId) || null
    : null;

  function go(id: string) {
    if (id === "book") {
      setBookOpen(true);
      return;
    }
    if (id === "admin") {
      window.location.href = "/admin";
      return;
    }
    window.location.href = "/#" + id;
  }

  return (
    <>
      <Navbar route="treatments" go={go} />
      <WhatsAppFloat />
      <main>
        <section className="treatment-section" style={{ paddingTop: "120px" }}>
          <div className="wrap">
            <div className="section-head">
              <div>
                <div className="eyebrow lavender">
                  <Layers3 size={16} /> ALL TREATMENTS
                </div>
                <h1>
                  Dental Treatments<span>.</span>
                </h1>
                <p>
                  Explore our {CORE_TREATMENTS.length} core treatments with interactive 3D guides.
                </p>
              </div>
              <button className="btn book" onClick={() => setBookOpen(true)}>
                Book Appointment
              </button>
            </div>

            <div className="treatment-cards">
              {CORE_TREATMENTS.map((item) => (
                <button
                  className="treatment-card"
                  key={item.title}
                  onClick={() =>
                    item.procedureId ? setSelectedId(item.procedureId) : setBookOpen(true)
                  }
                >
                  <div className="card-image">
                    {item.image ? (
                      <img src={item.image} alt={item.title} loading="lazy" />
                    ) : (
                      <div
                        style={{
                          width: "100%",
                          height: "100%",
                          display: "grid",
                          placeItems: "center",
                          background: "rgba(255,255,255,0.04)",
                          color: "rgba(255,255,255,0.45)",
                          fontSize: "12px",
                        }}
                      >
                        Image placeholder
                      </div>
                    )}
                    <span>
                      <Box size={12} /> 3D GUIDE
                    </span>
                  </div>
                  <div className="card-info">
                    <div>
                      <small>{item.category}</small>
                      <h3>{item.title}</h3>
                    </div>
                    <i>
                      <Play size={14} fill="currentColor" />
                    </i>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </section>
      </main>
      <Footer go={go} />

      {selectedProcedure && (
        <Dialog
          title={selectedProcedure.title}
          close={() => setSelectedId(null)}
          wide
        >
          <Theatre
            key={selectedProcedure.id}
            procedure={selectedProcedure}
            onBook={() => {
              setSelectedId(null);
              setBookOpen(true);
            }}
          />
        </Dialog>
      )}

      {bookOpen && (
        <Dialog title="Book an appointment" close={() => setBookOpen(false)}>
          <AppointmentForm />
        </Dialog>
      )}
    </>
  );
}
