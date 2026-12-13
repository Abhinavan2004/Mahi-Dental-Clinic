"use client";
import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import {
  Activity,
  ArrowUpRight,
  AudioLines,
  BookOpen,
  Box,
  CalendarDays,
  ChevronDown,
  ChevronRight,
  CirclePlay,
  Ellipsis,
  Grid2X2,
  Layers3,
  Menu,
  MessageCircle,
  Play,
  ScanFace,
  ScanLine,
  Search,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  UserRound,
  X,
} from "lucide-react";
import { categories } from "@/lib/treatments";
import clinical from "@/data/clinical.json";
import {
  Entry,
  errorText,
  sections,
  safeUrl,
  staticPreview,
} from "@/lib/clinic";
import { clinicRequest } from "@/lib/clinic-api";
import Hero from "./Hero";
import Dialog from "./Dialog";
const Atlas = dynamic(() => import("./Atlas"));
const Theatre = dynamic(() => import("./Theatre"));
const Smile = dynamic(() => import("./Smile"));
const Assistant = dynamic(() => import("./Assistant"));
const Care = dynamic(() => import("./Care"));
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
  portal: "Patient portal",
  admin: "Dental team workspace",
  library: "3D treatment theatre",
  assistant: "MAHI AI",
  clinic: "Clinic information",
};
function Logo() {
  return (
    <div className="brand">
      <img src="/mark.svg" alt="" />
      <span>
        MAHIDENTAL <b>CARE</b>
      </span>
    </div>
  );
}
export default function Studio() {
  const [route, setRoute] = useState(""),
    [menu, menuOpen] = useState(false),
    [filter, setFilter] = useState(""),
    [category, choose] = useState("All"),
    [entries, load] = useState<Entry[]>([]),
    [contentError, setContentError] = useState(""),
    [clinicTab, tab] = useState("about");
  const go = (id: string) => {
    location.hash = id;
    menuOpen(false);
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
      menuOpen(false);
    }
    sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);
  useEffect(() => {
    if (staticPreview) return;
    let active = true;
    clinicRequest<Entry[]>("public-content")
      .then((result) => {
        if (active) {
          load(result);
          setContentError("");
        }
      })
      .catch((error) => {
        if (active) setContentError(errorText(error));
      });
    return () => {
      active = false;
    };
  }, [route]);
  const close = () => {
    history.replaceState(null, "", location.pathname + location.search);
    setRoute("");
  };
  const base = route.split("/")[0],
    selected = clinical.procedures.find((p) => p.id === route.split("/")[1]),
    title =
      base === "procedure"
        ? selected?.title || "Treatment library"
        : routes[base];
  const clinicLinks = (s: string) => {
    tab(s);
    go("clinic");
  };
  const links = [
    ["Overview", "overview"],
    ["3D Explorer", "explorer"],
    ["Treatments", "treatments"],
    ["Smile Studio", "smile"],
  ];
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
      <header className="nav-shell">
        <div className="wrap nav">
          <a
            className="brand-link"
            aria-label="MAHIDENTAL CARE home"
            href="#overview"
          >
            <Logo />
          </a>
          <nav aria-label="Main navigation">
            {links.map(([name, r]) => (
              <a
                key={r}
                className={
                  (!route && r === "overview") || route === r ? "selected" : ""
                }
                href={"#" + r}
              >
                {name}
              </a>
            ))}
          </nav>
          <div className="nav-right">
            <button className="portal-link" onClick={() => go("portal")}>
              <UserRound size={16} />
              Patient Portal
            </button>
            <button className="btn book" onClick={() => go("book")}>
              <CalendarDays size={16} />
              Book Appointment
            </button>
            <button
              className="nav-menu"
              aria-label="Toggle navigation"
              onClick={() => menuOpen(!menu)}
            >
              {menu ? <X /> : <Menu />}
            </button>
          </div>
        </div>
        {menu && (
          <nav className="mobile-menu">
            {[
              ...links,
              ["Patient Portal", "portal"],
              ["Book Appointment", "book"],
            ].map(([s, r]) => (
              <a key={r} href={"#" + r} onClick={() => menuOpen(false)}>
                {s}
              </a>
            ))}
          </nav>
        )}
      </header>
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
                  onClick={() => go("procedure/" + guides[0].id)}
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
        <section id="clinic-section" className="clinic-section">
          <div className="wrap clinic-inner">
            <div>
              <div className="eyebrow lavender">
                <Stethoscope size={16} /> OUR CLINIC
              </div>
              <h2>
                MAHIDENTAL CARE<span>.</span>
              </h2>
              <p>Transforming Smiles. Transforming Lives.</p>
            </div>
            <div className="clinic-links">
              {Object.entries(sections)
                .filter(([k]) => k !== "pricing")
                .map(([k, n]) => (
                  <button key={k} onClick={() => clinicLinks(k)}>
                    {n}
                    <ChevronRight size={13} />
                  </button>
                ))}
            </div>
          </div>
        </section>
      </main>
      <footer>
        <div className="wrap">
          <Logo />
          <span>
            Educational illustrations. Individual care requires a dental
            assessment.
          </span>
          <button onClick={() => go("admin")}>Team sign-in</button>
        </div>
      </footer>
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
            "procedure",
            "explorer",
            "problems",
            "portal",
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
                        onClick={() => go("procedure/" + t.id)}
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
            <Theatre key={selected.id} procedure={selected} go={go} />
          )}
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
          {["book", "portal", "admin"].includes(base) && (
            <Care mode={base} go={go} treatment={selected?.title} />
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
              {contentError && (
                <p role="status" className="notice">
                  {contentError}
                </p>
              )}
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
              <button className="btn secondary" onClick={() => go("book")}>
                <CalendarDays size={16} />
                Appointment booking
              </button>
            </div>
          )}
        </Dialog>
      )}
    </>
  );
}
