"use client";
import { useEffect, useRef, useState } from "react";
import {
  Grid2X2,
  Box,
  CalendarDays,
  Maximize,
  Pause,
  Play,
  RotateCcw,
} from "lucide-react";
import { categories } from "@/lib/treatments";
import data from "@/data/clinical.json";
import { errorText, staticPreview } from "@/lib/clinic";
import { clinicRequest } from "@/lib/clinic-api";
import Scene from "./DentalScene";
export default function Theatre({
  procedure: p,
  go,
}: {
  procedure: (typeof data.procedures)[number];
  go: (s: string) => void;
}) {
  const [pos, set] = useState(0),
    [playing, play] = useState(false),
    [speed, rate] = useState(1),
    [instructions, after] = useState(""),
    [aftercareError, setAftercareError] = useState(""),
    [expanded, expand] = useState(false);
  const full = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (staticPreview) return;
    let active = true;
    clinicRequest<{ instructions?: string }>("aftercare-read", {
      procedureId: p.id,
    })
      .then((result) => {
        if (active) {
          after(result.instructions || "");
          setAftercareError("");
        }
      })
      .catch((error) => {
        if (active) setAftercareError(errorText(error));
      });
    return () => {
      active = false;
    };
  }, [p.id]);
  useEffect(() => {
    if (!playing) return;
    let last = performance.now();
    const timer = setInterval(() => {
      const now = performance.now(),
        inc = ((now - last) * speed) / 15000;
      last = now;
      set((v) => Math.min(1, v + inc));
    }, 50);
    return () => clearInterval(timer);
  }, [playing, speed]);
  useEffect(() => {
    if (pos >= 1) play(false);
  }, [pos]);
  function seek(v: number) {
    play(false);
    set(v);
  }
  const [variant, selectVariant] = useState(p.id);
  const stage = Math.min(2, Math.floor(pos * 3));
  return (
    <div className="modal-body">
      <nav className="theatre-nav" aria-label="Browse treatment theatre">
        <button className="chip" onClick={() => go("library")}>
          <Grid2X2 size={15} />
          All treatments
        </button>
        <select
          aria-label="Select a 3D guide"
          value={p.id}
          onChange={(e) => go("procedure/" + e.target.value)}
        >
          {categories.map((g) => (
            <optgroup key={g.name} label={g.name}>
              {g.guides.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
      </nav>
      <div className="split theatre-grid">
        <div>
          <div
            className={"theatre-player " + (expanded ? "expanded" : "")}
            ref={full}
          >
            <div className="model-window">
              <span className="model-tag">
                <Box size={13} />
                3D TREATMENT THEATRE
              </span>
              <Scene mode="procedure" procedure={variant} progress={pos} />
            </div>
            <div className="playback">
              <button
                aria-label={playing ? "Pause animation" : "Play animation"}
                onClick={() => {
                  if (pos >= 1) set(0);
                  play(!playing);
                }}
              >
                {playing ? <Pause size={18} /> : <Play size={18} />}
              </button>
              <button
                aria-label="Restart animation"
                onClick={() => {
                  set(0);
                  play(true);
                }}
              >
                <RotateCcw size={17} />
              </button>
              <input
                aria-label="Animation progress"
                type="range"
                min="0"
                max="1"
                step=".001"
                value={pos}
                onChange={(e) => seek(+e.target.value)}
              />
              <select
                aria-label="Playback speed"
                value={speed}
                onChange={(e) => rate(+e.target.value)}
              >
                {[0.5, 1, 1.5, 2].map((v) => (
                  <option key={v} value={v}>
                    {v}×
                  </option>
                ))}
              </select>
              <button
                aria-label="Toggle full screen"
                onClick={async () => {
                  if (document.fullscreenElement) {
                    await document.exitFullscreen();
                    return;
                  }
                  if (expanded) {
                    expand(false);
                    return;
                  }
                  try {
                    await full.current!.requestFullscreen();
                  } catch {
                    expand(true);
                  }
                }}
              >
                <Maximize size={16} />
              </button>
            </div>
          </div>
          {["dentures", "full-arch"].includes(p.id) && (
            <label>
              Restoration design
              <select
                value={variant}
                onChange={(e) => {
                  selectVariant(e.target.value);
                  seek(0);
                }}
              >
                {(p.id === "dentures"
                  ? [
                      ["dentures", "Complete denture"],
                      ["partial-dentures", "Partial denture"],
                    ]
                  : [
                      ["full-arch", "All-on-6"],
                      ["four-implants", "All-on-4"],
                    ]
                ).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </label>
          )}
          <div className="control-strip">
            <button className="chip" onClick={() => seek(0)}>
              {p.id === "checkup" ? "Start of exam" : "Before treatment"}
            </button>
            <button className="chip" onClick={() => seek(1)}>
              {p.id === "checkup" ? "End of exam" : "After treatment"}
            </button>
          </div>
          <p className="hint">
            Illustrative animation. Drag the model to change your view.
          </p>
        </div>
        <aside>
          <small className="kicker">
            {categories.find((g) => g.guides.some((t) => t.id === p.id))
              ?.name || p.category}
          </small>
          <h3>Understanding the procedure</h3>
          <p>{p.condition}</p>
          <h4>Treatment stages</h4>
          <ol className="stage-list">
            {p.stages.map((s, i) => (
              <li key={s}>
                <button
                  className={stage === i ? "current" : ""}
                  onClick={() => seek(i / 3 + 0.005)}
                >
                  <b>{i + 1}</b>
                  {s}
                </button>
              </li>
            ))}
          </ol>
        </aside>
      </div>
      <div className="detail-grid">
        {[
          ["Expected benefits", p.benefit],
          ["Potential risks", p.risk],
          ["Typical recovery", p.recovery],
          [
            "Aftercare",
            aftercareError
              ? "Clinic-reviewed aftercare is temporarily unavailable."
              : instructions ||
                  "Your treating dentist will provide personal instructions. Clinic-reviewed guidance has yet to be published.",
          ],
        ].map(([k, v]) => (
          <article key={k}>
            <h4>{k}</h4>
            <p>{v}</p>
          </article>
        ))}
      </div>
      {aftercareError && (
        <p role="status" className="notice">
          {aftercareError}
        </p>
      )}
      <details>
        <summary>Patient information sources</summary>
        {p.sources.map((s) => (
          <p key={s}>
            <a href={s} target="_blank" rel="noreferrer">
              {new URL(s).hostname} · Patient information
            </a>
          </p>
        ))}
      </details>
      <button className="btn secondary" onClick={() => go("book/" + p.id)}>
        <CalendarDays size={16} />
        Book a consultation
      </button>
    </div>
  );
}
