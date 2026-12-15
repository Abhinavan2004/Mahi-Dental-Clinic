"use client";

import { useEffect, useState } from "react";
import {
  Building2,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Monitor,
  Quote,
  ScanLine,
  ShieldCheck,
  Star,
  UserRound,
} from "lucide-react";
import { CLINIC_INFO } from "@/lib/clinicInfo";

type ClinicGalleryImage = {
  id: string;
  title: string;
  imageUrl: string;
  category?: string;
  altText?: string;
  sortOrder?: number;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isClinicGalleryImage(value: unknown): value is ClinicGalleryImage {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    typeof value.title === "string" &&
    typeof value.imageUrl === "string" &&
    (value.category === undefined || typeof value.category === "string") &&
    (value.altText === undefined || typeof value.altText === "string") &&
    (value.sortOrder === undefined || typeof value.sortOrder === "number")
  );
}

const technologyPlaceholders = [
  { title: "Technology highlight 01", icon: ScanLine },
  { title: "Technology highlight 02", icon: Monitor },
  { title: "Technology highlight 03", icon: ShieldCheck },
];

const reviewPlaceholders = ["01", "02", "03"];

export default function About() {
  const [doctorPhotoUrl, setDoctorPhotoUrl] = useState("");
  const [doctorBio, setDoctorBio] = useState("");
  const [galleryImages, setGalleryImages] = useState<ClinicGalleryImage[]>([]);
  const [galleryError, setGalleryError] = useState(false);
  const [failedImageIds, setFailedImageIds] = useState<Set<string>>(
    () => new Set(),
  );

  useEffect(() => {
    fetch("/api/clinic-data")
      .then(async (response) => {
        if (!response.ok) {
          throw new Error(`Clinic data request failed (${response.status})`);
        }
        return (await response.json()) as unknown;
      })
      .then((data: unknown) => {
        if (!isRecord(data)) {
          throw new Error("Clinic data response is invalid");
        }

        if (isRecord(data.settings)) {
          if (typeof data.settings.doctorPhotoUrl === "string") {
            setDoctorPhotoUrl(data.settings.doctorPhotoUrl);
          }
          if (typeof data.settings.doctorBio === "string") {
            setDoctorBio(data.settings.doctorBio);
          }
        }
        if (!Array.isArray(data.gallery)) {
          throw new Error("Clinic gallery response is invalid");
        }

        const images = data.gallery.filter(isClinicGalleryImage).sort(
          (a, b) =>
            (a.sortOrder ?? 0) - (b.sortOrder ?? 0) ||
            a.title.localeCompare(b.title),
        );
        setGalleryImages(images);
      })
      .catch((error: unknown) => {
        console.error("Failed to load clinic gallery", error);
        setGalleryError(true);
      });
  }, []);
  const [activeSlide, setActiveSlide] = useState(0);
  const activeImage = galleryImages[activeSlide];

  function moveSlide(direction: number) {
    if (!galleryImages.length) return;
    setActiveSlide(
      (current) =>
        (current + direction + galleryImages.length) % galleryImages.length,
    );
  }

  return (
    <div className="modal-body about-content">
      <section className="about-overview" aria-labelledby="about-overview-title">
        <div>
          <span className="about-eyebrow">ABOUT THE HOSPITAL</span>
          <h3 id="about-overview-title">{CLINIC_INFO.name}</h3>
          <p className="about-hospital-type">
            {CLINIC_INFO.category} · Pileru, Andhra Pradesh
          </p>
          <p className="about-copy-placeholder">
            <strong>Hospital story placeholder</strong>
            Lorem ipsum dolor sit amet, consectetur adipiscing elit. Replace
            this sample copy with the hospital&apos;s verified history and
            introduction.
          </p>
        </div>
        <div className="about-facts">
          <article>
            <span>Established</span>
            <strong>Year to be added</strong>
          </article>
          <article>
            <span>Location</span>
            <strong>
              <MapPin size={15} />
              Pileru, Andhra Pradesh
            </strong>
          </article>
          <article>
            <span>Doctor&apos;s specialty</span>
            <strong>{CLINIC_INFO.doctor.designation}</strong>
          </article>
        </div>
      </section>

      <section className="about-section" aria-labelledby="about-doctor-title">
        <div className="about-section-heading">
          <span className="about-eyebrow">MEET THE DOCTOR</span>
          <h3 id="about-doctor-title">Doctor profile</h3>
        </div>
        <div className="about-doctor-layout">
          <article className="about-doctor-card">
            <div
              className="about-doctor-portrait"
              role="img"
              aria-label={doctorPhotoUrl ? CLINIC_INFO.doctor.name : "Illustrated doctor portrait placeholder"}
            >
              {doctorPhotoUrl ? (
                <img
                  src={doctorPhotoUrl}
                  alt={CLINIC_INFO.doctor.name}
                  style={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: "inherit" }}
                />
              ) : (
                <>
                  <UserRound size={64} strokeWidth={1.2} />
                  <span>DOCTOR PHOTO PLACEHOLDER</span>
                </>
              )}
            </div>
            <h4>{CLINIC_INFO.doctor.name}</h4>
            <p>{CLINIC_INFO.doctor.qualification}</p>
            <strong>{CLINIC_INFO.doctor.designation}</strong>
          </article>
          <blockquote className="about-quote">
            <Quote size={25} aria-hidden="true" />
            {doctorBio ? (
              <>
                <p>{doctorBio}</p>
                <cite>{CLINIC_INFO.doctor.name}</cite>
              </>
            ) : (
              <>
                <span className="about-placeholder-label">
                  Doctor&apos;s quote placeholder
                </span>
                <p>
                  “Lorem ipsum dolor sit amet, consectetur adipiscing elit. Replace
                  this sample with an approved statement from the doctor.”
                </p>
                <cite>Placeholder — not an actual statement</cite>
              </>
            )}
          </blockquote>
        </div>
      </section>

      <section className="about-section" aria-labelledby="about-tech-title">
        <div className="about-section-heading">
          <span className="about-eyebrow">TOOLS & TECHNOLOGY</span>
          <h3 id="about-tech-title">Technology highlights</h3>
          <p>
            Add verified equipment and technology details here before
            publishing.
          </p>
        </div>
        <div className="about-technology-grid">
          {technologyPlaceholders.map(({ title, icon: Icon }) => (
            <article className="about-technology-card" key={title}>
              <span className="about-technology-icon">
                <Icon size={21} />
              </span>
              <h4>{title}</h4>
              <p>Lorem ipsum dolor sit amet, consectetur adipiscing elit.</p>
              <span className="about-placeholder-label">
                Replace with verified details
              </span>
            </article>
          ))}
        </div>
      </section>

      <section className="about-section" aria-labelledby="about-gallery-title">
        <div className="about-section-heading">
          <span className="about-eyebrow">INSIDE THE CLINIC</span>
          <h3 id="about-gallery-title">Spaces, equipment & care</h3>
        </div>
        <div className="about-gallery">
          {activeImage && !failedImageIds.has(activeImage.id) ? (
            <img
              className="about-gallery-image"
              src={activeImage.imageUrl}
              alt={activeImage.altText || activeImage.title}
              onError={() =>
                setFailedImageIds((current) => new Set(current).add(activeImage.id))
              }
            />
          ) : (
            <div
              className="about-gallery-art about-art-hospital"
              role="img"
              aria-label={
                activeImage
                  ? `${activeImage.title} image could not be loaded`
                  : "Illustrated clinic image placeholder"
              }
            >
              <Building2 size={62} strokeWidth={1.2} />
              <span>
                {activeImage
                  ? "IMAGE COULD NOT BE LOADED"
                  : "ILLUSTRATED IMAGE PLACEHOLDER"}
              </span>
            </div>
          )}
          <div className="about-gallery-caption">
            <div>
              <h4>{activeImage?.title || "Hospital spaces"}</h4>
              <p>
                {activeImage?.category ||
                  (galleryError
                    ? "Unable to load clinic photos. Please try again later."
                    : "Upload Clinic, Doctor, or Treatment photos in Admin → Gallery to display them here.")}
              </p>
              <span>
                {activeImage
                  ? `Image ${activeSlide + 1} of ${galleryImages.length}`
                  : galleryError
                    ? "Gallery unavailable"
                    : "No gallery images uploaded yet"}
              </span>
            </div>
            {galleryImages.length > 1 && (
              <div className="about-gallery-controls">
                <button
                  type="button"
                  className="icon-btn"
                  aria-label="Previous gallery image"
                  onClick={() => moveSlide(-1)}
                >
                  <ChevronLeft size={18} />
                </button>
                <button
                  type="button"
                  className="icon-btn"
                  aria-label="Next gallery image"
                  onClick={() => moveSlide(1)}
                >
                  <ChevronRight size={18} />
                </button>
              </div>
            )}
          </div>
          {galleryImages.length > 1 && (
            <div
              className="about-gallery-dots"
              role="group"
              aria-label="Choose gallery image"
            >
              {galleryImages.map((image, index) => (
                <button
                  type="button"
                  key={image.id}
                  aria-label={`Show image ${index + 1}: ${image.title}`}
                  aria-pressed={index === activeSlide}
                  className={index === activeSlide ? "active" : ""}
                  onClick={() => setActiveSlide(index)}
                />
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="about-section" aria-labelledby="about-reviews-title">
        <div className="about-section-heading">
          <span className="about-eyebrow">PATIENT FEEDBACK</span>
          <h3 id="about-reviews-title">Patient reviews</h3>
          <p>
            Sample cards only. Replace with patient-approved reviews and
            verified ratings before publishing.
          </p>
        </div>
        <div className="about-review-grid">
          {reviewPlaceholders.map((number) => (
            <article className="about-review-card" key={number}>
              <span className="about-placeholder-label">
                REVIEW PLACEHOLDER {number}
              </span>
              <div
                className="about-rating-placeholder"
                role="img"
                aria-label="Rating placeholder, not yet verified"
              >
                {Array.from({ length: 5 }, (_, index) => (
                  <Star key={index} size={16} aria-hidden="true" />
                ))}
                <span>Rating pending</span>
              </div>
              <p>
                “Lorem ipsum dolor sit amet, consectetur adipiscing elit.”
              </p>
              <strong>Patient name placeholder</strong>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
