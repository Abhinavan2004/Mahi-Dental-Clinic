"use client";
import { useState } from "react";
import { Navbar } from "@/components/studio/Navbar";
import { Footer } from "@/components/studio/Footer";
import { WhatsAppFloat } from "@/components/studio/WhatsAppFloat";
import About from "@/components/About";
import Dialog from "@/components/Dialog";
import { AppointmentForm } from "@/components/care/AppointmentForm";

export default function AboutPage() {
  const [bookOpen, setBookOpen] = useState(false);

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
      <Navbar route="about" go={go} />
      <WhatsAppFloat />
      <main style={{ paddingTop: "96px" }}>
        <div className="wrap">
          <About />
        </div>
      </main>
      <Footer go={go} />

      {bookOpen && (
        <Dialog title="Book an appointment" close={() => setBookOpen(false)}>
          <AppointmentForm />
        </Dialog>
      )}
    </>
  );
}
