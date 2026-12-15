"use client";
import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import {
  Activity,
  ArrowUpRight,
  AudioLines,
  BookOpen,
  Box,
  ChevronDown,
  ChevronRight,
  CirclePlay,
  Ellipsis,
  Grid2X2,
  Layers3,
  Menu,
  MessageCircle,
  Play,
  Quote,
  ScanFace,
  ScanLine,
  Search,
  ShieldCheck,
  Sparkles,
  UserRound,
  X,
} from "lucide-react";
import { categories } from "@/lib/treatments";
import clinical from "@/data/clinical.json";
import { db, Entry, sections, safeUrl } from "@/lib/clinic";
import { CLINIC_INFO } from "@/lib/clinicInfo";
import Hero from "./Hero";
import Dialog from "./Dialog";
const Atlas = dynamic(() => import("./Atlas"));
const Theatre = dynamic(() => import("./Theatre"));
const About = dynamic(() => import("./About"));
const Smile = dynamic(() => import("./Smile"));
const Assistant = dynamic(() => import("./Assistant"));
import { AppointmentForm } from "./care/AppointmentForm";
const featured = [
  { id: "root-canal", art: "canal", label: "Root Canal Treatment" },
  { id: "implant", art: "implant", label: "Dental Implants" },
  { id: "aligners", art: "aligners", label: "Invisible Aligners" },
  { id: "crown", art: "crown", label: "Dental Crowns" },
];
const routes: Record<string, string> = {
  explorer: "3D dental atlas",
  problems: "Dental problem explorer",
  smile: "Digital smile designer",
  book: "Book an appointment",
  admin: "Dental team workspace",
  library: "3D treatment theatre",
  assistant: "MAHI AI",
  clinic: "Clinic information",
  about: "About Mahi Dental Care",
};
import { Navbar } from "./studio/Navbar";
import { Footer } from "./studio/Footer";
export default function Studio() {
  const [route, setRoute] = useState(""),
    [filter, setFilter] = useState(""),
    [category, choose] = useState("All"),
    [entries, load] = useState<Entry[]>([]),
    [doctorPhotoUrl, setDoctorPhotoUrl] = useState(""),
    [doctorPhotoError, setDoctorPhotoError] = useState(false),
    [clinicTab, tab] = useState("about");
  const go = (id: string) => {
    location.hash = id;
  };
  useEffect(() => {
    function sync() {
      const hash = location.hash.slice(1);
      if (hash === "library") {
        setFilter("");
        choose("All");
      }
      if (hash === "clinic/contact") tab("contact");
      setRoute(
        hash === "treatments" ||
          hash === "overview" ||
          hash === "clinic-section"
          ? ""
          : hash,
      );
    }
    sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);
  useEffect(() => {
    fetch("/api/clinic-data")
      .then(async (response) => {
        if (!response.ok) {
          throw new Error(`Clinic data request failed (${response.status})`);
        }
        return response.json();
      })
      .then((data) => {
        const photoUrl = data?.settings?.doctorPhotoUrl;
        if (typeof photoUrl === "string") setDoctorPhotoUrl(photoUrl);
      })
      .catch((error: unknown) => {
        console.error("Failed to load doctor photo", error);
        setDoctorPhotoError(true);
      });
  }, []);
  useEffect(() => {
    if (db)
      db.from("content")
        .select("*")
        .eq("published", true)
        .order("title")
        .then((r: any) => load(r.data || []));
  }, [route]);
  const close = () => {
    history.replaceState(null, "", location.pathname + location.search);
    setRoute("");
  };
  const base = route.split("/")[0],
    selected = clinical.procedures.find((p) => p.id === route.split("/")[1]),
    categoryScope = categories.find(
      ({ name, guides }) =>
        encodeURIComponent(name) === route.split("/")[2] &&
        guides.some((guide) => guide.id === selected?.id),
    )?.name,
    title =
      base === "procedure"
        ? selected?.title || "Treatment library"
        : routes[base];
  const term = filter.trim().toLowerCase();
  const filtered = categories
    .filter((g) => category === "All" || category === g.name)
    .map((g) => ({
      ...g,
      guides: g.guides.filter((p) =>
        (g.name + " " + p.title + " " + p.category)
          .toLowerCase()
          .includes(term),
      ),
    }))
    .filter((g) => g.guides.length);
  const visible = entries.filter((c) => c.section === clinicTab);
  return (
    <>
      <a href="#treatments" className="skip-link">
        Skip to treatments
      </a>
      <Navbar route={route} go={go} />
      <main>
        <Hero go={go} />
        <section id="treatments" className="treatment-section">
          <div className="wrap">
            <div className="section-head">
              <div>
                <div className="eyebrow lavender">
                  <Layers3 size={16} /> TREATMENT LIBRARY
                </div>
                <h2>
                  3D Treatment Theatre<span>.</span>
                </h2>
                <p>
                  Explore {clinical.procedures.length} interactive guides across{" "}
                  {categories.length} treatment categories.
                </p>
              </div>
              <button className="btn pale" onClick={() => go("library")}>
                <Grid2X2 size={16} />
                View all treatments
              </button>
            </div>
            <div className="treatment-cards">
              {featured.map((item) => {
                const details = clinical.procedures.find(
                  (t) => t.id === item.id,
                )!;
                return (
                  <button
                    className={"treatment-card art-" + item.art}
                    key={item.id}
                    onClick={() => go("procedure/" + item.id)}
                  >
                    <div className="card-image">
                      <img
                        src={"/art/" + item.art + ".webp"}
                        alt=""
                        loading="lazy"
                      />
                      <span>
                        <Box size={12} /> 3D GUIDE
                      </span>
                    </div>
                    <div className="card-info">
                      <div>
                        <small>{details.category}</small>
                        <h3>{item.label}</h3>
                      </div>
                      <i>
                        <Play size={14} fill="currentColor" />
                      </i>
                    </div>
                  </button>
                );
              })}
            </div>
            <nav
              className="category-jump"
              aria-label="Browse by treatment category"
            >
              {categories.map(({ name, guides }) => (
                <button
                  key={name}
                  onClick={() =>
                    go(
                      "procedure/" +
                        guides[0].id +
                        "/" +
                        encodeURIComponent(name),
                    )
                  }
                >
                  {name}
                  <ChevronRight size={14} />
                </button>
              ))}
            </nav>
          </div>
        </section>
        <section className="studios wrap">
          <div className="section-head">
            <div>
              <div className="eyebrow lavender">
                <ScanLine size={15} /> INTERACTIVE TOOLS
              </div>
              <h2>
                Explore your smile<span>.</span>
              </h2>
            </div>
          </div>
          <div className="tool-grid">
            {[
              [
                Box,
                "3D dental atlas",
                "Explore all 32 teeth, open the jaw, and inspect the anatomy.",
                "explorer",
              ],
              [
                Activity,
                "Dental problem explorer",
                "Choose a concern, locate teeth by number and open a 3D guide.",
                "problems",
              ],
              [
                ScanFace,
                "Digital smile designer",
                "Try a sample, upload a photo or take one with your camera.",
                "smile",
              ],
            ].map(([Icon, name, blurb, path]) => {
              const I = Icon as typeof Box;
              return (
                <button key={String(path)} onClick={() => go(String(path))}>
                  <I size={27} />
                  <h3>{String(name)}</h3>
                  <p>{String(blurb)}</p>
                  <ChevronRight size={18} />
                </button>
              );
            })}
          </div>
        </section>
      </main>
      <section
        className="doctor-spotlight"
        aria-labelledby="doctor-spotlight-title"
      >
        <div className="wrap doctor-spotlight-inner">
          <div className="doctor-spotlight-profile">
            <div className="doctor-spotlight-portrait">
              {doctorPhotoUrl ? (
                <img src={doctorPhotoUrl} alt={CLINIC_INFO.doctor.name} />
              ) : (
                <div
                  className="doctor-spotlight-photo-placeholder"
                  role="img"
                  aria-label={
                    doctorPhotoError
                      ? "Doctor photo could not be loaded"
                      : "Doctor photo placeholder"
                  }
                >
                  <UserRound size={76} strokeWidth={1.1} aria-hidden="true" />
                  <span>
                    {doctorPhotoError
                      ? "DOCTOR PHOTO UNAVAILABLE"
                      : "DOCTOR PHOTO PLACEHOLDER"}
                  </span>
                </div>
              )}
            </div>
            <div className="doctor-spotlight-details">
              <span className="doctor-spotlight-label">MEET YOUR DOCTOR</span>
              <h2 id="doctor-spotlight-title">{CLINIC_INFO.doctor.name}</h2>
              <p>{CLINIC_INFO.doctor.designation}</p>
              <span className="doctor-spotlight-experience">
                Years of experience to be added
              </span>
            </div>
          </div>
          <blockquote className="doctor-spotlight-quote">
            <Quote size={30} aria-hidden="true" />
            <span className="doctor-spotlight-label">A NOTE FROM THE DOCTOR</span>
            <p>
              “Replace with the doctor’s approved 3–4 line message about care,
              trust, and confident smiles.”
            </p>
            <cite>{CLINIC_INFO.doctor.name}</cite>
          </blockquote>
        </div>
      </section>
      <Footer go={go} />
      {!title && (
        <button className="ai-launch" onClick={() => go("assistant")}>
          <span>
            <Sparkles size={18} />
          </span>
          Ask MAHI AI
        </button>
      )}
      {!!route && title && (
        <Dialog
          key={route}
          title={title}
          close={close}
          wide={[
            "about",
            "procedure",
            "explorer",
            "problems",
            "admin",
            "smile",
            "library",
          ].includes(base)}
        >
          {(base === "library" || (base === "procedure" && !selected)) && (
            <div className="modal-body">
              <div className="filters">
                <label className="search-box">
                  <Search size={16} />
                  <input
                    aria-label="Search treatments"
                    value={filter}
                    onChange={(e) => setFilter(e.target.value)}
                    placeholder="Find a treatment or category"
                  />
                </label>
                <select
                  aria-label="Treatment category"
                  value={category}
                  onChange={(e) => choose(e.target.value)}
                >
                  {["All", ...categories.map((c) => c.name)].map((c) => (
                    <option key={c} value={c}>
                      {c === "All" ? "All categories" : c}
                    </option>
                  ))}
                </select>
              </div>
              <div className="library-list">
                {filtered.map(({ name, guides }) => (
                  <section key={name} className="guide-group">
                    <h3>{name}</h3>
                    {guides.map((t) => (
                      <button
                        key={t.id}
                        onClick={() =>
                          go(
                            "procedure/" +
                              t.id +
                              (category === "All"
                                ? ""
                                : "/" + encodeURIComponent(name)),
                          )
                        }
                      >
                        <CirclePlay size={16} />
                        {t.title}
                      </button>
                    ))}
                  </section>
                ))}
              </div>
              {!filtered.length && (
                <p>
                  No guides match this search.{" "}
                  <button
                    className="chip"
                    onClick={() => {
                      setFilter("");
                      choose("All");
                    }}
                  >
                    Show all treatments
                  </button>
                </p>
              )}
            </div>
          )}
          {base === "procedure" && selected && (
            <Theatre
              key={selected.id}
              procedure={selected}
              category={categoryScope}
              go={go}
            />
          )}
          {base === "about" && <About />}
          {(base === "explorer" || base === "problems") && (
            <Atlas
              target={route.split("/")[1]}
              initialSystem={route.endsWith("/universal") ? "Universal" : "FDI"}
              problem={base === "problems"}
              go={go}
            />
          )}
          {base === "smile" && <Smile />}
          {base === "assistant" && (
            <Assistant
              initialTooth={Number(route.split("/")[1])}
              go={go}
              entries={entries}
            />
          )}
          {base === "book" && <AppointmentForm />}
          {base === "admin" && (
            <div className="modal-body" style={{ display: "grid", gap: "12px" }}>
              <p className="fine">
                Sign in to the Mahi Dental Care Admin Dashboard to manage appointments.
              </p>
              <a href="/admin" className="btn book" style={{ justifyContent: "center" }}>
                Open Admin Dashboard
              </a>
            </div>
          )}
          {base === "clinic" && (
            <div className="modal-body">
              <label>
                Clinic directory
                <select value={clinicTab} onChange={(e) => tab(e.target.value)}>
                  {Object.entries(sections).map(([k, n]) => (
                    <option value={k} key={k}>
                      {n}
                    </option>
                  ))}
                </select>
              </label>
              <h3>{sections[clinicTab]}</h3>
              {clinicTab === "about" && (
                <p>
                  MAHIDENTAL CARE is an interactive dental studio where patients
                  can explore anatomy, learn about procedures and prepare
                  questions for their dentist.
                </p>
              )}
              {clinicTab === "faq" && (
                <>
                  <details>
                    <summary>
                      Can the studio diagnose a dental condition?
                    </summary>
                    <p>
                      The models illustrate general concepts. A dentist needs to
                      examine your teeth to recommend treatment.
                    </p>
                  </details>
                  <details>
                    <summary>How do I book a visit?</summary>
                    <p>
                      Sign in with your email, choose a dentist and an available
                      time, and submit the appointment form. A saved visit
                      appears in your portal.
                    </p>
                  </details>
                </>
              )}
              {clinicTab === "emergency" && (
                <div className="notice urgent">
                  If swelling makes it hard to breathe or swallow, or heavy
                  bleeding will not stop, seek emergency care now. In India,
                  call <a href="tel:112">112</a>. For a knocked-out permanent
                  tooth, severe pain or spreading swelling, contact an urgent
                  dentist today.
                </div>
              )}
              {visible.map((c) => (
                <article className="entry" key={c.id}>
                  <h4>{c.title}</h4>
                  <p>{c.body}</p>
                  {safeUrl(c.url) &&
                    (clinicTab === "gallery" ? (
                      <img
                        className="gallery-photo"
                        src={safeUrl(c.url)}
                        alt={c.title}
                      />
                    ) : (
                      <a href={safeUrl(c.url)} target="_blank" rel="noreferrer">
                        {clinicTab === "contact"
                          ? "Open location in Google Maps"
                          : clinicTab === "tour"
                            ? "Open clinic tour"
                            : "Open resource"}
                      </a>
                    ))}
                </article>
              ))}
              {clinicTab === "contact" && visible.find((c) => c.body) && (
                <iframe
                  title="Clinic location"
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className="map"
                  src={
                    "https://maps.google.com/maps?output=embed&q=" +
                    encodeURIComponent(visible[0].body)
                  }
                />
              )}
              {!visible.length &&
                !["about", "faq", "emergency"].includes(clinicTab) && (
                  <p className="notice">
                    The clinic has yet to publish{" "}
                    {sections[clinicTab].toLowerCase()}.
                  </p>
                )}
            </div>
          )}
        </Dialog>
      )}
    </>
  );
}
