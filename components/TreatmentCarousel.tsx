"use client";

import { useEffect, useRef, useState } from "react";
import { Box, ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import type { CoreTreatment } from "@/lib/coreTreatments";

const SCROLL_SPEED = 26;
const CARD_STEP = 244;

export default function TreatmentCarousel({
  items,
  onSelect,
}: {
  items: readonly CoreTreatment[];
  onSelect: (procedureId: string) => void;
}) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const firstGroupRef = useRef<HTMLDivElement>(null);
  const touchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [userPaused, setUserPaused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [interacting, setInteracting] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updatePreference = () => setReducedMotion(preference.matches);
    updatePreference();
    preference.addEventListener("change", updatePreference);
    return () => preference.removeEventListener("change", updatePreference);
  }, []);

  useEffect(() => {
    if (userPaused || hovered || focused || interacting || reducedMotion) return;
    const viewport = viewportRef.current;
    if (!viewport) return;

    let frame = 0;
    let previousTime = 0;
    const advance = (time: number) => {
      if (previousTime) {
        const groupWidth = firstGroupRef.current?.offsetWidth || 0;
        if (groupWidth > 0) {
          const elapsed = Math.min(time - previousTime, 50);
          viewport.scrollLeft += (elapsed * SCROLL_SPEED) / 1000;
          if (viewport.scrollLeft >= groupWidth) {
            viewport.scrollLeft -= groupWidth;
          }
        }
      }
      previousTime = time;
      frame = window.requestAnimationFrame(advance);
    };

    frame = window.requestAnimationFrame(advance);
    return () => window.cancelAnimationFrame(frame);
  }, [userPaused, hovered, focused, interacting, reducedMotion]);

  useEffect(
    () => () => {
      if (touchTimerRef.current) clearTimeout(touchTimerRef.current);
    },
    [],
  );

  function resumeAfterInteraction() {
    if (touchTimerRef.current) clearTimeout(touchTimerRef.current);
    touchTimerRef.current = setTimeout(() => setInteracting(false), 850);
  }

  function move(direction: -1 | 1) {
    const viewport = viewportRef.current;
    if (!viewport) return;
    setInteracting(true);
    viewport.scrollBy({
      left: direction * CARD_STEP,
      behavior: reducedMotion ? "auto" : "smooth",
    });
    resumeAfterInteraction();
  }

  function renderCards(duplicate: boolean) {
    return items.map((item) => (
      <button
        className="treatment-card treatment-carousel-card"
        key={`${duplicate ? "duplicate-" : ""}${item.title}`}
        type="button"
        aria-label={`Open ${item.title} 3D guide`}
        aria-hidden={duplicate || undefined}
        tabIndex={duplicate ? -1 : 0}
        onClick={() => item.procedureId && onSelect(item.procedureId)}
        disabled={!item.procedureId}
      >
        <div className="card-image">
          {item.image && <img src={item.image} alt="" loading="lazy" />}
          <span>
            <Box size={12} /> 3D GUIDE
          </span>
        </div>
        <div className="card-info">
          <div>
            <small>{item.category}</small>
            <h3>{item.title}</h3>
          </div>
        </div>
      </button>
    ));
  }

  return (
    <section
      id="treatments"
      className="treatment-carousel-section"
      aria-labelledby="treatment-carousel-title"
    >
      <div className="wrap">
        <div className="section-head treatment-carousel-heading">
          <div>
            <div className="eyebrow lavender">
              <Box size={15} /> 12 TREATMENT GUIDES
            </div>
            <h2 id="treatment-carousel-title">
              Explore our treatments<span>.</span>
            </h2>
            <p>Choose a treatment to open its interactive 3D guide.</p>
          </div>
          <div className="treatment-carousel-controls" aria-label="Carousel controls">
            <button
              type="button"
              onClick={() => move(-1)}
              aria-label="Previous treatments"
            >
              <ChevronLeft size={18} />
            </button>
            <button
              type="button"
              className="treatment-carousel-pause"
              onClick={() => setUserPaused((paused) => !paused)}
              aria-label={
                reducedMotion
                  ? "Automatic movement disabled by reduced motion preference"
                  : userPaused
                    ? "Resume automatic movement"
                    : "Pause automatic movement"
              }
              aria-pressed={userPaused || reducedMotion}
              disabled={reducedMotion}
            >
              {userPaused || reducedMotion ? <Play size={15} /> : <Pause size={15} />}
              <span>{reducedMotion ? "Motion reduced" : userPaused ? "Play" : "Pause"}</span>
            </button>
            <button
              type="button"
              onClick={() => move(1)}
              aria-label="Next treatments"
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </div>
      </div>
      <div
        ref={viewportRef}
        className="treatment-carousel-viewport"
        role="region"
        aria-label="All 12 dental treatments"
        aria-roledescription="carousel"
        aria-live="off"
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        onFocusCapture={() => setFocused(true)}
        onBlurCapture={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
            setFocused(false);
          }
        }}
        onTouchStart={() => {
          setInteracting(true);
          if (touchTimerRef.current) clearTimeout(touchTimerRef.current);
        }}
        onTouchEnd={resumeAfterInteraction}
        onTouchCancel={resumeAfterInteraction}
      >
        <div className="treatment-carousel-track">
          <div
            ref={firstGroupRef}
            className="treatment-carousel-group"
          >
            {renderCards(false)}
          </div>
          <div
            className="treatment-carousel-group"
            aria-hidden="true"
          >
            {renderCards(true)}
          </div>
        </div>
      </div>
    </section>
  );
}
